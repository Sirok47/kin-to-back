# План реализации контракта API «Кинто»

Источник истины по контракту — `docs/API_CONTRACT.md`. Этот документ фиксирует расхождения текущего кода с контрактом и поэтапный план работ.

## Текущий статус

- **Фаза 0 — выполнено** (см. раздел «Прогресс / решения»).
- **Фаза 2 — частично**: точечные правки Auth (см. «Прогресс / решения»). Остальное по Фазе 2 не делалось.
- **Следующая — Фаза 1** (БД и сущности). Перед началом нужно закрыть «Нужны решения»: пункты 2–4. Пункт 1 (хранение картинок) отложен — используем текущий `ImageStorage` (Supabase) как есть.
- Правило: **одна сессия = одна фаза**, правки только по названной фазе. После фазы — обновить этот раздел и прогнать `yarn build`.

## Критичные расхождения (сводно)

### Безопасность (срочно)

- `UserAuthGuard` / `AdminAuthGuard` вызывают `jwt.decode` вместо `verifyAsync` (`src/Middlewares/Guards/*.guard.ts`) — подпись и срок токена **не проверяются**. Контракт требует проверку на каждом запросе.
- Нет варианта доступа «Все + клиент» (гость / с токеном) — сейчас всё закрыто `UserAuthGuard`.

### Меню (`src/Modules/MenuCRUD/`)

- `GET /menu` возвращает `{ dishes: [...] }`, а контракт — голый `Dish[]`; поле `imageLink` вместо `imageUrl`.
- `id` — UUID, контракт — `number` (int).
- Нет `choiceGroups` / `dishChoiceOptions` (ни таблиц, ни логики).
- `DishCategoryIdEnum` / `MeasureUnitEnum` объявлены как **числовые** enum (`{ 'g', 'ml' }` → 0, 1, 2) — ломает валидацию `IsEnum` и хранение строк.
- `POST` / `PUT /menu` не соответствуют `CreateDishRequest`: нет цен из Presto, нет сохранения `id` групп/вариантов, нет soft-delete.
- `PATCH /menu/:id/status` возвращает 204, контракт — `AdminDish`; `DELETE` — hard delete + удаление картинки (контракт — soft delete, картинку блюда не удалять).
- Нет `POST /admin/upload`, а `GET /admin/presto/menu` живёт как `/order/menu`.

### Заказы (`src/Modules/Order/`) — переписать почти целиком

- Нет `POST /orders/quote`, `POST /orders`, `GET /admin/orders`, `PATCH /admin/orders/:id/status`, `POST /admin/orders/:id/presto`.
- Модель `OrderEntity` не содержит: `businessDate`, `number`, `deliveryType`, `address` как JSON, `paymentMethod`, `itemsTotal` / `discountAmount` / `deliveryPrice` / `total`, `status`, `etaMinutes`, `idempotencyKey`, `prestoSentAt` / `prestoOrderId`, `anonymizeOnFinish`, `isBirthday` / `isOrganization` / `appliedPromotion` / `giftKey`.
- Нет `orderItems` (снимок), `orderStatusHistory`, `orderCounters`, подарков (`kind: gift`).
- Нет логики акций / доставки / добавок / подарков и серверного расчёта цен (`pricing` / `promotions` с фронта).
- Статусы (`created` / `in progress` / ...) не совпадают с контрактом (`new` / `accepted` / `cooking` / `sent` / `closed` / `rejected`).

### Профиль / аккаунт (`src/Modules/Auth/Users/ProfileInfo/`)

- Роут `/user-info` вместо `/account/profile`; поля `name` / `email` / `address` вместо `addresses[]`, `defaultAddressId`, `lastUsedAddressId`.
- Нет `DELETE /account/profile` и обезличивания заказов.
- Нет `GET /account/orders` (есть `/order/my`, другая форма).

### Баннеры / файлы (`src/Modules/BannerCRUD/`, `src/Modules/Adapters/ImageStorage/`)

