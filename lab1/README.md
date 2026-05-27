# Лабораторна робота №1
## «Створення веб сервісів у вигляді образів за допомогою Docker»

**Варіант 4** — REST сервіс на NodeJS, що виконує CRUD операції для даних які містяться в трьох зв'язаних таблицях.

---

## 1. Мета роботи

Вивчення основ створення образів за допомогою Docker.

---

## 2. Завдання

1. Налаштувати Docker.
2. Створити Dockerfile та необхідний набір файлів для створення образу відповідно до завдання.
3. Надіслати посилання на репозиторій з файлами для перевірки.

---

## 3. Обладнання та матеріали

- Персональний комп'ютер (Linux, x86-64)
- Docker 29.1.3
- Node.js 20 (всередині образу)
- pnpm 11.0.9

---

## 4. Практична частина

### 4.1. Вибір технологій

| Компонент | Вибір |
|---|---|
| Мова | TypeScript 5.x |
| Фреймворк | Express 4 |
| Вбудована СКБД | SQLite (через `better-sqlite3`) |
| Зовнішня СКБД | PostgreSQL (через `pg`) |
| Тести | Jest + Supertest |
| Документація | Swagger UI (`swagger-ui-express`) |

---

### 4.2. Структура проєкту

```
lab1/
├── Dockerfile
├── package.json
├── tsconfig.json
├── pnpm-lock.yaml
├── src/
│   ├── index.ts          # точка входу, запуск сервера
│   ├── app.ts            # Express-застосунок, маршрути
│   ├── db/
│   │   ├── index.ts      # фабрика адаптерів SQLite/PostgreSQL
│   │   ├── migrate.ts    # ініціалізація схеми БД
│   │   └── seed.ts       # початкові дані
│   ├── routes/
│   │   ├── authors.ts    # CRUD /authors
│   │   ├── books.ts      # CRUD /books
│   │   └── reviews.ts    # CRUD /reviews
│   └── docs/
│       └── openapi.ts    # OpenAPI 3.0 специфікація
└── tests/
    ├── setup.ts           # in-memory SQLite для тестів
    ├── authors.test.ts
    ├── books.test.ts
    └── reviews.test.ts
```

---

### 4.3. Схема бази даних (три пов'язані таблиці)

```
authors
  id   INTEGER PRIMARY KEY AUTOINCREMENT
  name TEXT NOT NULL
  bio  TEXT

books
  id        INTEGER PRIMARY KEY AUTOINCREMENT
  title     TEXT NOT NULL
  author_id INTEGER REFERENCES authors(id) ON DELETE CASCADE

reviews
  id      INTEGER PRIMARY KEY AUTOINCREMENT
  book_id INTEGER REFERENCES books(id) ON DELETE CASCADE
  rating  INTEGER CHECK(rating BETWEEN 1 AND 5)
  comment TEXT
```

Зв'язки: `authors` → `books` → `reviews` (каскадне видалення).

---

### 4.4. Підтримка зовнішньої та вбудованої СКБД

Вибір СКБД здійснюється за допомогою змінних оточення:

| Змінна | Значення | Результат |
|---|---|---|
| `DATABASE_URL` не задано | — | SQLite, файл за шляхом `DB_PATH` |
| `DB_PATH` | `/data/library.db` (за замовчуванням) | шлях до SQLite-файлу |
| `DATABASE_URL` | `postgres://user:pass@host:5432/db` | підключення до PostgreSQL |

Логіка вибору в `src/db/index.ts`:

```typescript
if (process.env.DATABASE_URL) {
  instance = new PgAdapter(process.env.DATABASE_URL);
} else {
  instance = new SqliteAdapter(process.env.DB_PATH ?? '/data/library.db');
}
```

Обидва адаптери реалізують єдиний інтерфейс `DbAdapter` (`run`, `all`, `get`, `close`), тому маршрути не залежать від типу бази.

---

### 4.5. Автоматична ініціалізація БД

При кожному запуску контейнера викликаються:

1. `runMigrations()` — створює таблиці через `CREATE TABLE IF NOT EXISTS`.
2. Перевірка: якщо `COUNT(*) FROM authors = 0`, викликається `runSeed()`.
3. `runSeed()` — вставляє початкові дані (2 автори, 3 книги, 3 відгуки).

---

### 4.6. REST API — ендпоінти

| Метод | Шлях | Опис |
|---|---|---|
| GET | `/authors` | список авторів |
| GET | `/authors/:id` | автор за ID |
| POST | `/authors` | створити автора |
| PUT | `/authors/:id` | оновити автора |
| DELETE | `/authors/:id` | видалити автора |
| GET | `/books` | список книг (з `author_name`) |
| GET | `/books/:id` | книга за ID |
| POST | `/books` | створити книгу |
| PUT | `/books/:id` | оновити книгу |
| DELETE | `/books/:id` | видалити книгу |
| GET | `/reviews` | список відгуків (з `book_title`) |
| GET | `/reviews/:id` | відгук за ID |
| POST | `/reviews` | створити відгук |
| PUT | `/reviews/:id` | оновити відгук |
| DELETE | `/reviews/:id` | видалити відгук |
| GET | `/health` | перевірка стану сервісу |
| GET | `/docs` | Swagger UI (інтерактивна документація) |
| GET | `/openapi.json` | OpenAPI 3.0 специфікація |

