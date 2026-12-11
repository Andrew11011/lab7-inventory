# Сервіс інвентаризації (Лабораторна робота № 7)

Вебсервіс обліку речей на Node.js, Express.js 5, PostgreSQL та Docker.

## Швидкий старт

1. Клонуйте репозиторій та перейдіть у директорію проєкту:
   ```bash
   git clone https://github.com/Andrew11011/lab7-inventory.git
   cd lab7-inventory
   ```

2. Створіть файл `.env` на основі зразка та за потреби змініть значення (зокрема пароль БД):
   ```bash
   cp .env.sample .env
   ```

3. Запустіть сервіс і базу даних у Docker:
   ```bash
   docker compose up --build
   ```

4. Після запуску сервіс доступний за адресою `http://localhost:3000` (або іншим портом, вказаним у `SERVER_PORT` у `.env`):
   - Інтерактивна документація Swagger UI: `http://localhost:3000/docs`
   - Форма реєстрації: `http://localhost:3000/RegisterForm.html`
   - Форма пошуку: `http://localhost:3000/SearchForm.html`
   - Колекція запитів Postman для імпорту: `collection.json` у корені репозиторію.

## Специфікація API

### Формати даних

**Об'єкт речі (`Item`, `application/json`):**
```json
{
  "id": 1,
  "name": "Проєктор Epson",
  "description": "Аудиторія 305",
  "photoUrl": "/items/1/photo",
  "createdAt": "2026-12-11T12:00:00.000Z"
}
```
- `id` (`integer`, лише сервер) — унікальний ідентифікатор.
- `name` (`string`, обов'язкове при створенні) — назва речі.
- `description` (`string`, необов'язкове, за замовчуванням `""`) — опис речі.
- `photoUrl` (`string | null`, лише сервер) — відносне посилання на фото або `null`, якщо фото відсутнє.
- `createdAt` (`string`, ISO 8601, лише сервер) — дата та час реєстрації.

**Об'єкт помилки (`Error`, `application/json`):**
```json
{
  "error": "Повідомлення про помилку"
}
```

### Таблиця операцій

| Операція | Метод і шлях | Content-Type запиту | Параметри / Тіло запиту | Успішна відповідь | Помилки (JSON) |
|---|---|---|---|---|---|
| Віддати форму реєстрації | `GET /RegisterForm.html` | — | — | `200 OK` (`text/html`) | `405` (`Allow: GET`) |
| Віддати форму пошуку | `GET /SearchForm.html` | — | — | `200 OK` (`text/html`) | `405` (`Allow: GET`) |
| Зареєструвати нову річ | `POST /items` | `multipart/form-data` | `name` (`string`, обов'язк.), `description` (`string`, необов.), `photo` (`file`, необов., jpeg/png/webp/gif ≤ 5 МБ) | `201 Created` (`application/json`), заголовок `Location: /items/{id}`, тіло: `Item` | `400` (немає `name` або файл не є зображенням / > 5 МБ), `405` (`Allow: GET, POST`) |
| Отримати список усіх речей | `GET /items` | — | — | `200 OK` (`application/json`), тіло: `Item[]` | `405` (`Allow: GET, POST`) |
| Отримати одну річ | `GET /items/:id` | — | path: `id` (`integer > 0`) | `200 OK` (`application/json`), тіло: `Item` | `400` (некоректний `id`), `404` (річ не знайдена), `405` (`Allow: GET, PATCH, DELETE`) |
| Змінити назву та/або опис | `PATCH /items/:id` | `application/json` | path: `id` (`integer > 0`); body: `name` (`string`, не порожній) та/або `description` (`string`) — хоча б одне поле | `200 OK` (`application/json`), тіло: оновлений `Item` | `400` (некоректний `id`, невалідний JSON, порожній `name` або немає полів), `404` (річ не знайдена), `405` (`Allow: GET, PATCH, DELETE`) |
| Видалити річ | `DELETE /items/:id` | — | path: `id` (`integer > 0`) | `204 No Content` (без тіла) | `400` (некоректний `id`), `404` (річ не знайдена), `405` (`Allow: GET, PATCH, DELETE`) |
| Отримати фото речі | `GET /items/:id/photo` | — | path: `id` (`integer > 0`) | `200 OK` (`image/jpeg`, `image/png`, `image/webp` або `image/gif`), бінарне зображення | `400` (некоректний `id`), `404` (річ не знайдена або фото відсутнє), `405` (`Allow: GET, PUT`) |
| Замінити фото речі | `PUT /items/:id/photo` | `multipart/form-data` | path: `id` (`integer > 0`); body: `photo` (`file`, обов'язк., jpeg/png/webp/gif ≤ 5 МБ) | `200 OK` (`application/json`), тіло: оновлений `Item` | `400` (некоректний `id`, файл не передано або не є зображенням / > 5 МБ), `404` (річ не знайдена), `405` (`Allow: GET, PUT`) |
| Знайти річ через форму | `POST /search` | `application/x-www-form-urlencoded` | `id` (`integer > 0`, обов'язк.), `includePhoto` (`"on"`, необов.) | `200 OK` (`application/json`), тіло: `{ id, name, description, createdAt }` (+ `photoUrl`, якщо `includePhoto` увімкнено) | `400` (некоректний або порожній `id`), `404` (річ не знайдена), `405` (`Allow: POST`) |
| Документація API | `GET /docs` | — | — | `200 OK` (`text/html`) — Swagger UI | — |