# План реализации контракта API «Кинто»

Источник истины по контракту — `docs/API_CONTRACT.md`. В этом файле фиксируются актуальный статус реализации, принятые решения и остаток работ.

Правило работы: **одна сессия = одна фаза**, правки только по названной фазе. При изменении полей или эндпоинтов сначала обновляется `docs/API_CONTRACT.md`, затем код; после фазы обновляется этот файл и прогоняется `yarn build`.

## Статус фаз

| Фаза | Тема | Статус |
|---|---|---|
| 0 | Фундамент: строковые enum, проверка JWT | Выполнено |
| 1 | Сущности БД | Выполнено (миграции отстают от сущностей — см. «Остаток работ») |
| 2 | Авторизация | Частично |
| 3 | Меню | Частично |
| 4 | Баннеры, файлы, статус сайта | Частично |
| 5 | Профиль / аккаунт | Выполнено с ограничениями |
| 6 | Заказы клиента и расчёт | Частично |
| 7 | Админ-заказы | Выполнено |
| 8 | Сквозное: Swagger, тесты, ошибки, лимиты | Не начато |

## Что сделано

### Фаза 0 — фундамент
- Enum'ы `DishCategoryIdEnum`, `MeasureUnitEnum`, `DishChoiceKindEnum` в `src/Modules/MenuCRUD/dishes.entity.ts` переведены на строковые значения (чинит `@IsEnum` и хранение строк).
- `UserAuthGuard` и `AdminAuthGuard` (`src/Middlewares/Guards/`) переведены с `jwt.decode` на `jwt.verifyAsync`: проверяются подпись и срок действия, невалидный токен → `401`, клиент на админ-маршруте → `403`.
- Добавлен `OptionalUserAuthGuard` (Фаза 6): нет токена → гость, невалидный/просроченный Bearer → `401`, валидный → `userId` в `request.params`.

### Фаза 1 — сущности
- `dishes` + `dishChoiceGroups` + `dishChoiceOptions` (`src/Modules/MenuCRUD/dishes.entity.ts`): строковый `categoryId`, `labels`, `imagePath`, `prestoId`, `deletedAt`, группы и варианты с `position`, `dishName`, `prestoHierarchicalId`.
- `users` / `addresses` / `profiles` (`src/Modules/Auth/Users/`): отдельные таблицы адресов, `defaultAddressId` и `lastUsedAddressId`.
- `smsCodes` = существующая `ConfirmationData` (`sms-confirmation.entity.ts`): `codeHash`, `expires`, `attempts`, `lastSentAt`, `createdAt` и методы проверки/сгорания кода.
- `siteSettings` = `ServiceStatus`, `banners` с `createdAt` и полем изображения.
- Заказы: `OrderEntity`, `OrderedDishEntity`, `OrderCounterEntity` (`businessDate` PK + `lastNumber`), `OrderStatusHistoryEntity`; зарегистрированы в `order.module.ts`, удалён `order.payment.entity.ts`. В `OrderEntity` — `status`, `userId` nullable + `SET NULL`, `guestPhone`, `address` JSON, `paymentMethod`, суммы, промо/подарок, `idempotencyKey`, `presto*`, `etaMinutes`, `anonymizeOnFinish`, `createdAt`, `getBusinessDate()`, `anonymize()`.
- Версионирование блюд при обновлении (`menu.service.ts`): если на блюдо есть ссылки из `OrderedDishes`, старое soft-delete и создаётся новая запись из объединённых данных с сохранением `isActive`/`imagePath`; иначе обновление in-place. Проверка ссылок и мутация — в одной транзакции. `DELETE /menu/:id` — soft-delete, картинку не удаляет.

