# API de usuarios y pedidos

API REST pequeña hecha con **NestJS**, **TypeScript**, **MongoDB (Mongoose)** y tests con **Jest**.

Es un proyecto de aprendizaje: cada parte se añade en su propia rama y entra en `main` mediante una Pull Request revisada.

## Requisitos

- Node.js 22 o superior

## Cómo arrancarlo

```bash
npm install          # instala las dependencias
npm run start:dev    # arranca la API y la reinicia al guardar cambios
```

La API escucha en http://localhost:3000.

## Comandos útiles

| Comando | Qué hace |
|---|---|
| `npm run build` | Compila TypeScript a JavaScript en `dist/` |
| `npm test` | Ejecuta los tests unitarios (`*.spec.ts`) |
| `npm run test:e2e` | Ejecuta los tests de punta a punta (`test/`) |
| `npm run test:cov` | Tests unitarios con informe de cobertura |
| `npm run lint` | Revisa el código con oxlint |
| `npm run format` | Formatea el código con Prettier |