- `GET /banner` → `{ items: [] }` вместо `Banner[]`; `bannerLink` вместо `imageUrl`; `id` number вместо string; нет сортировки по `createdAt`.
- `POST /banner` возвращает `{ id }`, контракт — `Banner`.
- Хранение в **Supabase**, контракт — **локальный диск VPS + nginx** (архитектурное решение, см. «Нужны решения»).
- `uploadPhotoPipe` разрешает только png/jpeg, до 10 МБ, проверка по MIME; контракт — jpeg/png/webp/gif, ≤ 5 МБ, проверка **содержимого**.

### Статус сайта (`src/Modules/ServiceStatus/`)

- `PUT /status` возвращает 204, контракт — `SiteStatus` с телом.
- Миграции делали `interval`, а entity — `integer` (рассинхрон); нет гарантии одной строки.

### Авторизация (`src/Modules/Auth/`)

- `sendCode` / `signup` возвращают код в ответе; контракт в проде требует `204`, одноразовый код с коротким TTL и лимитом попыток. Сейчас TTL = 1 день, нет `attempts`, нет SMS-адаптера.
- Баг: `@Post('/code/:number')` + `@Param() { phoneNumber }` — имена не совпадают, телефон будет `undefined`.
- Админ хранится в БД, контракт — логин / хеш пароля в env.
- Нет нормализации телефона к `+7…`.

## План (по фазам)

### Фаза 0 — решения и фундамент — ✅ ВЫПОЛНЕНО

- [x] Починить enum на строковые значения (`DishCategoryIdEnum`, `MeasureUnitEnum`, `DishChoiceKindEnum` в `src/Modules/MenuCRUD/dishes.entity.ts`).
- [x] Починить guard'ы на `verifyAsync` (подпись + exp + роль): `UserAuthGuard`, `AdminAuthGuard`.
- [ ] `PUBLIC_BASE_URL` для `imageUrl` — **отложено** (вместе с вопросом хранения картинок).
- [ ] Общий формат ошибок `{ message, code }` и коды 409 — **отложено** на потом (не срочно).

### Фаза 1 — БД и сущности (миграции)

- `dishes` (int id, `imagePath`, `categoryId` строкой, `labels` json, `prestoHierarchicalId`, `deletedAt`), `dishChoiceGroups`, `dishChoiceOptions`.
- `users` / `addresses` (адреса отдельной таблицей, `defaultAddressId` / `lastUsedAddressId`).
- `smsCodes` (`codeHash`, `expiresAt`, `attempts`, `createdAt`).
- `siteSettings` (одна строка), `banners` (+`createdAt`, `imagePath`).
- `orders` (полная модель раздела 10), `orderItems`, `orderStatusHistory`, `orderCounters` (`businessDate` PK + `lastNumber`), уникальные индексы.

### Фаза 2 — Auth

- `sendCode` / `signup` → в проде `204`, одноразовый хеш-код, TTL 3–5 мин, лимит попыток / отправок, SMS-адаптер (заглушка + конфиг).
- Исправить маршрут `:phoneNumber`, нормализация `+7`.
- Админ: env-логин / хеш (согласовать, см. «Нужны решения»).
- Сохранить `POST /auth/refresh`.

Частично сделано (вне строгого порядка фаз, точечные правки):
- [x] Маршрут подтверждения кода: `POST /auth/code/:number` + `@Param` → `POST /auth/code` с телом `{ phoneNumber, code }` (`ConfirmCodeInputModel`); контракт обновлён.
- [x] Админ: fallback на env (`ADMIN_LOGIN` + `ADMIN_PASSWORD_HASH`, bcrypt), приоритет у БД.
- [x] Лимиты SMS: TTL 3–5 мин (config), cooldown повторной отправки, одноразовый код, попытки ввода с 429/сгоранием кода; per-route `@Throttle` на `sendCode`/`signup`/code.
- [x] Нормализация телефона к `+7` (`normalizeRuPhone` + `@Transform` в DTO; покрывает `sendCode`/`signup`/`/code`).
- [ ] Ответ `204` в проде (сейчас код всё ещё возвращается для дебага).
- [ ] SMS-адаптер (заглушка + конфиг).
- [ ] Миграции/финальная схема `smsCodes` — решается в Фазе 1 (Prisma).