### Фаза 2 — авторизация
- `POST /auth/code` с телом `{ phoneNumber, code }` вместо `POST /auth/code/:number` (исправлен баг с `@Param` и кодированием `+` в URL).
- Нормализация телефона к `+7XXXXXXXXXX` (`src/Utils/phone.ts`, `@Transform` в `UserInputModel`) для `sendCode`, `signup`, `/code`.
- Админ: приоритет записи в БД, fallback на `ADMIN_LOGIN` + `ADMIN_PASSWORD_HASH` (bcrypt) из env; для env-админа в JWT `userId = ADMIN_LOGIN`.
- Ограничения SMS-кодов: `SMS_CODE_TTL_MIN` (по умолчанию 5), `SMS_CODE_MAX_ATTEMPTS` (5), `SMS_RESEND_COOLDOWN_SEC` (60), одноразовый код, сгорание после превышения попыток, cooldown → `429`, per-route `@Throttle` на `sendCode`/`signup`/`/code`.
- Сохранён `POST /auth/refresh`.

### Фаза 3 — меню
- `imageLink` → `imageUrl` в view/DTO/маппинге (`DishViewModel`, `AdminDishViewModel`); поле БД `imagePath` не менялось.
- `POST /menu` (multipart) возвращает `AdminDishViewModel`; добавлен `PUT /menu/:id` (файл опционален, `uploadPhotoPipeOptional`) → `AdminDishViewModel`.
- `PATCH /menu/:id/status` принимает `{ isActive: boolean }` и возвращает `AdminDishViewModel` (вместо `204`).
- `choiceGroups` читаются и пишутся в `GET /menu`, `GET /menu/all`, `POST`/`PUT /menu`, а также используются при расчёте `POST /orders/quote` и `POST /orders`.
- `menu.dto.ts` переписан в UTF-8 (исправлены битые кириллические описания Swagger).

### Фаза 4 — баннеры, файлы, статус
- `uploadPhotoPipe` / `uploadPhotoPipeOptional`: JPEG/PNG/WebP/GIF, ≤ 5 МБ, проверка содержимого (magic bytes) с соответствием MIME; `413` при превышении размера, `415` при неподдерживаемом формате/содержимом, `400` при отсутствии обязательного файла.
- `imageUrl` в `BannerViewModel`; `POST /banner` возвращает созданный `BannerViewModel`; `GET /banner` сортирует по `createdAt DESC`. Имя файла и `contentType` определяются по MIME, а не хардкодятся под png.
- `GET/PUT /status`: get-or-create единственной записи (дефолт `{ isActive: false, approxReadyTime: 0, approxDeliveryTime: 0 }`), `PUT` возвращает `SiteStatus`; минуты валидируются как `@IsInt() @Min(0)`.

### Фаза 5 — профиль / аккаунт
- `GET/PUT /account/profile` → `{ profile }`, `DELETE /account/profile` → `{ deleted: true }`; legacy `/user-info` оставлен как alias для GET/PUT.
- Профиль отдаёт/принимает `addresses[]`, `defaultAddressId`, `lastUsedAddressId` на существующих сущностях; плоские строковые поля оставлены для совместимости.
- `DELETE /account/profile` анонимизирует заказы пользователя (`OrderEntity.anonymize()`), удаляет сессии, адреса, профиль и делает soft-delete пользователя.
- `GET /order/my` сохранён по решению пользователя вместо `/account/orders`, возвращает `{ orders: OrderHistory[] }`.

### Фаза 6 — заказы клиента
- `POST /orders/quote` и `POST /orders` рядом со старыми `/order*` (старые маршруты не удалены). `POST /orders` требует `Idempotency-Key` (UUID), повтор возвращает тот же результат (`201` при создании, `200` при повторе).
- Расчёт (`OrderService.quote()`): позиции, добавки и опции проверяются по БД (`findActiveByIds`), проверяются активность блюд, принадлежность `optionIds` блюду, `minSelected`/`maxSelected`; добавка допустима только из категорий `toppings`/`extras`.
- Создание заказа: проверка `SiteStatus.isActive` (`409 SITE_DISABLED`), пересчёт quote, проверка `expectedTotal` (`409 PRICE_CHANGED` + quote), проверка промо (`409 PROMOTION_UNAVAILABLE`), `409 DELIVERY_PRICE_UNKNOWN`, сохранение в транзакции с дневным номером через `OrderCounterEntity` (`Europe/Moscow`) и первой записью `OrderStatusHistory` (`new`).
- Маппинг позиций: `dishId`/`addonId` в API = UUID `DishEntity.id`, `prestoId` наружу не отдаётся; `kind=dish|addon|gift`; `dishId` nullable только для `gift`; `addonId` в API/истории — alias `dishId` для добавки, отдельная колонка не хранится; `giftKey` в `modifiers`/имя подарка.

