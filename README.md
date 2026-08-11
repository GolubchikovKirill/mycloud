# My Cloud

Дипломный проект «Fullstack-разработчик на Python»: облачное хранилище файлов. Бэкенд — Django + PostgreSQL, фронтенд — React + Redux + React Router.

**Статус:** реализован весь обязательный функционал по ТЗ — регистрация и вход с валидацией, административная панель (список пользователей, признак администратора, удаление), работа с файловым хранилищем (загрузка, скачивание, переименование, комментарий, удаление, ссылка на файл без авторизации).

## Функциональность

- Регистрация с валидацией логина/email/пароля, вход и выход по сессии
- Административная панель: список пользователей с количеством и объёмом файлов, изменение признака администратора, удаление пользователя
- Хранилище файлов: загрузка с комментарием, список с датами загрузки/последнего скачивания, переименование, скачивание, удаление
- Обезличенная ссылка на файл для скачивания сторонним пользователем без входа в систему
- Администратор может просматривать и управлять хранилищем любого пользователя

## Структура

- `backend/` — Django-проект (`config`), приложения `accounts` (пользователи/аутентификация) и `storage` (файловое хранилище)
- `frontend/` — React-приложение (Vite)
- `deploy/` — конфигурация production-развёртывания (Docker Compose, nginx)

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
uv run python manage.py runserver 8000
```

Миграции сами создают пользователя `admin` (пароль — из `DJANGO_ADMIN_PASSWORD` в `.env`,
по умолчанию `admin12345`) — отдельно `createsuperuser` запускать не нужно.

Бэкенд поднимется на `http://localhost:8000`, административная панель Django — `http://localhost:8000/admin/`.

## Фронтенд

```bash
cd frontend
cp .env.example .env   # при необходимости поправить адрес бэкенда
npm install
npm run dev
```

Фронтенд поднимется на `http://localhost:5173` (в режиме разработки ходит на бэкенд через `VITE_API_BASE_URL` из `.env`).

## Тесты

```bash
cd backend
uv run python manage.py test
```

## Развёртывание

Production-развёртывание через Docker Compose (PostgreSQL + Django/gunicorn + nginx, HTTPS
через Let's Encrypt) — см. [`deploy/README.md`](deploy/README.md).

## Документация для разработки

- [`docs/django-guide.md`](docs/django-guide.md) — конспект по Django 6.0 на русском (официальной русской документации для актуальных версий нет), с привязкой к структуре этого проекта.
- [`docs/pycharm-setup.md`](docs/pycharm-setup.md) — настройка PyCharm под этот проект: интерпретатор, Django-поддержка, run-конфигурация, подключение PostgreSQL.
