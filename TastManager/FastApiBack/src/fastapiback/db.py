"""Доступ до PostgreSQL: чисті SQL-запити через psycopg, без ORM."""
from contextlib import closing

import psycopg
from psycopg.rows import dict_row

from .config import DATABASE_URL

# Ідемпотентна схема — виконується при старті застосунку
SCHEMA_SQL = """
CREATE TABLE IF NOT EXISTS users (
    id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    login         varchar(50)  NOT NULL UNIQUE,
    email         varchar(255) NOT NULL UNIQUE,
    password_hash varchar(255) NOT NULL,   -- bcrypt — лише хеш, ніколи відкритий пароль
    created_at    timestamptz  NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS tasks (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title       varchar(200) NOT NULL,
    description text,
    status      varchar(20) NOT NULL DEFAULT 'todo',
    priority    varchar(10) NOT NULL DEFAULT 'medium',
    due_date    date,
    created_at  timestamptz NOT NULL DEFAULT now(),
    updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_tasks_user_id    ON tasks(user_id);
CREATE INDEX IF NOT EXISTS idx_tasks_status     ON tasks(status);
CREATE INDEX IF NOT EXISTS idx_tasks_priority   ON tasks(priority);
CREATE INDEX IF NOT EXISTS idx_tasks_due_date   ON tasks(due_date);
"""


def connect():
    """Нове з'єднання, рядки повертаються як dict."""
    return psycopg.connect(DATABASE_URL, row_factory=dict_row)


def init_db():
    """Створює таблиці/індекси, якщо їх ще немає."""
    with closing(connect()) as conn:
        with conn.cursor() as cur:
            cur.execute(SCHEMA_SQL)
        conn.commit()


def fetchall(sql, params=()):
    with closing(connect()) as conn:
        with conn.cursor() as cur:
            cur.execute(sql, params)
            rows = cur.fetchall()
        # commit обов'язковий: fetchone/fetchall використовуються і для
        # INSERT/UPDATE ... RETURNING — без нього psycopg3 відкотить транзакцію
        conn.commit()
        return rows


def fetchone(sql, params=()):
    with closing(connect()) as conn:
        with conn.cursor() as cur:
            cur.execute(sql, params)
            row = cur.fetchone()
        conn.commit()
        return row


def execute(sql, params=()):
    """INSERT/UPDATE/DELETE — повертає кількість змінених рядків."""
    with closing(connect()) as conn:
        with conn.cursor() as cur:
            cur.execute(sql, params)
            rowcount = cur.rowcount
        conn.commit()
    return rowcount