### Фаза 7 — админ-заказы
- Все три маршрута под `AdminAuthGuard`: `GET /admin/orders` → `AdminOrder[]`, `PATCH /admin/orders/:id/status` → `AdminOrder`, `POST /admin/orders/:id/presto` → `AdminOrder`.
- DTO и маппинг (`src/Modules/Order/entities/order.dto.ts`, `order.entity.ts`, `order.dish.entity.ts`): `OrderStatusEnum`, `UpdateOrderStatusRequestDto`, `AdminOrderViewModel`/`AdminOrderItemViewModel`/`AdminOrderStatusHistoryItem`, `mapToAdminOrderViewModel()`, `mapToAdminOrderItemViewModel()`.
- `OrderService.updateOrderStatus()`: блокировка строки, проверка переходов, `rejectionReason` обязателен для `rejected`, запись в `statusHistory`, при `anonymizeOnFinish` и переходе в `closed`/`rejected` вызывается `anonymize()`.
- `OrderService.sendOrderToPresto()`: идемпотентность по `prestoOrderId`, `502 PRESTO_UNAVAILABLE` при ошибке Presto, `prestoSentAt` проставляется только после подтверждения, статус заказа не меняется.
- `CreatePrestoOrderDto.assembleOrder()`: `paymentType`, `isPickup`, `addressJSON`, `changeAmount`, `datetime` с учётом `etaMinutes`, имя/телефон из заказа, `cost` и `hierarchicalId` позиций.

## Принятые решения

- **ID блюд**: `Dish.id` остаётся UUID, хотя контракт требует `int` (переход ломает данные и существующие заказы). ID групп и вариантов — `int`.
- **Картинки**: пока остаётся Supabase через абстракцию `ImageStorage`. Переход на локальный диск VPS + nginx, `PUBLIC_BASE_URL` и сборка полного `imageUrl` из относительного пути отложены. Переименование `imageLink`/`bannerLink` → `imageUrl` сделано только в view/DTO; колонки БД не менялись.
- **Данные заказа**: `customerName`/`customerPhone` не дублируются в `Orders`, берутся из связанного `user` (`userProfile.name`, `phoneNumber`) или `guestPhone`; `itemsTotal` вычисляется из позиций; `businessDate` для нумерации ведётся в `orderCounters`, а не колонкой заказа; `OrderedDishes` без колонок-снапшотов (`categoryId`, `imagePath`, `prestoHierarchicalId`).
- **Админ-заказы**: из-за отсутствия `customerName` в БД имя берётся из `user.userProfile.name`, для гостя — `guestPhone`, а при обезличивании (`userId === null && guestPhone === null`) — «Клиент удалён»; введённое гостем при оформлении имя не сохраняется. `AdminOrder.items[].category` = `dish.categoryId` (`'gift'` для подарка), `deliveryType` выводится эвристикой по `address`, `sentToPresto` = `prestoSentAt != null`. Переходы статусов: только вперёд `new → accepted → cooking → sent → closed` и `rejected` из любого статуса; остальные → `409 INVALID_STATUS_TRANSITION`. От повторной отправки в Presto защита — `pessimistic_write` на строку заказа на время внешнего запроса (без новой колонки в схеме).
- **Админ**: приоритет БД, fallback на env (`ADMIN_LOGIN` + `ADMIN_PASSWORD_HASH`), `POST /auth/admin/create` сохранён.
- **Профиль**: `UpdateProfileRequest` совместимый (плоские поля + опциональные адреса/id), без жёсткого приведения к `UserProfile`; `deliveryType` в истории определяется эвристикой; `items.image` возвращает сохранённый `dish.imagePath` без `PUBLIC_BASE_URL`.
- **Миграции**: TypeORM-миграции не генерировались после Фазы 1; совпадение сущностей по смыслу учитывается как выполненное, но схема БД отстаёт от кода (см. остаток).

## Остаток работ

