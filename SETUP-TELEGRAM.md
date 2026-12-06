# Подключение входа через Telegram (Cloudflare Pages)

1. Создайте KV-хранилище: Cloudflare → Workers & Pages → KV → Create namespace (например `lavka-data`).
2. В проекте Pages: Settings → Functions → KV namespace bindings → добавьте переменную `DATA` → ваше хранилище.
3. Settings → Variables and Secrets (Production):
   - `BOT_TOKEN` (Secret) — токен бота от @BotFather.
   - `ADMIN_IDS` — ваш Telegram ID (узнать: @userinfobot). Несколько через запятую.
4. Выложите папку целиком, вместе с `functions/`. Загрузка «перетаскиванием» тоже подхватывает `functions/`.
5. В @BotFather → ваш бот → Menu Button / Web App → адрес сайта.

Проверка: откройте бота. В Настройках сверху будет карточка аккаунта с ролью.
Без Telegram (обычный браузер) приложение работает как раньше: локально, все функции.
