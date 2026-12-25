import csv
import io
import secrets
from datetime import date
from typing import Literal

from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.responses import JSONResponse, PlainTextResponse
from pydantic import BaseModel, Field

from . import audit, config, security
from .db import get_conn
from .rbac import P, current_session, owned_case, require

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)


@app.middleware("http")
async def launch_token(request: Request, call_next):
    sent = request.headers.get("x-launch-token", "")
    if not config.LAUNCH_TOKEN or not secrets.compare_digest(sent, config.LAUNCH_TOKEN):
        return JSONResponse({"detail": "Forbidden"}, status_code=403)
    return await call_next(request)


class Login(BaseModel):
    username: str
    password: str


class Password(BaseModel):
    password: str


class NewUser(Login):
    role: Literal["io", "admin"]


class NewCase(BaseModel):
    crime_no: str = Field(min_length=1)
    incident_date: date
    station: str = Field(min_length=1)
    district: str = Field(min_length=1)
    description: str = Field(min_length=1)


def _verify(conn, username, password) -> dict:
    """Shared by login and unlock: throttled, audited, same error for every failure."""
    user = conn.execute(
        "SELECT *, coalesce(blocked_until > now(), false) AS blocked FROM users WHERE username=%s FOR UPDATE",
        (username,),
    ).fetchone()
    ok = security.check_password(password, user["pw_hash"] if user else None)
    if not ok or not user["active"] or user["blocked"]:
        if user:
            conn.execute(
                "UPDATE users SET failed=failed+1, blocked_until=CASE WHEN failed+1 >= %s"
                " THEN now() + make_interval(mins => %s) ELSE blocked_until END WHERE id=%s",
                (config.MAX_FAILED, config.BLOCK_MINUTES, user["id"]),
            )
        audit.log(conn, "login_failed", user)
        conn.commit()
        raise HTTPException(401, "Wrong username or password, or account temporarily blocked")
    conn.execute("UPDATE users SET failed=0, blocked_until=NULL WHERE id=%s", (user["id"],))
    return user


@app.post("/auth/login")
def login(body: Login, conn=Depends(get_conn)):
    user = _verify(conn, body.username, body.password)
    token, digest = security.new_token()
    conn.execute("INSERT INTO sessions (token_hash, user_id) VALUES (%s,%s)", (digest, user["id"]))
    audit.log(conn, "login", user)
    conn.commit()
    return {"token": token, "role": user["role"]}


@app.post("/auth/lock")
def lock(session=Depends(current_session), conn=Depends(get_conn)):
    conn.execute("UPDATE sessions SET locked=true WHERE token_hash=%s", (session["token_hash"],))
    audit.log(conn, "lock", session)
    conn.commit()


@app.post("/auth/unlock")
def unlock(body: Password, session=Depends(current_session), conn=Depends(get_conn)):
    _verify(conn, session["username"], body.password)
    conn.execute("UPDATE sessions SET locked=false, last_seen=now() WHERE token_hash=%s", (session["token_hash"],))
    audit.log(conn, "unlock", session)
    conn.commit()


@app.post("/auth/logout")
def logout(session=Depends(current_session), conn=Depends(get_conn)):
    conn.execute("DELETE FROM sessions WHERE token_hash=%s", (session["token_hash"],))
    audit.log(conn, "logout", session)
    conn.commit()


@app.post("/users", status_code=201)
def create_user(body: NewUser, me=Depends(require(P.USERS)), conn=Depends(get_conn)):
    try:
        pw = security.hash_password(body.password)
    except ValueError as e:
        raise HTTPException(422, str(e))
    row = conn.execute(
        "INSERT INTO users (username, pw_hash, role) VALUES (%s,%s,%s) ON CONFLICT DO NOTHING RETURNING id",
        (body.username, pw, body.role),
    ).fetchone()
    if not row:
        raise HTTPException(409, "Username exists")
    audit.log(conn, f"user_create:{row['id']}", me)
    conn.commit()
    return row


@app.post("/users/{user_id}/disable")
def disable_user(user_id: int, me=Depends(require(P.USERS)), conn=Depends(get_conn)):
    if user_id == me["id"]:
        raise HTTPException(409, "You cannot disable your own account")
    conn.execute("UPDATE users SET active=false WHERE id=%s", (user_id,))
    conn.execute("DELETE FROM sessions WHERE user_id=%s", (user_id,))
    audit.log(conn, f"user_disable:{user_id}", me)
    conn.commit()


@app.post("/cases", status_code=201)
def create_case(body: NewCase, me=Depends(require(P.CASE)), conn=Depends(get_conn)):
    row = conn.execute(
        "INSERT INTO cases (owner_id, crime_no, incident_date, station, district, description)"
        " VALUES (%s,%s,%s,%s,%s,%s) RETURNING id",
        (me["id"], body.crime_no, body.incident_date, body.station, body.district, body.description),
    ).fetchone()
    audit.log(conn, "case_create", me, row["id"])
    conn.commit()
    return row


@app.get("/cases")
def list_cases(me=Depends(require(P.CASE)), conn=Depends(get_conn)):
    return conn.execute(
        "SELECT id, crime_no, status, updated_at FROM cases WHERE owner_id=%s ORDER BY updated_at DESC", (me["id"],)
    ).fetchall()


@app.get("/cases/{case_id}")
def open_case(case_id: int, me=Depends(require(P.CASE)), conn=Depends(get_conn)):
    case = owned_case(conn, me, case_id)
    audit.log(conn, "case_access", me, case_id)
    conn.commit()
    return case


def _csv_safe(value):
    text = "" if value is None else str(value)
    return "'" + text if text.startswith(("=", "+", "-", "@")) else text


@app.get("/audit")
def view_audit(after: int = 0, me=Depends(require(P.AUDIT)), conn=Depends(get_conn)):
    return conn.execute("SELECT * FROM audit_log WHERE seq > %s ORDER BY seq LIMIT 500", (after,)).fetchall()


@app.get("/audit/export", response_class=PlainTextResponse)
def export_audit(me=Depends(require(P.AUDIT)), conn=Depends(get_conn)):
    intact = audit.verify_chain(conn)
    audit.log(conn, f"audit_export:chain_{'ok' if intact else 'BROKEN'}", me)
    rows = conn.execute("SELECT * FROM audit_log ORDER BY seq").fetchall()
    conn.commit()
    out = io.StringIO()
    writer = csv.writer(out)
    writer.writerow(rows[0].keys())
    writer.writerows([[_csv_safe(v) for v in r.values()] for r in rows])
    return out.getvalue()