### Фаза 2 — Auth
- В проде `sendCode`/`signup` должны отвечать `204` без кода в теле (сейчас `{ code }` для дебага).
- SMS-адаптер (заглушка + конфиг) вместо возврата кода в ответе.
- По confirmed-решению — полностью перевести админа на env и убрать `POST /auth/admin/create` и записи админов в БД.

### Фаза 3 — Меню
- `GET /menu` → `Dish[]`, `GET /menu/all` → `AdminDish[]` (сейчас `{ dishes: [...] }`); не отдавать `isActive` в публичном `Dish`.
- `POST`/`PUT /menu` по `CreateDishRequest`: цены, `priceDelta` и `dishName` брать из Presto, а не от клиента; сохранять `id` существующих групп/вариантов при `PUT` (сейчас `buildChoiceGroups` пересоздаёт их), проверять чужой/повторённый `id` → `400`.
- Добавить `POST /admin/upload` → `{ url }` и `GET /admin/presto/menu` (сейчас меню Presto доступно на `/order/menu`).
- Решить вопрос перехода `Dish.id` на `int`.

### Фаза 4 — Баннеры, файлы, статус
- `GET /banner` → `Banner[]` (сейчас `{ items: [] }`), `Banner.id` отдавать строкой.
- Переход на локальный диск VPS: относительные пути в БД, `PUBLIC_BASE_URL`, сборка `imageUrl` на домене бэкенда, nginx `client_max_body_size ≥ 6 МБ`, удаление файлов, inclusion папки uploads в бэкап. Это же затронет `items.image` истории заказов и `imageUrl` блюд/баннеров.
- Гарантия одной строки `siteSettings` на уровне БД (сейчас только get-or-create в сервисе).

### Фаза 5 — Профиль
- При переходе на `PUBLIC_BASE_URL` — отдавать полный URL в `items.image` истории заказов.
- Согласовать окончательно `/account/orders` vs оставленный по решению `/order/my`.

### Фаза 6 — Заказы и цены
- Перенести чистые функции акций, скидок, доставки, добавок и подарков из фронтенда (`pricing.ts`, `deliverySurcharges.ts`, `addons.ts`, `select-order-gift`): сейчас `discountAmount = 0`, `getDeliveryPrice()` возвращает `0`, `availablePromotions` минимальны.
- Добавить снимки в `OrderedDishEntity` (`categoryId`, `imagePath`, `prestoHierarchicalId`) и `customerName` в `Orders` (иначе имя гостя в админке теряется).
- Сгенерировать TypeORM-миграцию под изменения схемы Фаз 1/6/7: существующие миграции (последняя от 19.12.2026) не содержат `choiceGroups`, новых полей `Orders`/`OrderedDishes`, `orderCounters`, `orderStatusHistory`.
- Убрать старые `/order*` маршруты после перехода фронтенда.

### Фаза 7 — Админ-заказы (ограничения)
- Передавать модификаторы/варианты и подарки в payload Presto: в `OrderedDishEntity` нет Presto `hierarchicalId` вариантов, сейчас `modifiers: []` и `nomNumber` берётся из `dish.prestoId`.
- При необходимости — вынести блокировку отправки в Presto из DB-транзакции (отдельное поле-маркер вместо удержания `pessimistic_write` на время HTTP-запроса).

### Фаза 8 — Сквозное
- Привести Swagger/DTO в полное соответствие с контрактом.
- Unit- и e2e-тесты.
- Единый формат ошибок `{ message, code }` и коды `409` для legacy-маршрутов; `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true })` (сейчас только `transform: true`).
- Проверить лимиты: глобально `10s / 3 req`, дополнительно `@Throttle` на `sendCode`/`signup`/`/code`.

## Открытые вопросы
1. **Картинки**: оставить Supabase или перейти на локальный диск VPS (как в контракте)? Влияет на `ImageStorage`, `PUBLIC_BASE_URL`, nginx и бэкапы.
2. **ID блюд**: подтверждать ли переход `UUID → int` (ломающая миграция данных и ссылок в заказах)?
3. **Админ**: переносить логин/хеш полностью из БД в env или оставить гибрид (БД + env-fallback)?
4. **Схема и данные заказов**: переписывать `Order`-модель «с нуля» с миграцией или допускать потерю текущих dev-данных?
