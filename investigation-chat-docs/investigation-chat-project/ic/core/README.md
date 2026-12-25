# Backend: authentication, RBAC, audit

Covers FR-1.1 to 1.3, the server side of 1.4, case ownership, and the audit table (13.2, 13.3). Parsing, chat and documents are not implemented yet.

    pip install -r requirements.txt
    createdb -E UTF8 -T template0 --locale=C.UTF-8 ic
    psql ic -f db/001_rbac_audit.sql
    python -m app.bootstrap <admin_name>
    IC_LAUNCH_TOKEN=<random> uvicorn app.main:app --host 127.0.0.1

Set a password or peer/certificate authentication for `core_app` in `pg_hba.conf`; never use `trust` outside tests.
Tests need a throwaway database: set `IC_DATABASE_URL` and `IC_OWNER_URL`, then `python -m pytest tests`. They erase its tables.
