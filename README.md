# tahengram

Telegram-клон: OLED / Dark / Glass / Winter / Light, подарки, мини-плеер, профиль. Работает как сайт, Telegram Mini App и APK (Capacitor).

```
client/      index.html, styles.css, app.js, themes.js, gifts.js, gift-icons.js, sync.js
server/      server.js, db.js, auth.js, routes/, storage/fileDb.js
data/        users.json, chats.json, messages.json, gifts-history.json, versions.json, uploads-index.json, uploads/  (создаются сами)
android-studio/   готовый проект Android Studio (WebView), собирается в .apk
```

## API (заголовок `x-user-id` обязателен; клиент создаёт его сам)
| Метод | Путь | Что делает |
|---|---|---|
| GET/PUT | `/api/state` | всё состояние клиента (тема, версия, профиль, подарки) |
| GET/PATCH | `/api/users/me` | профиль, тема, версия, username |
| GET | `/api/users?q=@name` | поиск по @username |
| GET/POST | `/api/chats` | список чатов (`last`, `unread`) / создать (`private`, `group`, `channel`) |
| PATCH / PUT | `/api/chats/:id`, `/api/chats/:id/draft` | закрепить, черновик |
| GET/POST | `/api/chats/:id/messages` | сообщения (`?after=ts`), отправка (reply, voice, audio, file) |
| POST | `/api/messages/:id/reactions` | реакция (повтор снимает) |
| POST | `/api/gifts/send`, GET `/api/gifts/history` | подарок в чат, история |
| POST | `/api/upload` | `{kind, name, mime, data: "data:...;base64,..."}` → `/uploads/<kind>/<hash>.<ext>` |
| GET | `/api/export` | резервная копия своих данных |
| GET/POST | `/api/admin/backup`, `/restore` | полный бэкап (заголовок `x-admin-token`) |

Загрузки: jpg/png/webp/gif, mp3/m4a/ogg/webm/wav, mp4/webm. SVG и HTML запрещены, тип проверяется по содержимому, имя файла — хэш.

## Важно про базу на Render
На бесплатном плане диск **стирается** при каждом рестарте и деплое, вместе с `data/` и загрузками. Варианты:
1. **Persistent Disk** (платный план Starter): в `render.yaml` раскомментируй `disk` и `DATA_DIR=/var/data`.
2. **Бэкап вручную** на бесплатном плане: перед деплоем скачай `GET /api/admin/backup` (с `x-admin-token`), после деплоя отправь файл в `POST /api/admin/restore`. Загруженные файлы (`uploads/`) этим не сохраняются, аватары придётся загрузить снова.
3. Каждый пользователь может скачать свои данные кнопкой «Скачать резервную копию» в окне тем.

`data/` в git не попадает (см. `.gitignore`): там живые данные. Сервер создаёт пустые файлы при первом запуске.

## Безопасность
`x-user-id` — это просто идентификатор, а не пароль: кто знает чужой id, тот может писать от его имени. Для публичного запуска добавь вход (например, проверку `initData` Telegram Mini App или токены).

## Чеклист
**Локально**
1. `npm install`
2. `cp .env.example .env` (значения можно оставить), затем `npm start`
3. Открой http://localhost:3000, проверь http://localhost:3000/api/health

**GitHub**
1. `git init && git add . && git commit -m "tahengram"`
2. Создай пустой репозиторий на GitHub, затем `git remote add origin <url> && git push -u origin main`

**Render**
1. New → Blueprint → выбери репозиторий (подхватит `render.yaml`), либо Web Service: Build `npm install`, Start `npm start`
2. Дождись статуса Live и открой ссылку `https://<имя>.onrender.com`
3. Для Telegram Mini App: в @BotFather → Menu Button / Web App → вставь эту ссылку

**Проверка файловой базы**
1. Открой приложение, смени тему, загрузи аватар
2. `https://<адрес>/api/state` с заголовком `x-user-id` (его id: `localStorage.tg_uid` в консоли браузера) покажет сохранённое состояние
3. В Render → Shell (на платном плане) выполни `ls data data/uploads/avatar`: должны быть `users.json` и файл аватара
4. Сделай Manual Deploy и убедись, что данные остались (на диске) или восстанови их из бэкапа

