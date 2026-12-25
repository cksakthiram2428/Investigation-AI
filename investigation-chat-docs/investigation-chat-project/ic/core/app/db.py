import psycopg
from psycopg.rows import dict_row
from . import config


def get_conn():
    """One connection per request. Commits on success, rolls back on error."""
    with psycopg.connect(config.DATABASE_URL, row_factory=dict_row) as conn:
        yield conn
