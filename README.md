# My Cloud

Дипломный проект «Fullstack-разработчик на Python»: облачное хранилище файлов. Бэкенд — Django + PostgreSQL, фронтенд — React + Redux + React Router.

**Статус:** начальная настройка проекта (скелет бэкенда и фронтенда, без бизнес-логики). Функциональность добавляется по мере разработки.

## Структура

- `backend/` — Django-проект (`config`), приложения `accounts` (пользователи/аутентификация) и `storage` (файловое хранилище)
- `frontend/` — React-приложение (Vite)

## Требования

- Python 3.12+, [uv](https://docs.astral.sh/uv/)
- Node.js 18+
- PostgreSQL 14+

## Бэкенд

```bash
cd backend

# создать роль и базу (один раз)
psql -U postgres -c "CREATE ROLE mycloud LOGIN PASSWORD 'mycloud';"
psql -U postgres -c "CREATE DATABASE mycloud OWNER mycloud;"

cp .env.example .env   # при необходимости поправить параметры подключения к БД

uv sync
uv run python manage.py migrate
uv run python manage.py createsuperuser
uv run python manage.py runserver 8000
```

Бэкенд поднимется на `http://localhost:8000`, административная панель — `http://localhost:8000/admin/`.

## Фронтенд

```bash
cd frontend
cp .env.example .env   # при необходимости поправить адрес бэкенда
npm install
npm run dev
```

Фронтенд поднимется на `http://localhost:5173` (в режиме разработки ходит на бэкенд через `VITE_API_BASE_URL` из `.env`).

## Развёртывание

Инструкции по развёртыванию на reg.ru будут добавлены перед сдачей работы.

## Документация для разработки

- [`docs/django-guide.md`](docs/django-guide.md) — конспект по Django 6.0 на русском (официальной русской документации для актуальных версий нет), с привязкой к структуре этого проекта.
- [`docs/pycharm-setup.md`](docs/pycharm-setup.md) — настройка PyCharm под этот проект: интерпретатор, Django-поддержка, run-конфигурация, подключение PostgreSQL.
