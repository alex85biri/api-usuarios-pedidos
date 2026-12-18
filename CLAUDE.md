# CLAUDE.md

API REST de usuarios y pedidos con NestJS 12, TypeScript (strict), MongoDB (Mongoose 9) y Jest.

## Comandos

- `npm run start:dev`: arranca en modo desarrollo. Necesita un `.env` con `MONGODB_URI` (ver `.env.example`).
- `npm run build`: compila a `dist/`.
- `npm run lint`: oxlint con comprobación de tipos.
- `npm run format`: Prettier.
- `npm test`: tests unitarios (`src/**/*.spec.ts`).
- `npm run test:e2e`: tests de punta a punta (`test/*.e2e-spec.ts`).

Antes de abrir una PR tienen que pasar build, lint, test y test:e2e. El CI los ejecuta en cada PR a `main`.

## Estructura

- `src/app.module.ts`: configuración, conexión a MongoDB y `ValidationPipe` global (`whitelist`, `forbidNonWhitelisted`, `transform`).
- `src/users/`: CRUD de usuarios. Registra también el modelo `Order` para no dejar borrar un usuario con pedidos. No importa `OrdersModule`, para evitar una dependencia circular.
- `src/orders/`: CRUD de pedidos. Importa `UsersModule` para comprobar que el usuario existe. Las transiciones de estado permitidas están en `order-transitions.ts`.
- `src/common/`: utilidades compartidas, como el decorador `Trim`.
- `test/`: tests e2e. `create-test-app.ts` arranca la app completa.

## Convenciones

- Ramas `feat/...` para funcionalidades (`chore/...` y `docs/...` para mantenimiento y documentación). Todo entra en `main` por PR, sin push directo.
- Cada cambio de comportamiento lleva sus tests, unitarios y e2e.
- El dinero se guarda en céntimos y como entero (`unitPriceCents`, `totalCents`). El total lo calcula la API.
- Errores: 400 si la petición es inválida (lo detecta el DTO), 404 si no existe el recurso y 409 si choca con el estado actual de los datos (lo detecta el servicio).
- Los cambios de estado de un pedido se guardan con `findOneAndUpdate({ _id, status })`, para que dos peticiones simultáneas no se pisen.
- Comentarios solo para explicar por qué se ha decidido algo, no qué hace TypeScript o NestJS.
- Nunca subir `.env` ni credenciales.

## Tests

- Requieren Node 24.9 o superior. Los paquetes de NestJS 12 son solo ESM, y Jest los carga desde este proyecto CJS con `--experimental-vm-modules`, que ya va en los scripts. El `ExperimentalWarning` es normal.
- Los unitarios usan modelos simulados, sin base de datos.
- Los e2e usan `mongodb-memory-server`: un MongoDB temporal en memoria. Con `NODE_ENV=test`, la app ignora el `.env`, así que nunca tocan Atlas. La primera vez se descarga el binario de MongoDB y tarda más.
