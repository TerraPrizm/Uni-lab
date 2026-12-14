"""Хешування паролів (bcrypt) та робота з JWT."""
import datetime as dt

import bcrypt
import jwt

from .config import ALGORITHM, SECRET_KEY, TOKEN_TTL_SECONDS


def hash_password(password: str) -> str:
    """bcrypt — адаптивний хеш із вбудованою сіллю (рекомендація OWASP)."""
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(password: str, password_hash: str) -> bool:
    try:
        return bcrypt.checkpw(password.encode("utf-8"), password_hash.encode("utf-8"))
    except ValueError:
        # некоректний формат хеша в БД
        return False


def create_access_token(user_id: str) -> str:
    payload = {
        "sub": str(user_id),
        "iat": dt.datetime.now(dt.timezone.utc),
        "exp": dt.datetime.now(dt.timezone.utc) + dt.timedelta(seconds=TOKEN_TTL_SECONDS),
    }
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


def decode_access_token(token: str) -> dict:
    """Повертає payload або кидає jwt.PyJWTError."""
    return jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