## Сборка APK в Android Studio
1. Сначала задеплой сервер на Render (см. выше) и скопируй адрес вида `https://имя.onrender.com`.
2. Открой в Android Studio папку `android-studio/` (File → Open). Студия сама скачает Gradle 8.7 и Android SDK 34 (нужен JDK 17, он встроен в студию).
3. В `app/src/main/res/values/strings.xml` замени `server_url` на адрес Render.
4. Если менял что-то в `client/`, выполни в папке `android-studio/`: `bash sync-web.sh` (копирует клиент в `assets/www`, это автономная копия на случай, когда нет сети).
5. Build → Build Bundle(s) / APK(s) → Build APK(s). Готовый файл: `app/build/outputs/apk/debug/app-debug.apk`.
6. Для публикации: Build → Generate Signed Bundle / APK.

Как это работает: приложение открывает твой сайт на Render, поэтому база (`data/*.json`) и загрузки хранятся на сервере. Без сети или без адреса в `strings.xml` открывается встроенная копия клиента, и данные лежат в самом телефоне.

## Что нового в подарках
- Иконки подарков берутся из `client/gift-icons.js`.
- При отправке подарка фон, узор и модель выпадают случайно (рулетка с анимацией) с процентами редкости.
- В чате подарок стоит по центру: карточка уже, но выше. «Посмотреть» открывает таблицу (владелец, модель, узор, фон, тираж).
- «Применить на профиль» делает подарок плавающим пузырьком вокруг аватарки.
- Нажми на 💎 «Баланс» в профиле: откроется карточка GRAM с демо-пополнением, списанием и магазином (Premium и подарки за GRAM).

## Что нового в этой версии
- Чатов в начале нет. При первом запуске приложение просит имя и @username. Друзей ищешь кнопкой ✏️ по @username (нужен сервер). Без сервера можно создать демо-контакт, он отвечает автоматически.
- В чате: текст, фото (📎), видео (📎), голосовые (🎤: нажми, говори, нажми ещё раз), видеокружки (⭕), подарки, реакции, ответы, правка и удаление.
- Новые сообщения подтягиваются сами каждые 2,5 секунды, прочтение показывается синими галочками.
- Фон профиля: ⋮ в профиле → «Фон профиля» (градиенты или своё фото).
- Музыка: ＋ в плейлисте, файлы сохраняются на телефоне и на сервере.
- Верхняя полоска с «YOTA» убрана. В Telegram приложение само просит полноэкранный режим, чтобы скрыть чёрную шапку Telegram.
- Эмодзи как на iPhone: на iPhone и Mac работают сами. На Android положи свой файл шрифта `AppleColorEmoji.ttf` в `client/fonts/` и пересобери APK. Сами картинки эмодзи Apple я в проект не вкладывал, они принадлежат Apple.

## Куда и что загружать (пошагово)
**1. GitHub**
1. Открой github.com → New repository → имя `tahengram` → Create (без README).
2. На странице репозитория нажми «uploading an existing file».
3. Распакуй `tahengram.zip` и перетащи внутрь браузера **содержимое папки `tahengram/`**: папки `client`, `server`, `data`, `android-studio` и файлы `package.json`, `render.yaml`, `.gitignore`, `.env.example`, `README.md`. Нажми Commit changes.
   (Если перетаскивание не берёт скрытые файлы вроде `.gitignore`, это нормально, можно добавить их через Add file → Create new file.)

**2. Render (сервер и база-файл)**
1. render.com → New → Web Service → подключи репозиторий `tahengram`.
2. Runtime: Node. Build Command: `npm install`. Start Command: `npm start`.
3. Environment → добавь `ADMIN_TOKEN` (любая длинная строка).
4. Для базы, которая не стирается: тариф Starter, Disks → Add Disk → Mount Path `/var/data` → Environment → `DATA_DIR` = `/var/data`. Без диска база (файлы `data/*.json`) сбрасывается при каждом деплое.
5. Когда статус Live, открой адрес вида `https://tahengram.onrender.com`. Это уже рабочий мессенджер: открой его с двух телефонов, зарегистрируй два @username и пиши друг другу.

**3. Android Studio (APK)**
1. Установи Android Studio, File → Open → выбери папку `android-studio/` из распакованного архива.
2. Подожди, пока Gradle синхронизируется (скачает всё нужное сам).
3. Открой `app/src/main/res/values/strings.xml` и замени `server_url` на адрес с Render.
4. Если менял что-то в `client/`: запусти `bash sync-web.sh` в папке `android-studio/`.
5. Build → Build Bundle(s) / APK(s) → Build APK(s) → когда появится «APK(s) generated», нажми locate. Файл `app-debug.apk` кидай на телефон и устанавливай (разреши установку из неизвестных источников).

**4. Telegram Mini App (по желанию)**
@BotFather → /newapp (или /setmenubutton) → вставь адрес Render.
