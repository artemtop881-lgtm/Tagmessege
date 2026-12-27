# tagengram — исправления (iOS 27.3 + покупки + синхронизация Telegram)

Что добавлено и исправлено:
1. **Серверные маршруты покупок и баланса (`server/routes/shop.js`, подключено в `server/server.js`)**:
   - `GET /api/wallet` — баланс `tagenStars` и статус `tagengram Premium`.
   - `POST /api/pay/stars` — пополнение звёзд.
   - `GET /api/shop/catalog` — каталог подарков и кастомных подарков.
   - `POST /api/shop/premium` — оформление подписки (годовой/месячный/демо-тариф) с проверкой баланса.
   - `POST /api/shop/buy` — покупка подарков (`Snake Box`, `Neon Vault`, `Rocket` и др.) с записью в `myGifts` и `gifts-history`.
   - `POST /api/shop/upgrade` — улучшение подарка.
2. **Профиль по умолчанию без описания и аватара + синхронизация с Telegram (`server/botAuth.js`, `client/sync.js`)**:
   - Новые пользователи создаются с пустым `bio: ''` и `avatar: null`.
   - Добавлен `TG_SYNC_PROFILE()` для подтягивания `name` и `username` из Telegram WebApp.
3. **Тема iOS 27.3 Liquid Glass (`client/themes/ios27.css` + копия в `android-studio/app/src/main/assets/www/themes/ios27.css`)**.

## Деплой
1. Закоммить изменения в GitHub и дождаться редеплоя на Render.
2. В Android Studio при необходимости выполнить `./sync-web.sh` и пересобрать APK.