### Фаза 3 — Меню

- `GET /menu` → `Dish[]`, `GET /menu/all` → `AdminDish[]`, правильные типы / id / `imageUrl` / `labels`.
- `POST` / `PUT` из `CreateDishRequest`, цены из Presto, сохранение `id`, soft-delete, `PATCH` → `AdminDish`.
- `POST /admin/upload`, `GET /admin/presto/menu`.

### Фаза 4 — Баннеры, файлы, статус

- Форматы / ответы по контракту, проверка содержимого, webp/gif, 5 МБ.
- Локальное хранение (если выбираем VPS) + заметки по nginx `client_max_body_size`, отдача статики.
- `PUT /status` → тело `SiteStatus`; одна строка гарантированно.

### Фаза 5 — Профиль / аккаунт

- `/account/profile` GET / PUT / DELETE, модель адресов; `DELETE` — транзакция обезличивания; `GET /account/orders` в форме `OrderHistory[]`.

### Фаза 6 — Заказы и цены

- Портировать чистые функции акций / доставки / добавок / подарков на бэкенд.
- `POST /orders/quote` и `POST /orders` со всеми проверками, пересчётом, `Idempotency-Key`, номером через `orderCounters` в транзакции, снимком позиций / подарков, гостем vs клиентом.

### Фаза 7 — Админ-заказы

- `GET /admin/orders`, `PATCH /admin/orders/:id/status` (история статусов, причина), `POST /admin/orders/:id/presto` (`sentToPresto` только после подтверждения, 502 при ошибке).

### Фаза 8 — Сквозное

- Swagger / DTO, тесты (unit + e2e), лимиты, ревью кодов ошибок, частичный `ValidationPipe` (whitelist / forbidNonWhitelisted).

## Нужны решения перед реализацией

1. **Картинки**: оставить Supabase или перейти на локальный диск VPS (как в контракте)? Это влияет на `ImageStorage` (адаптер уже абстрагирован — можно добавить `LocalStorage`).
2. **ID блюд**: контракт требует `int`, сейчас `UUID` — это ломающая миграция данных. Подтверждаем переход?
3. **Админ**: переносить логин / хеш из БД в env (как в контракте) или оставить в БД?
4. **Старые таблицы / данные заказов**: переписываем `Order`-модель «с нуля» с миграцией или допускаем потерю текущих dev-данных?

## Прогресс / решения

### Фаза 0 — выполнено

**Сделано:**
- Enum'ы в `src/Modules/MenuCRUD/dishes.entity.ts` переведены на строковые значения (`'soup' = 'soup'` и т.д.). Это чинит `@IsEnum` в `menu.dto.ts` и хранение строковых `categoryId` / `measureUnit`.
- `UserAuthGuard` и `AdminAuthGuard` (`src/Middlewares/Guards/`) переведены с `jwt.decode` на `jwt.verifyAsync` — теперь проверяются подпись и срок действия; невалидный токен → `401`, клиент на админ-маршруте → `403`.

**Принятые решения:**
- Формат ошибок `{ message, code }` и коды 409 — делаем позже (отдельная задача, не в Фазе 0).
- Место хранения картинок (VPS vs Supabase) — **отложено**, низший приоритет. Пока остаётся Supabase + `imageLink`/`bannerLink`; `PUBLIC_BASE_URL` тоже отложен.

**Проверка:** `yarn build` — успешно.

### Фаза 1 (частично, заказы — схема/сущности)

