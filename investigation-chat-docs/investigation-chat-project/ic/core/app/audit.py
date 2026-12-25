import socket


def log(conn, action, user=None, case_id=None, file_ref=None):
    """Call inside the same transaction as the action. Never pass case values in `action`."""
    conn.execute(
        "INSERT INTO audit_log (machine, action, user_id, username, case_id, file_ref)"
        " VALUES (%s,%s,%s,%s,%s,%s)",
        (socket.gethostname(), action, user and user["id"], user and user["username"], case_id, file_ref),
    )


def verify_chain(conn) -> bool:
    row = conn.execute(
        "SELECT count(*) AS bad FROM (SELECT seq, prev_hash, hash, audit_row_hash(a) AS calc,"
        " lag(hash,1,'') OVER (ORDER BY seq) AS before FROM audit_log a) t"
        " WHERE hash <> calc OR prev_hash <> before"
    ).fetchone()
    return row["bad"] == 0
