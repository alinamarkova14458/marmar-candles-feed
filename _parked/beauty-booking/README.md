# beauty-booking — сайт мастера с записью, депозитом и Google Календарём (MVP)

Один код на всех мастеров. Новый мастер = запись в `src/tenant.ts` (услуги, часы, депозит, календарь, домен) + тексты сайта.

## Как работает
1. Сайт (`public/`) — статический, на Cloudflare Workers Assets.
2. `GET /api/slots` — свободное время: часы работы − занятость из Google Календаря мастера − брони в базе (D1), с буфером на уборку.
3. `POST /api/book` — атомарная бронь (двойная запись невозможна, проверено 5 параллельными запросами), слот держится 31 мин, клиентка уходит в Stripe Checkout.
4. Stripe webhook `checkout.session.completed` → статус `confirmed`, событие в Google Календарь, письма клиентке (с .ics и ссылкой отмены) и мастеру. Повторы webhook не дублируют.
5. `atcelt.html` — отмена: раньше чем за `cancelHours` — депозит возвращается автоматически, событие удаляется из календаря.
6. Cron каждые 30 мин: снимает просроченные брони, шлёт напоминание за ~24 ч.

Без секретов работает в режиме демо: без календаря, без оплаты (бронь подтверждается сразу), письма только в лог.

## Запуск локально
```
npm i
npx wrangler d1 migrations apply beauty-booking --local
npx wrangler dev
npx vitest run
```

## Запуск в бою (один раз)
1. `npx wrangler d1 create beauty-booking` → вписать `database_id` в `wrangler.toml`; `npx wrangler d1 migrations apply beauty-booking --remote`.
2. Google: сервисный аккаунт с Calendar API; мастер в настройках своего календаря даёт доступ его e-mail «Вносить изменения в мероприятия». `calendarId` = адрес её календаря.
3. Stripe: платформенный аккаунт + Connect; у мастера `stripeAccount: "acct_..."` — деньги идут сразу ей. Webhook на `https://<домен>/api/stripe-webhook`, события `checkout.session.completed`, `checkout.session.expired`.
4. Письма: Resend (бесплатный тариф), подтверждённый домен отправителя.
5. Секреты: `wrangler secret put GOOGLE_SA_JSON | STRIPE_SECRET_KEY | STRIPE_WEBHOOK_SECRET | RESEND_API_KEY`, переменная `MAIL_FROM`.
6. `npx wrangler deploy`, домен мастера — в Custom Domains и в `hosts`.

## Пока нет (сознательно)
SMS, несколько мастеров в одном салоне, перенос без отмены, кабинет мастера (всё через Google Календарь), защита от спама бронями (держатся только 31 мин), политика конфиденциальности (нужна до запуска).
