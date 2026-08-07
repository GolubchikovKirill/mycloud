# Развёртывание на сервере (Docker Compose)

Стек: PostgreSQL + Django (gunicorn) + nginx, все процессы поднимаются через
`docker-compose.prod.yml` в корне репозитория. nginx отдаёт собранный фронтенд и
статику/медиа Django напрямую, а `/api/` и `/admin/` проксирует в backend — для браузера
это один сервер на одном домене.

## Требования на сервере

- Docker + Docker Compose (`docker compose version`)
- DNS-записи `A` для домена (и `www`) уже указывают на IP сервера
- Порты 80 и 443 свободны

## Первый деплой

Фронтенд собирается локально (`cd frontend && npm ci && npm run build`) и заливается на
сервер как есть — ставить Node.js на прод-сервер ради сборки статики не нужно.

```bash
git clone <repo> mycloud && cd mycloud

# frontend/dist — залить с локальной машины, например:
# rsync -avz frontend/dist/ user@server:mycloud/frontend/dist/

cp .env.prod.example .env.prod
# заполнить .env.prod реальными значениями: SECRET_KEY, DB_PASSWORD, DJANGO_ADMIN_PASSWORD

cp deploy/nginx/bootstrap.conf deploy/nginx/active.conf
docker compose --env-file .env.prod -f docker-compose.prod.yml up -d db backend nginx

# получить сертификат (email — свой, для уведомлений об истечении)
docker compose --env-file .env.prod -f docker-compose.prod.yml run --rm certbot certonly \
  --webroot -w /var/www/certbot \
  -d nuggetslab.online -d www.nuggetslab.online \
  --email you@example.com --agree-tos --no-eff-email

# переключиться на боевой конфиг с HTTPS
cp deploy/nginx/app.conf deploy/nginx/active.conf
docker compose --env-file .env.prod -f docker-compose.prod.yml restart nginx
```

`backend`-контейнер сам гоняет `migrate` и `collectstatic` при каждом старте — миграция
`accounts.0003` создаст пользователя `admin` с паролем из `DJANGO_ADMIN_PASSWORD`.

## Обновление после изменений в коде

```bash
git pull
# frontend/dist — пересобрать локально и снова залить (см. выше)
docker compose --env-file .env.prod -f docker-compose.prod.yml up -d --build backend
docker compose --env-file .env.prod -f docker-compose.prod.yml restart nginx
```

## Продление сертификата

Сертификаты Let's Encrypt живут 90 дней. Добавить в `crontab -e` на сервере:

```
0 3 * * * cd /path/to/mycloud && docker compose --env-file .env.prod -f docker-compose.prod.yml run --rm certbot renew --webroot -w /var/www/certbot -q && docker compose --env-file .env.prod -f docker-compose.prod.yml restart nginx
```
