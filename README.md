# Sanabase

Aplicación de gestión de pacientes separada en tres piezas:

- `frontend/`: interfaz Next.js (React 19, TypeScript, Tailwind).
- `server/`: API REST en Node.js, Express y MongoDB.
- `mongo/`: imagen de MongoDB con datos de prueba.

## Arquitectura

El navegador habla siempre con el frontend en el mismo origen. Next.js reescribe
`/api/*` hacia el servidor interno (`http://server:4000/api/*`), de modo que la
cookie de sesión `httpOnly` sigue funcionando sin CORS.

```text
Navegador
   |
   v
Next.js :3000  --- /api/* --->  Express :4000  --->  MongoDB :27017
```

## Estructura

```text
.
├── frontend/
│   ├── Dockerfile
│   └── .dockerignore
├── server/
│   ├── Dockerfile
│   └── .dockerignore
├── mongo/
│   ├── Dockerfile
│   └── init/seed.js
├── docker-compose.yml
├── Makefile
├── .env.example
└── README.md
```

Cada servicio tiene su Dockerfile dentro de su propio directorio. Compose usa
cada carpeta como contexto de build, por lo que las imágenes no reciben el
resto del repositorio.

## Levantar todo con Docker

```bash
cp .env.example .env
make up
```

`make up` ejecuta `docker compose down -v` antes de arrancar, eliminando los
volúmenes anónimos de MongoDB y recargando el seed. También están disponibles
`make up-d` (segundo plano), `make down`, `make logs` y `make restart`.

> Si ejecutas `docker compose up --build` directamente, Docker reutilizará los
> volúmenes anónimos existentes y los datos no se reiniciarán. Para limpiar
> manualmente: `docker compose down -v && docker compose up --build`.

Servicios:

- Frontend: http://localhost:3000
- API: http://localhost:4000
- MongoDB: `mongodb://localhost:27017`

### Usuarios de prueba

El contenedor de MongoDB carga datos de prueba cada vez que `make up` recrea el
contenedor. La imagen oficial declara `VOLUME /data/db`, por lo que Docker crea
volúmenes anónimos; `make up` los elimina con `docker compose down -v` antes de
arrancar y el seed se ejecuta de nuevo:

| Usuario | Contraseña      | Rol   |
| ------- | --------------- | ----- |
| `admin` | `Admin123!@#$`  | admin |
| `user`  | `User1234!@#$`  | user  |

También se cargan tres pacientes de ejemplo.

> Como el seed ya crea un administrador, la pantalla de onboarding no aparece
> mientras existan usuarios. El flujo de onboarding sigue implementado para una
> base de datos vacía.

> Docker no elimina los volúmenes anónimos con un `docker compose down` normal;
> hay que usar `-v`. Por eso el flujo recomendado es `make up` / `make down`,
> que ya incluyen esa limpieza.

## Desarrollo local sin Docker

1. Levanta solo MongoDB:

```bash
docker compose up -d mongo
```

2. Instala y arranca el backend:

```bash
cd server
cp .env.example .env
npm install
npm run dev
```

3. Instala y arranca el frontend:

```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

El frontend usará `API_INTERNAL_URL=http://localhost:4000` y reescribirá
`/api/*` hacia esa URL.

## Variables de entorno

### Raíz (`docker-compose.yml`)

| Variable              | Descripción                                      |
| --------------------- | ------------------------------------------------ |
| `MONGO_ROOT_USER`     | Usuario root de MongoDB.                         |
| `MONGO_ROOT_PASSWORD` | Contraseña root de MongoDB.                      |
| `MONGO_DATABASE`      | Base de datos usada por la aplicación.           |
| `JWT_SECRET`          | Secreto de firma JWT. Mínimo 32 caracteres.      |
| `COOKIE_SECURE`       | `true` cuando se sirve por HTTPS.                |

### Backend (`server/.env`)

| Variable        | Descripción                                      |
| --------------- | ------------------------------------------------ |
| `PORT`          | Puerto de la API. Por defecto `4000`.            |
| `MONGO_URI`     | Cadena de conexión de MongoDB.                   |
| `JWT_SECRET`    | Secreto de firma JWT. Mínimo 32 caracteres.      |
| `COOKIE_SECURE` | `true` cuando se sirve por HTTPS.                |

### Frontend (`frontend/.env.local`)

| Variable           | Descripción                                              |
| ------------------ | -------------------------------------------------------- |
| `API_INTERNAL_URL` | URL interna del backend. En Docker: `http://server:4000`. |

## Endpoints principales

| Método | Ruta                     | Descripción                              |
| ------ | ------------------------ | ---------------------------------------- |
| GET    | `/api/health`            | Estado de la API y de MongoDB.           |
| GET    | `/api/auth/status`       | Indica si ya existe el administrador.    |
| POST   | `/api/auth/onboarding`   | Crea el administrador inicial.           |
| POST   | `/api/auth/login`        | Inicia sesión y crea la cookie.          |
| POST   | `/api/auth/logout`       | Cierra sesión.                           |
| GET    | `/api/auth/session`      | Devuelve la sesión actual.               |
| GET    | `/api/patients`          | Lista pacientes.                         |
| POST   | `/api/patients`          | Crea un paciente.                        |
| GET    | `/api/patients/:id`      | Obtiene un paciente.                     |
| PUT    | `/api/patients/:id`      | Actualiza un paciente.                   |
| DELETE | `/api/patients/:id`      | Elimina un paciente (solo admin).        |
| GET    | `/api/users`             | Lista usuarios (solo admin).             |
| POST   | `/api/users`             | Crea un usuario (solo admin).            |
| PUT    | `/api/users/:id`         | Actualiza un usuario (solo admin).       |
| DELETE | `/api/users/:id`         | Elimina un usuario (solo admin).         |

## Notas

- Las contraseñas se guardan con `scrypt` y salt aleatorio.
- La sesión es un JWT en cookie `httpOnly` con duración de 8 horas.
- El login tiene bloqueo temporal tras 5 intentos fallidos.
- En producción con HTTPS configura `COOKIE_SECURE=true`.
