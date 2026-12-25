"""Create the first administrator: python -m app.bootstrap <username>"""
import getpass
import sys
import psycopg
from . import audit, config, security

if __name__ == "__main__":
    pw = security.hash_password(getpass.getpass("Password: "))
    with psycopg.connect(config.DATABASE_URL) as conn:
        if conn.execute("SELECT 1 FROM users WHERE role='admin'").fetchone():
            sys.exit("An administrator already exists")
        conn.execute("INSERT INTO users (username, pw_hash, role) VALUES (%s,%s,'admin')", (sys.argv[1], pw))
        audit.log(conn, "bootstrap_admin")
