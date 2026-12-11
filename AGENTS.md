# AGENTS.md

## Правила работы с контекстом
- Никогда не читай директории `node_modules/`, `dist/`, `build/`, `.git/` и файлы блокировки (`package-lock.json`, `yarn.lock`).
- Не читай файлы размером более 1000 строк целиком — используй поиск по коду (grep) или чтение конкретных диапазонов строк.
- Не трогай кириллицу, если это приводит к поломке кодировки.

## Фазы работы (флоу)
- Реализация контракта идёт по фазам из `docs/IMPLEMENTATION_PLAN.md` (0–8). Двигаемся строго по порядку.
- **Одна сессия = одна фаза.** Работай только по названной фазе; не трогай файлы других фаз.
- В начале новой сессии прочитай `docs/IMPLEMENTATION_PLAN.md` и `docs/API_CONTRACT.md`, затем работай над указанной фазой. Не переспрашивай историю — она в этих файлах.
- После завершения фазы: обнови раздел «Прогресс / решения» в `docs/IMPLEMENTATION_PLAN.md` (что сделано, какие решения приняты, что отложено) и прогони `yarn build`.
- При изменении полей/эндпоинтов сначала обновляй `docs/API_CONTRACT.md`, затем код.

## Commands (use `yarn`; `yarn.lock` + CI use yarn)
- Install: `yarn install --frozen-lockfile`
- Dev server: `yarn start:dev` (Nest watch). Build: `yarn build` (nest build; also the closest compile check). Prod: `yarn start:prod` (`node dist/main`).
- Lint/format: `yarn lint` (eslint over `src/apps/libs/test`, `--fix`), `yarn format` (prettier `src/**/*.ts test/**/*.ts`).
- Unit tests (Jest, `rootDir: src`, `*.spec.ts`): `yarn test`
- Single unit test: `yarn test -- <path-or-pattern>` (e.g. `yarn test -- app.controller.spec`)
- E2E tests (Jest, `test/jest-e2e.json`, rootDir `.`, matches `*.e2e-spec.ts`/`*.e2e.test.ts`): `yarn test:e2e`
- Single e2e test: `yarn test:e2e -- <path-or-pattern>` (e2e spec in `test/` bootstraps full `AppModule` -> needs real env/DB).
- Coverage: `yarn test:cov`

## Database / migrations (TypeORM + Postgres)
- TypeORM CLI config: `typeorm.config.ts` (dotenv; exports `TypeormConfig` for app + default `DataSource` for CLI). Migrations: `src/migrations/*.ts`; entities: `src/**/*.entity.ts`.
- Run/revert: `yarn migration:run` / `yarn migration:revert`.
- Generate: `yarn migration:generate` hardcodes output `src/migrations/dataTypesFix` in `package.json` — change the name arg when generating a new migration.
- DB config: `src/Settings/config.ts` (dotenv). Supports discrete `PSQL_*` vars and `PSQL_CONNECTION_STRING` (CI workflow `.github/workflows/run-migrations.yml` passes it as `PSQL_CONNECTION_STRING`).

## Architecture (NestJS modular monolith)
- docs/API_CONTRACT.md — источник истины по контракту API с фронтендом. При изменении полей/эндпоинтов сначала обновляй контракт, затем код.
- docs/IMPLEMENTATION_PLAN.md — расхождения с контрактом и план по фазам (0–8); ведём здесь «Прогресс / решения».
- Entry: `src/main.ts` (global `ValidationPipe({ transform: true })`, Swagger at `/docs` + `/docs-json`, listens on `config.PORT`). Root module: `src/app.module.ts` (Throttler 10s/3 req, TypeORM `autoLoadEntities: true`).
- Feature modules under `src/Modules/`: `Auth` (users/admins/sessions/profile), `MenuCRUD` (dishes), `BannerCRUD`, `Order` (uses Presto + Menu), `ServiceStatus`, plus `Adapters/` (`JWT`, `Crypto` bcrypt, `ImageStorage` Supabase, `SabyPresto`).
- Typical module shape: `*.module.ts`, `*.controller.ts`, `*.service.ts`, `*.repository.ts` / `*.queryRepo.ts`, `*.entity.ts`/DTOs. Follow existing module patterns.
- `SabyPresto` (`src/Modules/Adapters/SabyPresto/presto.adapter.ts`) caches/refreshes Saby OAuth token and wraps external Presto HTTP calls; menu/order integration flows through it.

## Repo-specific conventions / gotchas
- Auth guards: `UserAuthGuard` / `AdminAuthGuard` verify JWT via `verifyAsync` (signature + expiry) and set `request.params.userId` (admin also requires `isAdmin`). Controllers read `userId` via `@Param('userId')` (not `req.user`).
- Image uploads: `uploadPhotoPipe` (`png|jpeg`, max 10MB) with `FileInterceptor` (`src/Middlewares/Pipes/uploadPhoto.pipe.ts`).
- ESLint (`eslint.config.mjs`) extends recommended+type-checked but downgrades all errors to warnings; Prettier: `singleQuote` + `trailingComma: all`.
- No dedicated `typecheck` script; `tsconfig.build.json` excludes `**/*spec.ts`. `README.md` is stock Nest template — trust code/config over it.
