# UNDESK — публикация на Render

## Важно
Репозиторий должен содержать эти файлы в корне. Это серверное приложение Node.js; одного HTML-файла недостаточно для совместных данных.

## Render Web Service
- Language: Node
- Branch: main
- Root Directory: оставить пустым
- Build Command: `npm install`
- Start Command: `npm start`
- Instance: Free для первоначального теста

## Переменные окружения в Render
В разделе Environment добавьте:
- `ACCESS_CODE` — общий код входа. Сейчас можно временно задать `1337`, но для публичного сайта это очень слабый код. Лучше использовать длинную случайную фразу и передать её второму пользователю безопасно.
- `SESSION_SECRET` — длинная случайная строка не менее 32 символов.
- `DATABASE_URL` — Internal Database URL от PostgreSQL в Render.
- `NODE_ENV` — `production`

## База данных
Создайте PostgreSQL database в Render и скопируйте её Internal Database URL в `DATABASE_URL` у Web Service. Оба пользователя будут видеть один набор заметок.

## Домен
После успешного Deploy откройте Settings → Custom Domains у Web Service и добавьте `undesk.cc`. Затем внесите DNS-записи, которые покажет Render, у регистратора домена.

Не добавляйте пароли, адреса, документы или другие чувствительные сведения в заметки. Бесплатные тарифы и базы данных могут иметь ограничения/срок хранения — проверьте условия Render перед использованием.
