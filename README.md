# API de usuarios y pedidos

API REST pequeña hecha con **NestJS**, **TypeScript**, **MongoDB (Mongoose)** y tests con **Jest**.

Es un proyecto de aprendizaje: cada parte se añade en su propia rama y entra en `main` mediante una Pull Request revisada.

## Requisitos

- Node.js 24.9 o superior (lo necesitan los tests: Jest carga los paquetes ESM de NestJS 12)
- Una base de datos MongoDB, por ejemplo un clúster gratuito de MongoDB Atlas

## Cómo arrancarlo

Copia `.env.example` como `.env` y pon en `MONGODB_URI` tu cadena de conexión. Después:

```bash
npm install          # instala las dependencias
npm run start:dev    # arranca la API y la reinicia al guardar cambios
```

La API escucha en http://localhost:3000.

## Rutas

| Método y ruta | Qué hace | Respuestas |
|---|---|---|
| `POST /users` | Crea un usuario (`name`, `email`) | 201, 400, 409 |
| `GET /users` | Lista los usuarios | 200 |
| `GET /users/:id` | Devuelve un usuario | 200, 400, 404 |
| `PATCH /users/:id` | Cambia los campos enviados | 200, 400, 404, 409 |
| `DELETE /users/:id` | Borra un usuario, si no tiene pedidos | 204, 400, 404, 409 |
| `POST /orders` | Crea un pedido (`userId`, `items`) | 201, 400, 404 |
| `GET /orders` | Lista los pedidos; se pueden filtrar con `?userId=` y `?status=` | 200, 400 |
| `GET /orders/:id` | Devuelve un pedido | 200, 400, 404 |
| `PATCH /orders/:id` | Cambia el estado (`status`) | 200, 400, 404, 409 |
| `DELETE /orders/:id` | Borra un pedido | 204, 400, 404 |

Los precios van en céntimos: `1999` son 19,99 €. El total lo calcula la API.

Un pedido solo puede cambiar de estado así; cualquier otro cambio responde 409:

| Desde | Puede pasar a |
|---|---|
| `pending` | `paid`, `cancelled` |
| `paid` | `shipped`, `cancelled` |
| `shipped` | ninguno |
| `cancelled` | ninguno |

## Tests

Los tests e2e usan un MongoDB temporal en memoria, nunca el de tu `.env`. La primera vez pueden tardar porque se descarga MongoDB.

## Comandos útiles

| Comando | Qué hace |
|---|---|
| `npm run build` | Compila TypeScript a JavaScript en `dist/` |
| `npm test` | Ejecuta los tests unitarios (`*.spec.ts`) |
| `npm run test:e2e` | Ejecuta los tests de punta a punta (`test/`) |
| `npm run test:cov` | Tests unitarios con informe de cobertura |
| `npm run lint` | Revisa el código con oxlint |
| `npm run format` | Formatea el código con Prettier |

## Cómo lo he trabajado

- **Con Claude Code.** Generé el código con Claude Code, como pedía el ejercicio. Cada parte se hizo en su propia rama y entró en `main` mediante una PR.
- **Revisión.** Leí cada PR en GitHub antes de fusionarla y probé la API en local contra mi clúster de MongoDB Atlas: crear usuarios y pedidos, cambiar estados y comprobar los errores 400, 404 y 409.
- **Qué aprendí.** El flujo de ramas y PR; cómo se organiza NestJS en módulos, DTO y servicios; cuándo usar 400 o 409; por qué el dinero se guarda en céntimos; cómo evitar cambios simultáneos sobre un pedido; y por qué los tests usan un MongoDB en memoria.
