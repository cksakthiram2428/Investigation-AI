import hashlib
import secrets
import bcrypt


def hash_password(password: str) -> str:
    raw = password.encode()
    if len(password) < 10 or len(raw) > 72:   # bcrypt reads at most 72 bytes
        raise ValueError("Password must be at least 10 characters and at most 72 bytes")
    return bcrypt.hashpw(raw, bcrypt.gensalt()).decode()


_DUMMY = bcrypt.hashpw(b"not-a-real-password", bcrypt.gensalt()).decode()


def check_password(password: str, pw_hash: str | None) -> bool:
    raw = password.encode()
    ok = bcrypt.checkpw(raw[:72], (pw_hash or _DUMMY).encode())
    return ok and pw_hash is not None and len(raw) <= 72


def new_token() -> tuple[str, str]:
    token = secrets.token_urlsafe(32)
    return token, token_hash(token)


def token_hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()
