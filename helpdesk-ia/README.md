# HelpDesk IA

Sistema web de gestión de tickets de atención al cliente, con sugerencias de inteligencia artificial para clasificar, priorizar, resumir y redactar respuestas. Proyecto de evaluación final (Node.js + Express, arquitectura MVC, API REST, ORM, autenticación, autorización, seguridad e IA).

## Requisitos

- Node.js 18 o superior (probado con 22)
- npm

## Puesta en marcha

```bash
npm install
cp .env.example .env        # en Windows: copy .env.example .env
```

Edita `.env` y define al menos `JWT_SECRET` (mínimo 32 caracteres). Para generar uno:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Crea las cuentas iniciales de agente y administrador (define antes `SEED_*` en `.env`):

```bash
npm run seed
npm start                   # http://localhost:3000
```

- Cliente web: http://localhost:3000
- Documentación interactiva de la API (Swagger UI): http://localhost:3000/api/docs

Por defecto usa SQLite (`data/dev.sqlite`). Para PostgreSQL basta definir `DATABASE_URL`.

### Activar la IA

Define `ANTHROPIC_API_KEY` en `.env` (clave desde console.anthropic.com). Sin clave, el botón "Sugerencia IA" responde 502 y el resto de la aplicación funciona con normalidad. El modelo se puede cambiar con `ANTHROPIC_MODEL`.

## Estructura (MVC + servicios)

```
src/
├── app.js               # ensamblado de Express (seguridad, rutas, errores)
├── server.js            # arranque
├── seed.js              # cuentas iniciales desde variables de entorno
├── constants.js         # roles, estados, prioridades, categorías
├── config/              # env.js (variables), database.js (Sequelize)
├── models/              # MODELO: User, Ticket, Comment + relaciones
├── controllers/         # CONTROLADOR: auth, tickets, users
├── routes/              # definición de endpoints y middlewares por ruta
├── middlewares/         # authenticate/authorize, validate, errorHandler
├── validators/          # reglas de express-validator
├── services/aiService.js# integración y validación de la IA
└── docs/openapi.js      # especificación OpenAPI
public/                  # VISTA: cliente web mínimo (HTML + JS sin innerHTML)
tests/                   # Jest + Supertest (BD SQLite en memoria, IA simulada)
```

## Endpoints

| Método | Ruta | Acceso |
|---|---|---|
| POST | `/api/auth/register` | Público (siempre crea rol `cliente`) |
| POST | `/api/auth/login` | Público (limitado por IP) |
| GET | `/api/auth/me` | Autenticado |
| GET | `/api/tickets` | Autenticado (cliente: propios; agente/admin: todos) |
| POST | `/api/tickets` | Cliente, admin |
| GET | `/api/tickets/:id` | Dueño, agente, admin |
| PATCH | `/api/tickets/:id` | Agente, admin |
| POST | `/api/tickets/:id/comments` | Dueño, agente, admin |
| POST | `/api/tickets/:id/ai-suggestion` | Agente, admin (limitado por usuario) |
| GET | `/api/users` | Admin |
| PATCH | `/api/users/:id/role` | Admin |

## Seguridad implementada

| Riesgo | Medida |
|---|---|
| Inyección SQL | Consultas parametrizadas del ORM (Sequelize); sin SQL concatenado |
| XSS | `escape()` de entradas, escape de la salida de la IA, `helmet` + CSP, cliente web con `textContent` |
| Acceso no autorizado | JWT (HS256 fijado, expira en 1 h), RBAC y control de propiedad del recurso |
| Exposición de datos | Hash bcrypt, `passwordHash` nunca serializado, errores sin trazas, secretos en `.env` |
| Asignación masiva | Solo se usan los campos validados (`matchedData`) |
| Fuerza bruta / abuso | `express-rate-limit` en login y en IA; tamaño de JSON limitado a 10 KB |
| CORS | Lista blanca de orígenes (`CORS_ORIGINS`) |
| Enumeración de usuarios | Mensaje de login genérico y comparación de hash constante |

## Pruebas

```bash
npm test         # ejecuta Jest con reporte de cobertura (evidencia para el informe)
npm run lint     # ESLint
npm run audit    # npm audit de dependencias de producción
```

Las pruebas están identificadas como P1 a P17 en los nombres de cada caso y se corresponden con la tabla de la sección 8 del informe. La IA se simula con un cliente falso, por lo que no consumen crédito.

**Evidencias sugeridas para el informe:** captura de `npm test` (lista de pruebas + tabla de cobertura), captura de `npm run audit`, y capturas de Swagger UI o Postman con los casos 401, 403, 400 y 429.

## Control de versiones

```bash
git init
git add .
git commit -m "feat: proyecto inicial HelpDesk IA"
```

`.env` y la carpeta `data/` están en `.gitignore`. Antes de cada push revisa con `git status` que no se suba ningún secreto.