**Сделано (только сущности/контракт, без миграций — миграции генерит TypeORM):**
- `src/Modules/Order/entities/order.entity.ts`: `state`→`status` (`new|accepted|cooking|sent|closed|rejected`), `userId` nullable + `onDelete SET NULL`, добавлены `guestPhone`, JSON `address` (снимок), `paymentMethod`, `discountAmount/deliveryPrice/total/etaMinutes`, promo/gift-флаги, `anonymizeOnFinish`, `idempotencyKey` (unique), Presto-поля `prestoOrderId/prestoSentAt` + сохранены `accurateAddress/deliveryTimeLimit/changeAmount/comment`; добавлен `getBusinessDate('Europe/Moscow')` и метод `anonymize()`. Удалена связь с `PaymentEntity`.
- `src/Modules/Order/entities/order.dish.entity.ts`: позиция как снимок (`kind/addonId/optionIds/name/modifiers/categoryId/imagePath/prestoHierarchicalId/quantity/unitPrice/discountAmount/total`), `dishId` uuid nullable `SET NULL`, `count`→`quantity`, `onDelete CASCADE` от заказа.
- Удалён `order.payment.entity.ts`; из `order.module.ts`/репо/query убраны payment-связи.
- Адаптированы под новую схему: `order.dto.ts`, `order.repository.ts`, `order.queryRepo.ts`, `order.service.ts`, `PrestoAdapter` (`dto/create-order.dto.ts`) — guest/user-null-safe, берёт снимок позиции.
- `docs/API_CONTRACT.md`: добавлен раздел «Пропущено / не подтверждено» (`deliveryType`).

**Принятые решения (заказы):**
- `businessDate` отдельной колонкой не хранить — выводить из `createdAt` (Europe/Moscow). `number`-за-день и helper-таблица (`orderCounters`) — позже. `orderStatusHistory` — отложено.
- `customerName/customerPhone` не дублировать в БД: имя не хранить; телефон гостя хранить (`guestPhone`); DTO-имя/телефон решаются маппингом. `itemsTotal` не хранить, итог (`total`) хранить. `dishId` остаётся uuid.
- Presto-нужные поля вне DTO сохранены (`accurateAddress/deliveryTimeLimit/changeAmount/presto*`).

**Не делали (остаётся в Фазе 1):** сущности/миграции dishes/choiceGroups, users/addresses/smsCodes, siteSettings/banners, orderCounters/orderStatusHistory, номера-за-день; генерация миграций TypeORM. Фазы 6/7 (логика quote/create/admin/presto) — отдельно.

### Фаза 2 (частично, точечные правки)

**Сделано:**
- `POST /auth/code/:number` (баг: `@Param` `number` ≠ `phoneNumber`, плюс кодирование `+` в URL) заменён на `POST /auth/code` с телом `{ phoneNumber, code }` (`ConfirmCodeInputModel`, `src/Modules/Auth/Users/users.dto.ts`, `src/Modules/Auth/auth.controller.ts`). Контракт `docs/API_CONTRACT.md` обновлён.
- `adminLogIn`: приоритет БД, fallback на env (`ADMIN_LOGIN`, `ADMIN_PASSWORD_HASH` bcrypt) (`src/Modules/Auth/auth.service.ts`, `src/Settings/config.ts`). Для env-админа в JWT `userId = ADMIN_LOGIN`.
- Лимиты/TTL SMS (без миграций, без SMS-адаптера, код в ответе пока оставлен для дебага): `SMS_CODE_TTL_MIN`/`SMS_CODE_MAX_ATTEMPTS`/`SMS_RESEND_COOLDOWN_SEC` в config; `sms-confirmation.entity.ts` — сохранён `newCode(...)`, добавлены `attempts`/`lastSentAt` и методы `canResend/isExpired/hasAttemptsLeft/registerFailedAttempt/invalidateCode/consumeCode`; `users.service.ts` — cooldown -> 429; `auth.service.ts` — проверка TTL/attempts/одноразовость; `auth.controller.ts` — `@Throttle` 3/60с на `sendCode`/`signup`, 10/60с на `/code`.
- Нормализация телефона: `src/Utils/phone.ts` (`normalizeRuPhone`, `8`/`+7`/10 цифр/разделители -> `+7XXXXXXXXXX`) + `@Transform` в `UserInputModel` (`src/Modules/Auth/Users/users.dto.ts`), покрывает `sendCode`/`signup`/`/code`.

**Не делали (остаётся в Фазе 2):** `204` в проде, SMS-адаптер. Схема/миграции — Фаза 1 (Prisma).

**Проверка:** `yarn build` — успешно.

### Журнал
- Фаза 0 — выполнено (enum + guards).
- Фаза 2 — частично (маршрут /code, env-admin fallback, лимиты/TTL SMS, нормализация телефона).
