FROM python:3.14.7

RUN python3 -m pip install --user pipx
RUN pip install --no-cache-dir poetry
RUN poetry config virtualenvs.create false

WORKDIR /app

COPY pyproject.toml .
COPY poetry.lock .

RUN poetry install --no-interaction --no-ansi --no-root

EXPOSE 8000

COPY . .

CMD [ "python", "-m", "uvicorn", "src.fastapiback.main:app", "--port", "8000", "--host", "0.0.0.0", "--reload"]