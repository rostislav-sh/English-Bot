# English-Bot

**Веб-платформа, которая по любой теме генерирует тест по английскому с помощью LLM, проверяет ответы и разбирает ошибки.**

![Python](https://img.shields.io/badge/Python-3.14-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-4169E1?logo=postgresql&logoColor=white)
![Redis](https://img.shields.io/badge/Redis-7-DC382D?logo=redis&logoColor=white)
![Celery](https://img.shields.io/badge/Celery-5.6-37814A?logo=celery&logoColor=white)
![Gemini](https://img.shields.io/badge/Google%20Gemini-LLM-8E75B2?logo=googlegemini&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)
![Docker](https://img.shields.io/badge/Docker%20Compose-2496ED?logo=docker&logoColor=white)

## 🎯 Зачем

**Проблема.** Готовые тесты по английскому привязаны к фиксированным темам и уровням. Если нужна лексика конкретной области (медицина, IT, путешествия), приходится искать материалы или составлять тест вручную. После прохождения человек видит только «правильно / неправильно» и не понимает, что именно ему подтянуть.

**Решение.** Пользователь вводит тему. Система генерирует тест, принимает ответы и сохраняет попытку. По ошибкам ИИ пишет персональный разбор. На дашборде видны KPI и график точности по тестам за выбранный период. Генерация идёт в фоне, поэтому интерфейс не блокируется, а статус приходит на фронт в реальном времени.

## ✨ Возможности

- Тест по произвольной теме. Ответ LLM проходит строгую валидацию, и некорректный тест в базу не попадает.
- Переиспользование: если по теме есть готовый тест, который пользователь ещё не проходил, он отдаётся сразу, без вызова LLM.
- Проверка ответов на сервере и сохранение попытки одной транзакцией.
- ИИ-рекомендации по ошибкам в фоновой задаче.
- Дашборд: переключатель периода (7 / 30 / 90 дней, год, всё время), KPI (всего тестов, средняя точность, лучший результат) и график точности по каждому тесту, плюс история попыток.
- Вход по email и паролю или через Google (OAuth 2.0 / OpenID Connect).
- Статусы генерации приходят по SSE (Server-Sent Events). Если поток недоступен, фронт переходит на polling.

## 🖼 Скриншоты

| Лендинг | Дашборд |
|---|---|
| ![Лендинг](docs/screenshots/landing.png) | ![Дашборд](docs/screenshots/dashboard.png) |

| Прохождение теста | Результат |
|---|---|
| ![Тест](docs/screenshots/test.png) | ![Результат](docs/screenshots/result.png) |

| Тёмная тема | Мобильная версия |
|---|---|
| ![Тёмная тема](docs/screenshots/dark.png) | <img src="docs/screenshots/mobile.png" alt="Мобильная версия" width="260"> |

## ⚙️ Как это работает

```mermaid
sequenceDiagram
    autonumber
    participant F as React
    participant A as FastAPI
    participant DB as PostgreSQL
    participant R as Redis
    participant W as Celery worker
    participant G as Gemini

    F->>A: POST /tests {topic}
    A->>DB: найти готовый тест по теме
    alt тест найден
        A-->>F: готовый тест, LLM не вызывается
    else теста нет
        A->>DB: Test(status=GENERATING) + COMMIT
        A->>R: generate_test_task.delay()
        A-->>F: id теста, статус GENERATING
        F->>A: GET /tests/{id}/events (SSE)
        R->>W: задача из очереди
        W->>G: промпт, JSON-mode
        G-->>W: JSON с вопросами
        W->>W: валидация Pydantic
        W->>DB: вопросы + status=READY
        W->>R: PUBLISH quiz:test:{id}
        R-->>A: сообщение Pub/Sub
        A-->>F: event: status
        F->>A: GET /tests/{id}
        A-->>F: тест с вопросами
    end
```

Событие SSE не содержит данных, это только сигнал «статус изменился». Данные фронт забирает обычным GET, поэтому сериализация не дублируется.

Если задача упала после всех ретраев или зависла, `on_failure` переводит тест в `FAILED`, и пользователь не остаётся с вечным спиннером. Рекомендации по ошибкам считаются так же: `POST /tests/{id}/submit` сохраняет попытку и ставит в очередь задачу с разбором.

## 🏗 Архитектура

Бэкенд построен по Clean Architecture. Зависимости направлены только внутрь, а бизнес-логика не знает про SQLAlchemy, Gemini и Celery.

```mermaid
flowchart TB
    API["api/<br/>роутеры, схемы, Depends, SSE, rate limiter"]
    APP["application/<br/>сервисы, интерфейсы (ABC/Protocol), DTO"]
    DOM["domain/<br/>сущности, enum-ы, исключения"]
    INF["infrastructure/<br/>SQLAlchemy, UoW, Gemini, Redis, Celery"]
    API --> APP --> DOM
    INF -. реализует интерфейсы .-> APP
    INF --> DOM
```

| Паттерн | Где и зачем |
|---|---|
| Repository + generic base | Общий CRUD и перевод ошибок БД в типизированные исключения |
| Unit of Work + фабрика | Одна транзакция на сценарий. Репозитории доступны только внутри `async with uow` |
| Data Mapper | ORM-модели отделены от доменных dataclass-сущностей |
| Dependency Inversion | Репозитории, UoW, LLM, Redis и токены спрятаны за ABC/Protocol |
| Facade | `AuthService` координирует `UserService`, `TokenService`, `PasswordService`, `GoogleAuthService` |
| Adapter | `ILLMClient` → `GeminiClient`: смена провайдера LLM не затрагивает сервисы |
| Builder | `PromptBuilder` собирает промпты из шаблонов |
| State machine | Тест: `GENERATING → READY / FAILED`. Рекомендация: `PENDING → READY / FAILED / NOT_NEEDED` |
| Иерархия исключений | Доменная ошибка несёт HTTP-статус, обрабатывает её один глобальный handler |

## 🧰 Стек

| Слой | Технологии |
|---|---|
| API | Python 3.14, FastAPI, Pydantic v2, pydantic-settings, slowapi (rate limiting) |
| Данные | PostgreSQL 17, SQLAlchemy 2.0 (async) + asyncpg, Alembic |
| Фоновые задачи | Celery (worker + beat), Redis 7 (брокер, result backend, OAuth state, Pub/Sub для SSE) |
| LLM | google-genai (Gemini), tenacity, JSON-mode + валидация Pydantic |
| Аутентификация | JWT (PyJWT), bcrypt + SHA-256 prehash, Google OAuth 2.0 / OIDC |
| Фронтенд | React 19, TypeScript, Vite, React Router |
| Инфраструктура | Docker Compose (6 сервисов: db, redis, migrate, api, celery-worker, celery-beat), uv |

## 🔧 Инженерные решения

**1. Celery + async SQLAlchemy.**
*Проблема:* таска синхронна, а async-код запускается через `asyncio.run()`. Каждый запуск создаёт новый event loop, и соединения asyncpg из пула, созданного в другом loop, падают с ошибками «attached to a different loop». Первая таска проходила, вторая нет.
*Решение:* в воркере один ленивый engine на процесс с `NullPool`, соединение живёт ровно одну сессию. Единая точка получения UoW для задач: `create_task_uow()`. В API остался обычный пул.
*Результат:* ошибки event loop исчезли, дублирование кода создания engine в тасках убрано.

**2. Двухуровневые ретраи для LLM.**
*Проблема:* таймаут лечится повтором через секунду, а 429 и 503 нет. Ждать их через `sleep` внутри таски значит держать воркер впустую.
*Решение:* tenacity внутри клиента повторяет только таймауты и сетевые сбои (0.5–2 с). 429 и 5xx превращаются в типизированные исключения и уходят в Celery `autoretry_for` с backoff, а воркер тем временем свободен. Невалидный ответ или 4xx сразу переводят тест в `FAILED`.
*Результат:* при единичных таймаутах генерация восстанавливается за 1–2 с вместо десятков секунд backoff Celery. Попутно найден и исправлен баг: 504 попадал в ветку «5xx» раньше ветки «таймаут».

**3. Ни одна задача не зависает навсегда.**
*Проблема:* если таска упала или повисла, тест остаётся в `GENERATING`.
*Решение:* базовый класс таски с `on_failure` переводит запись в `FAILED` с защитой от гонки (обновление только из `GENERATING` / `PENDING`). `soft_time_limit` и `time_limit` вычисляются из настроек клиента: `(max_retries + 1) × timeout + паузы + запас`. Тот же расчёт использован для `stop_grace_period` воркера в `docker-compose.yml`.
*Результат:* состояние «навсегда в процессе» невозможно, а при смене таймаута в `.env` лимиты подстраиваются сами.

**4. Безопасность аутентификации.**
*Проблема:* по времени ответа можно узнать, зарегистрирован ли email (мгновенный отказ против ~250 мс на bcrypt). Сам bcrypt блокирует event loop и ограничен 72 байтами.
*Решение:* проверка фиктивного хеша для несуществующего пользователя, SHA-256 prehash перед bcrypt, хеширование через `asyncio.to_thread`. Refresh-токены хранятся в БД только в виде хеша и ротируются. Токены лежат в HttpOnly-cookie, число сессий на пользователя ограничено, просроченные токены чистит Celery Beat. На auth-эндпоинтах стоит rate limit.
*Результат:* время ответа не выдаёт существование аккаунта, а параллельные логины не блокируют друг друга.

**5. Ошибки БД как типизированные исключения.**
*Проблема:* любое нарушение целостности превращалось в один общий `UniqueViolationError`, и по логам было непонятно, какое ограничение сработало.
*Решение:* базовый репозиторий разбирает `IntegrityError` по SQLSTATE из `orig` (`23505`, `23503`, `23514`) и поднимает `UniqueViolationError`, `ForeignKeyViolationError` или `CheckViolationError`. Сервис ловит нужный тип и возвращает бизнес-ошибку. Парсить текст сообщения не требуется.
*Результат:* причина падения видна по типу исключения.

## 🚀 Запуск локально

Нужны Docker с Compose и Node.js (для фронтенда).

**1. Переменные окружения**

```bash
cp .env.example .env
cp frontend/.env.example frontend/.env
```

Backend читает `.env` из корня репозитория, и тот же файл подключается в контейнеры. Все переменные из `.env.example` обязательны: у `Settings` в `backend/src/config.py` нет значений по умолчанию, кроме `LOG_LEVEL`. Заменить нужно следующие:

| Переменная | Что указать |
|---|---|
| `GEMINI_API_KEY` | Ключ из [Google AI Studio](https://aistudio.google.com/apikey) |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | OAuth-клиент типа «Web application» из [Google Cloud Console](https://console.cloud.google.com/apis/credentials) (APIs & Services → Credentials). Нужны только для входа через Google |
| `JWT_SECRET_KEY` | Длинная случайная строка, например `openssl rand -hex 32` |
| `FAKE_PASSWORD_HASH` | Любой валидный bcrypt-хеш. Используется для выравнивания времени ответа при логине |
| `DB_PASSWORD` | Пароль Postgres. Compose не стартует без него |

Значения хоста БД и Redis в `.env` (`localhost`) рассчитаны на запуск с хоста. Внутри контейнеров `docker-compose.yml` сам подменяет `DB_HOST`, `DB_PORT` и адреса Redis и Celery на адреса сервисов `db` и `redis`.

**Какие значения должны совпадать**

- **Redirect URI в Google Cloud Console** должен совпадать с `GOOGLE_REDIRECT_URI` и указывать на callback бэкенда: `http://localhost:8000/auth/google/callback`. Иначе Google отклонит вход.
- **`FRONTEND_REDIRECT_URL`** (по умолчанию `http://localhost:5173/dashboard`) — адрес, куда бэкенд возвращает пользователя после входа через Google.
- **`VITE_API_BASE_URL`** во `frontend/.env` должен совпадать с адресом API (`http://localhost:8000`).
- **CORS.** Список разрешённых origin зашит в `backend/src/main.py`: `localhost` и `127.0.0.1` на портах 3000 и 5173. Для фронтенда на другом порту список нужно дополнить.
- **Cookie.** В примере `SESSION_COOKIE_SECURE=True`. Chrome и Firefox принимают такие cookie на `localhost` по HTTP. Если вход не держится (например, в Safari), поставьте `False` для локальной разработки.

**2. Бэкенд, БД, Redis и воркеры**

```bash
docker compose up -d --build
```

Поднимутся Postgres, Redis, одноразовый контейнер миграций (`alembic upgrade head`), API, Celery worker и Celery beat.

**3. Фронтенд**

```bash
npm --prefix frontend install
npm --prefix frontend run dev
```

**Порты**

| Сервис | Порт |
|---|---|
| Фронтенд (Vite) | 5173 |
| API (Swagger на `/docs`) | 8000 |
| PostgreSQL (с хоста) | 6432 |
| Redis | 6379 |

Проверка работоспособности API: `GET http://localhost:8000/health`.

## 📁 Структура репозитория

```
English-Bot/
├── backend/
│   ├── src/
│   │   ├── api/             # роутеры, схемы, зависимости, SSE, exception handlers
│   │   ├── application/     # сервисы, интерфейсы, DTO
│   │   ├── domain/          # сущности, enum-ы, исключения
│   │   ├── infrastructure/  # database, llm, redis, tasks (Celery), auth, http
│   │   ├── config.py        # настройки из переменных окружения
│   │   └── main.py          # точка входа FastAPI
│   ├── migrations/          # Alembic (7 миграций)
│   ├── Dockerfile
│   └── pyproject.toml
├── frontend/
│   └── src/
│       ├── api/             # HTTP-клиент, SSE и polling статусов
│       ├── auth/            # контекст авторизации, защищённые маршруты
│       ├── components/
│       └── pages/           # Landing («/» для гостя), Dashboard, Topics, Test, Attempt, Login, Register
├── docs/screenshots/        # скриншоты для README
├── docker-compose.yml
└── .env.example
```

## 👤 Автор

**Ростислав** — проект спроектирован и написан целиком: архитектура бэкенда, API, БД, фоновые задачи, интеграция с LLM и фронтенд.
