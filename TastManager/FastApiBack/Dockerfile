FROM python:3.12-slim

RUN pip install --no-cache-dir poetry
RUN poetry config virtualenvs.create false

WORKDIR /app

COPY pyproject.toml poetry.lock ./
RUN poetry install --no-interaction --no-ansi --no-root

EXPOSE 8000

COPY . .

# --reload прибрано: у контейнері він не потрібен (і шкідливий у проді)
CMD ["python", "-m", "uvicorn", "src.fastapiback.main:app", "--host", "0.0.0.0", "--port", "8000"]
