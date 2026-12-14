"""Task Manager API — Менеджер завдань.

Реалізація контракту openapi.yaml: JWT у HttpOnly cookie, чисті SQL-запити.
"""
import logging
import time
import uuid
from contextlib import asynccontextmanager
from enum import Enum as PyEnum

from fastapi import FastAPI, HTTPException, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from psycopg import errors as pg_errors

from . import db, security
from .config import COOKIE_NAME, CORS_ORIGINS, TOKEN_TTL_SECONDS
from .schemas import (
    LoginRequest,
    RegisterRequest,
    Task,
    TaskCreate,
    TaskPriority,
    TaskStatus,
    TaskUpdate,
    User,
)

logger = logging.getLogger("uvicorn.error")


def _task_from_row(row: dict) -> Task:
    return Task(**row)


def _user_from_row(row: dict) -> User:
    return User(**row)


def _require_user(request: Request) -> uuid.UUID:
    """Бере user_id з JWT у cookie; без дійсного токена — 401."""
    token = request.cookies.get(COOKIE_NAME)
    if not token:
        raise HTTPException(status_code=401, detail="Не авторизовано: відсутній токен")
    try:
        payload = security.decode_access_token(token)
    except Exception:
        raise HTTPException(status_code=401, detail="Не авторизовано: недійсний токен")
    return uuid.UUID(payload["sub"])


@asynccontextmanager
async def lifespan(_: FastAPI):
    # Чекаємо на БД (контейнер db може ще підніматися) і створюємо схему
    for attempt in range(30):
        try:
            db.init_db()
            logger.info("Схема БД готова")
            break
        except Exception as exc:  # noqa: BLE001
            logger.warning("БД недоступна (%s), спроба %d/30", exc, attempt + 1)
            time.sleep(1)
    else:
        raise RuntimeError("Не вдалося підключитися до БД за 30 секунд")
    yield


app = FastAPI(title="Task Manager API", version="2.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/users/new", response_model=User, status_code=201)
def register_user(body: RegisterRequest):
    """Реєстрація: пароль зберігається лише як bcrypt-хеш."""
    password_hash = security.hash_password(body.password)
    try:
        row = db.fetchone(
            "INSERT INTO users (login, email, password_hash) "
            "VALUES (%s, %s, %s) RETURNING id, login, email, created_at",
            (body.login, body.email, password_hash),
        )
    except pg_errors.UniqueViolation:
        raise HTTPException(status_code=409, detail="Логін або email уже зайнятий")
    return _user_from_row(row)


@app.post("/users/login")
def login(body: LoginRequest, response: Response):
    """Вхід: перевірка пароля, встановлення JWT у HttpOnly cookie."""
    row = db.fetchone(
        "SELECT id, login, email, created_at, password_hash FROM users WHERE login = %s",
        (body.login,),
    )
    if row is None or not security.verify_password(body.password, row["password_hash"]):
        raise HTTPException(status_code=401, detail="Невірний логін або пароль")

    token = security.create_access_token(str(row["id"]))
    response.set_cookie(
        COOKIE_NAME,
        token,
        httponly=True,
        max_age=TOKEN_TTL_SECONDS,
        samesite="lax",
        path="/",
    )
    return {"message": "Успішний вхід", "user": _user_from_row(row)}


@app.post("/users/logout", status_code=204)
def logout(response: Response):
    response.delete_cookie(COOKIE_NAME, path="/")


@app.get("/users/me", response_model=User)
def get_me(request: Request):
    user_id = _require_user(request)
    row = db.fetchone(
        "SELECT id, login, email, created_at FROM users WHERE id = %s",
        (user_id,),
    )
    if row is None:
        raise HTTPException(status_code=404, detail="Користувача не знайдено")
    return _user_from_row(row)


@app.delete("/users/me", status_code=204)
def delete_me(request: Request, response: Response):
    """Видалення акаунта: завдання прибираються каскадно (ON DELETE CASCADE)."""
    user_id = _require_user(request)
    db.execute("DELETE FROM users WHERE id = %s", (user_id,))
    response.delete_cookie(COOKIE_NAME, path="/")


@app.get("/tasks", response_model=list[Task])
def list_tasks(
    request: Request,
    status: TaskStatus | None = None,
    priority: TaskPriority | None = None,
):
    """Лише завдання поточного користувача (user_id з JWT)."""
    user_id = _require_user(request)
    sql = "SELECT * FROM tasks WHERE user_id = %s"
    params: list = [user_id]
    if status is not None:
        sql += " AND status = %s"
        params.append(status.value)
    if priority is not None:
        sql += " AND priority = %s"
        params.append(priority.value)
    sql += " ORDER BY created_at DESC"
    return [_task_from_row(r) for r in db.fetchall(sql, params)]


@app.post("/tasks", response_model=Task, status_code=201)
def create_task(request: Request, body: TaskCreate):
    user_id = _require_user(request)
    row = db.fetchone(
        "INSERT INTO tasks (user_id, title, description, status, priority, due_date) "
        "VALUES (%s, %s, %s, %s, %s, %s) RETURNING *",
        (user_id, body.title, body.description, body.status.value, body.priority.value, body.due_date),
    )
    return _task_from_row(row)


def _get_owned_task(task_id: uuid.UUID, user_id: uuid.UUID) -> dict | None:
    """Завдання, що належить саме цьому користувачу (інакше — наче не існує)."""
    return db.fetchone(
        "SELECT * FROM tasks WHERE id = %s AND user_id = %s",
        (task_id, user_id),
    )


@app.get("/tasks/{task_id}", response_model=Task)
def get_task(request: Request, task_id: uuid.UUID):
    user_id = _require_user(request)
    row = _get_owned_task(task_id, user_id)
    if row is None:
        raise HTTPException(status_code=404, detail="Завдання не знайдено")
    return _task_from_row(row)


@app.put("/tasks/{task_id}", response_model=Task)
def update_task(request: Request, task_id: uuid.UUID, body: TaskUpdate):
    user_id = _require_user(request)
    fields = body.model_dump(exclude_unset=True)
    if not fields:
        raise HTTPException(status_code=400, detail="Немає полів для оновлення")

    # ключі — лише зі схеми TaskUpdate (whitelist), SQL-ін'єкція неможлива
    assignments = ", ".join(f"{name} = %s" for name in fields)
    values = [v.value if isinstance(v, PyEnum) else v for v in fields.values()]
    row = db.fetchone(
        f"UPDATE tasks SET {assignments}, updated_at = now() "
        "WHERE id = %s AND user_id = %s RETURNING *",
        (*values, task_id, user_id),
    )
    if row is None:
        raise HTTPException(status_code=404, detail="Завдання не знайдено")
    return _task_from_row(row)


@app.delete("/tasks/{task_id}", status_code=204)
def delete_task(request: Request, task_id: uuid.UUID):
    user_id = _require_user(request)
    rowcount = db.execute(
        "DELETE FROM tasks WHERE id = %s AND user_id = %s",
        (task_id, user_id),
    )
    if rowcount == 0:
        raise HTTPException(status_code=404, detail="Завдання не знайдено")