---

### 4.7. Unit-тести

Тести написані на **Jest + Supertest** та запускаються **під час компіляції образу** (`RUN pnpm test` у Dockerfile). Якщо хоча б один тест не пройде — образ не буде створено.

Тести використовують in-memory SQLite (`:memory:`), тому не потребують зовнішніх залежностей.

**Результат виконання тестів:**

```
PASS tests/authors.test.ts
PASS tests/books.test.ts
PASS tests/reviews.test.ts

Test Suites: 3 passed, 3 total
Tests:       35 passed, 35 total
Time:        4.624 s
```

Покриття: GET (list + by id), POST (успіх + валідація), PUT (успіх + 404), DELETE (успіх + 404) для кожного з трьох ресурсів.

---

### 4.8. Dockerfile

Використовується **багатоетапна збірка** (multi-stage build):

```dockerfile
# Етап 1: builder — встановлення залежностей, запуск тестів, компіляція TS
FROM node:20-alpine AS builder
RUN apk add --no-cache python3 make g++   # для нативних модулів better-sqlite3
RUN npm install -g pnpm
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile
COPY tsconfig.json ./
COPY src/ ./src/
COPY tests/ ./tests/
RUN pnpm test        # ← тести під час збірки
RUN pnpm build       # компіляція TypeScript → dist/
RUN pnpm prune --prod

# Етап 2: runtime — мінімальний образ без dev-залежностей
FROM node:20-alpine AS runtime
RUN apk add --no-cache libstdc++
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
ENV DB_PATH=/data/library.db PORT=3000 NODE_ENV=production
VOLUME ["/data"]
CMD ["node", "dist/index.js"]
```

**Переваги multi-stage:** фінальний образ не містить компілятора TypeScript, Jest, вихідних файлів `.ts` та інструментів збірки.

---

### 4.9. Перевірка роботи контейнера

**Збірка образу:**

```bash
docker build -t library-rest-api .
```

Під час збірки автоматично виконались 35 unit-тестів — всі пройшли успішно.

**Запуск з вбудованою SQLite та монтуванням тому:**

```bash
docker run -p 3000:3000 -v $(pwd)/data:/data library-rest-api
```

Логи контейнера:
```
Using embedded SQLite database at /data/library.db
Seeding initial data...
Server running on port 3000
```

**Перевірка ендпоінтів:**

```bash
curl http://localhost:3000/health
# {"status":"ok"}

curl http://localhost:3000/authors
# [{"id":1,"name":"George Orwell","bio":"English novelist and essayist"},
#  {"id":2,"name":"Frank Herbert","bio":"American science fiction author"}]

curl http://localhost:3000/books
# [{"id":1,"title":"1984","author_id":1,"author_name":"George Orwell"},
#  {"id":2,"title":"Animal Farm","author_id":1,"author_name":"George Orwell"},
#  {"id":3,"title":"Dune","author_id":2,"author_name":"Frank Herbert"}]

curl http://localhost:3000/reviews
# [{"id":1,"book_id":1,"rating":5,"comment":"A masterpiece of dystopian fiction","book_title":"1984"},
#  {"id":2,"book_id":2,"rating":4,"comment":"A sharp political allegory","book_title":"Animal Farm"},
#  {"id":3,"book_id":3,"rating":5,"comment":"Epic world-building","book_title":"Dune"}]
```

**Постійне збереження даних** — SQLite-файл зберігається у змонтованому томі:

```
/tmp/library-data/
  library.db      (4.0K)
  library.db-shm  (32K)
  library.db-wal  (109K)
```

**Підключення до вбудованої БД ззовні контейнера** — SQLite є файловою базою, тому доступ здійснюється через змонтований том:

```bash
# Прочитати БД напряму з хосту (після монтування тому):
sqlite3 ./data/library.db "SELECT * FROM authors;"
```

**Запуск із зовнішньою PostgreSQL:**

```bash
docker run -p 3000:3000 \
  -e DATABASE_URL=postgres://user:pass@host:5432/library \
  library-rest-api
```

**Swagger UI** доступний за адресою `http://localhost:3000/docs` — інтерактивна документація з можливістю тестування запитів у браузері.

---

## 5. Висновки

В ході виконання лабораторної роботи було:

- Розроблено REST сервіс на **TypeScript/Node.js** з повним набором CRUD-операцій для трьох пов'язаних таблиць (`authors`, `books`, `reviews`).
- Реалізовано підтримку **двох режимів СКБД**: вбудованої SQLite та зовнішньої PostgreSQL з вибором через змінні оточення.
- Налаштовано **автоматичну ініціалізацію** схеми та початкових даних при першому запуску.
- Написано **35 unit-тестів** (Jest + Supertest), які виконуються під час компіляції образу.
- Створено **багатоетапний Dockerfile**, що забезпечує мінімальний розмір фінального образу.
- Додано **Swagger UI** для інтерактивної документації API.
- Підтверджено коректну роботу контейнера: всі ендпоінти відповідають, дані зберігаються між перезапусками.
