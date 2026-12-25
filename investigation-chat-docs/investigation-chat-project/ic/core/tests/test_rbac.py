"""Needs IC_DATABASE_URL (core_app) and IC_OWNER_URL (owner) pointing at a throwaway database."""
import os
import psycopg
import pytest
from fastapi.routing import APIRoute
from fastapi.testclient import TestClient

from app import audit, config, security
from app.main import app

OWNER = os.environ["IC_OWNER_URL"]
config.LAUNCH_TOKEN = "test"
PW = "correct-horse-battery"
client = TestClient(app, headers={"x-launch-token": "test"})


@pytest.fixture(autouse=True)
def seed():
    with psycopg.connect(OWNER) as c:
        c.execute("ALTER TABLE audit_log DISABLE TRIGGER audit_no_change")
        c.execute("TRUNCATE audit_log, sessions, cases, users RESTART IDENTITY CASCADE")
        c.execute("ALTER TABLE audit_log ENABLE TRIGGER audit_no_change")
        h = security.hash_password(PW)
        for name, role in (("io1", "io"), ("io2", "io"), ("boss", "admin")):
            c.execute("INSERT INTO users (username,pw_hash,role) VALUES (%s,%s,%s)", (name, h, role))


def auth(name):
    r = client.post("/auth/login", json={"username": name, "password": PW})
    return {"authorization": f"Bearer {r.json()['token']}"}


CASE = dict(crime_no="1/2026", incident_date="2026-01-01", station="S", district="D", description="synthetic")


def test_admin_cannot_use_case_routes():
    assert client.post("/cases", json=CASE, headers=auth("boss")).status_code == 403


def test_io_cannot_read_audit():
    assert client.get("/audit", headers=auth("io1")).status_code == 403


def test_other_officers_case_is_hidden():
    case_id = client.post("/cases", json=CASE, headers=auth("io1")).json()["id"]
    assert client.get(f"/cases/{case_id}", headers=auth("io2")).status_code == 404


def test_idle_lock_and_unlock():
    h = auth("io1")
    with psycopg.connect(OWNER) as c:
        c.execute("UPDATE sessions SET last_seen = now() - interval '31 minutes'")
    assert client.get("/cases", headers=h).status_code == 423
    assert client.post("/auth/unlock", json={"password": PW}, headers=h).status_code == 200
    assert client.get("/cases", headers=h).status_code == 200


def test_repeated_failures_block():
    for _ in range(5):
        client.post("/auth/login", json={"username": "io1", "password": "wrong-password"})
    assert client.post("/auth/login", json={"username": "io1", "password": PW}).status_code == 401


def test_launch_token_required():
    assert TestClient(app).post("/auth/login", json={"username": "io1", "password": PW}).status_code == 403


def test_audit_append_only_and_tamper_evident():
    h = auth("boss")
    assert client.get("/audit/export", headers=h).status_code == 200
    with psycopg.connect(config.DATABASE_URL) as c:
        with pytest.raises(psycopg.errors.InsufficientPrivilege):
            c.execute("DELETE FROM audit_log")
    with psycopg.connect(OWNER, row_factory=psycopg.rows.dict_row) as c:
        with pytest.raises(psycopg.errors.RaiseException):
            c.execute("DELETE FROM audit_log")
        c.rollback()
        assert audit.verify_chain(c)
        c.execute("ALTER TABLE audit_log DISABLE TRIGGER audit_no_change")
        c.execute("UPDATE audit_log SET action='x' WHERE seq=1")
        assert not audit.verify_chain(c)
        c.rollback()


def test_every_route_declares_a_permission():
    public = {"/auth/login", "/auth/lock", "/auth/unlock", "/auth/logout"}
    for route in (r for r in app.routes if isinstance(r, APIRoute) and r.path not in public):
        assert any(hasattr(d.call, "permission") for d in route.dependant.dependencies), route.path
