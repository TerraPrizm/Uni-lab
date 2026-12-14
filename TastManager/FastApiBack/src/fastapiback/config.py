"""Конфігурація застосунку — береться зі змінних оточення (docker-compose)."""
import os

# Підключення до PostgreSQL (чисті SQL-запити через psycopg)
DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql://task_user:task_pass@localhost:5432/taskdb",
)

# Секрет для підпису JWT — обов'язково змінити на свій у продакшені
SECRET_KEY = os.getenv("SECRET_KEY", "dev-secret-key-change-me")

ALGORITHM = "HS256"

# Час життя токена (сек) = 24 год, збігається з Max-Age cookie
TOKEN_TTL_SECONDS = int(os.getenv("TOKEN_TTL_SECONDS", "86400"))

# Ім'я HttpOnly cookie з JWT
COOKIE_NAME = "access_token"

# Дозволені CORS-походження (для локальної розробки поза nginx-проксі)
CORS_ORIGINS = os.getenv(
    "CORS_ORIGINS",
    "http://localhost:8080,http://localhost:8000",
).split(",")
