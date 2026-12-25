"""Default deny. Every protected route depends on require(<permission>)."""
from enum import Enum
from fastapi import Depends, Header, HTTPException
from . import audit, config, security
from .db import get_conn


class P(str, Enum):
    CASE = "case"                  # create, list, open, assign folder
    PARSE = "parse"                # scan, parse, OCR
    CHAT = "chat"
    DOCUMENT = "document"
    USERS = "users"
    AUDIT = "audit"                # view and export
    ANONYMISE = "anonymise"
    MODEL = "model"                # install updates


ROLE_PERMISSIONS = {
    "io": frozenset({P.CASE, P.PARSE, P.CHAT, P.DOCUMENT}),
    "admin": frozenset({P.USERS, P.AUDIT, P.ANONYMISE, P.MODEL}),
}


def current_session(authorization: str = Header(default=""), conn=Depends(get_conn)):
    token = authorization.removeprefix("Bearer ").strip()
    row = conn.execute(
        "SELECT s.token_hash, s.locked, s.last_seen < now() - make_interval(mins => %s) AS idle,"
        " u.id, u.username, u.role FROM sessions s JOIN users u ON u.id=s.user_id"
        " WHERE s.token_hash=%s AND u.active",
        (config.IDLE_MINUTES, security.token_hash(token)),
    ).fetchone()
    if not row:
        raise HTTPException(401, "Not logged in")
    return row


def require(permission: P):
    def dependency(session=Depends(current_session), conn=Depends(get_conn)):
        if session["locked"] or session["idle"]:
            conn.execute("UPDATE sessions SET locked=true WHERE token_hash=%s", (session["token_hash"],))
            conn.commit()
            raise HTTPException(423, "Locked")
        if permission not in ROLE_PERMISSIONS[session["role"]]:
            audit.log(conn, f"denied:{permission.value}", session)
            conn.commit()
            raise HTTPException(403, "Not allowed for your role")
        conn.execute("UPDATE sessions SET last_seen=now() WHERE token_hash=%s", (session["token_hash"],))
        return session

    dependency.permission = permission
    return dependency


def owned_case(conn, user, case_id: int) -> dict:
    """Use before any case data access. 404 hides other officers' cases."""
    row = conn.execute("SELECT * FROM cases WHERE id=%s AND owner_id=%s", (case_id, user["id"])).fetchone()
    if not row:
        raise HTTPException(404, "Case not found")
    return row
