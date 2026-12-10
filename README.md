# Sanabase

Aplicación de gestión de pacientes y usuarios hospitalarios separada en cuatro contenedores independientes:

- `frontend/`: interfaz web en Next.js (React 19, TypeScript, Tailwind).
- `server/`: API **REST** en Node.js, Express y Mongoose (`:4000`).
- `graphql/`: API **GraphQL** en Node.js, Apollo Server, Express y Mongoose (`:4001`), con el mismo CRUD de pacientes, usuarios y autenticación.
- `mongo/`: imagen de MongoDB 7 con datos persistentes y carga inicial de datos de prueba (`:27017`).

## Arquitectura

Tanto la API REST (`server`) como la API GraphQL (`graphql`) comparten la misma base de datos MongoDB (`sanabase`), las mismas colecciones (`patients`, `users`, `login_rate_limits`), el mismo esquema de contraseñas (`scrypt`) y el mismo formato de sesión JWT (`medigest_session` por cookie o `Authorization: Bearer <token>` en GraphQL). Cualquier operación CRUD realizada por REST se refleja de inmediato en GraphQL y viceversa.

El navegador habla siempre con el frontend en el mismo origen. Next.js reescribe `/api/*` hacia el servidor REST interno (`http://server:4000/api/*`), de modo que la cookie de sesión `httpOnly` funciona sin problemas de CORS.

```text
Navegador
   |
   v
Next.js :3000  --- /api/* --->  REST (Express) :4000  ----+
                                                          |--->  MongoDB :27017
Postman / Cliente GraphQL --->  GraphQL (Apollo) :4001 ---+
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
├── graphql/
│   ├── Dockerfile
│   └── .dockerignore
├── mongo/
│   ├── Dockerfile
│   └── init/seed.js
├── postman/
│   └── sanabase.postman_collection.json
├── docker-compose.yml
├── kubernetes.yaml
├── Makefile
├── .env.example
└── README.md
```

Cada servicio tiene su propio `Dockerfile` dentro de su directorio y es completamente independiente como contexto de build.

## Levantar todo con Docker Compose

```bash
cp .env.example .env
make up
```

`make up` ejecuta `docker compose down -v` antes de arrancar, eliminando los volúmenes anónimos de MongoDB y recargando el seed. También están disponibles `make up-d` (segundo plano), `make down`, `make logs` y `make restart`.

> Si ejecutas `docker compose up --build` directamente, Docker reutilizará los
> volúmenes existentes y los datos persistirán entre reinicios. Para limpiar
> manualmente: `docker compose down -v && docker compose up --build`.

Servicios disponibles:

- Frontend: http://localhost:3000
- API REST: http://localhost:4000
- API GraphQL: http://localhost:4001/graphql (healthcheck en http://localhost:4001/health)
- MongoDB: `mongodb://localhost:27017`

## Despliegue en Kubernetes (Docker Desktop / CLI)

El archivo `kubernetes.yaml` reproduce toda la aplicación en Kubernetes usando **las imágenes ya generadas** (`sanabase-*:latest`). Define 4 Deployments (MongoDB con 1 réplica y las demás con 2, 7 pods en total) y los Services necesarios para que se comuniquen:

| Workload | Imagen | Réplicas | Service | Acceso desde el host |
| -------- | ------ | -------- | ------- | -------------------- |
| `mongo` | `sanabase-mongo:latest` | 1 | ClusterIP `:27017` | Solo interno (`mongo:27017`) |
| `server` (REST) | `sanabase-server:latest` | 2 | NodePort `30400` | `http://localhost:30400` |
| `graphql` | `sanabase-graphql:latest` | 2 | NodePort `30401` | `http://localhost:30401/graphql` |
| `frontend` | `sanabase-frontend:latest` | 2 | NodePort `30080` | `http://localhost:30080` |

Cada contenedor lleva sondas de readiness/liveness (`/api/health`, `/health` y `/`) y límites de CPU/memoria. El bundle del frontend tiene grabado el rewrite `/api/* -> http://server:4000`, por eso el Service de la API REST se llama exactamente `server` (el mismo nombre que en Docker Compose).

### 1. Preparar el cluster

- **Docker Desktop**: `Settings > Kubernetes > Enable Kubernetes` y esperar a que el contexto esté listo.
- **CLI**: `kind create cluster --name sanabase` o `minikube start`.

```bash
kubectl config current-context
kubectl cluster-info
```

### 2. Disponer las imágenes

Con Docker Desktop, `kubectl` usa el mismo daemon de Docker, por lo que las imágenes locales se aprovechan directamente (`imagePullPolicy: IfNotPresent`):

```bash
docker images | grep sanabase
# sanabase-mongo:latest   sanabase-server:latest
# sanabase-graphql:latest sanabase-frontend:latest
```

Si aún no están construidas, genera todas desde la raíz del proyecto:

```bash
docker build -t sanabase-mongo ./mongo
docker build -t sanabase-server ./server
docker build -t sanabase-graphql ./graphql
docker build -t sanabase-frontend ./frontend
```

En **kind** o **minikube** el cluster tiene un daemon propio: carga las imágenes en los nodos (si no, verás `ImagePullBackOff`):

```bash
# kind
kind load docker-image sanabase-mongo:latest --name sanabase
kind load docker-image sanabase-server:latest --name sanabase
kind load docker-image sanabase-graphql:latest --name sanabase
kind load docker-image sanabase-frontend:latest --name sanabase

# minikube (en lugar de los comandos anteriores)
minikube image load sanabase-mongo:latest
minikube image load sanabase-server:latest
minikube image load sanabase-graphql:latest
minikube image load sanabase-frontend:latest
```

### 3. Aplicar el manifiesto y verificar

```bash
kubectl apply -f kubernetes.yaml
kubectl rollout status deployment/mongo deployment/server deployment/graphql deployment/frontend
kubectl get deployments,pods,services -o wide
```

Resultado esperado: **7 pods en estado Running/Ready** (1 de MongoDB y 2 de cada API y del frontend) y 4 Services. Para diagnosticar cualquier problema:

```bash
kubectl describe pod <nombre-del-pod>
kubectl logs <nombre-del-pod>
```

### 4. Usar los puertos originales (opcional)

Si prefieres las URLs de Compose (`3000`, `4000`, `4001`), abre túneles en otra terminal:

```bash
kubectl port-forward svc/frontend 3000:3000
kubectl port-forward svc/server   4000:4000
kubectl port-forward svc/graphql  4001:4001
```

### 5. Pruebas de las APIs sobre Kubernetes

Con los NodePorts del manifiesto (sin necesidad de port-forward):

```bash
# Healthchecks
curl -s http://localhost:30400/api/health
curl -s http://localhost:30401/health

# Login REST (guarda la cookie en /tmp/sanabase-cookies.txt)
curl -s -c /tmp/sanabase-cookies.txt -H 'Content-Type: application/json' \
  -d '{"username":"admin","password":"Admin123!@#$"}' \
  http://localhost:30400/api/auth/login

# Listar y crear pacientes por REST
curl -s -b /tmp/sanabase-cookies.txt http://localhost:30400/api/patients
curl -s -b /tmp/sanabase-cookies.txt -H 'Content-Type: application/json' \
  -d '{"fullName":"Luis Mendoza","age":41,"gender":"Male","birthDate":"1985-06-20","phone":"555-0404","address":"Av. Chapultepec 210, CDMX","email":"luis@example.com","bloodType":"O+","consultationReason":"Chequeo anual"}' \
  http://localhost:30400/api/patients

# Login GraphQL y consulta con el token devuelto
TOKEN=$(curl -s -H 'Content-Type: application/json' \
  -d '{"query":"mutation { login(input: {username: \"admin\", password: \"Admin123!@#$\"}) { token user { username role } } }"}' \
  http://localhost:30401/graphql \
  | python3 -c 'import json,sys; print(json.load(sys.stdin)["data"]["login"]["token"])')

curl -s -H 'Content-Type: application/json' -H "Authorization: Bearer $TOKEN" \
  -d '{"query":"{ patients { id fullName age bloodType } }"}' \
  http://localhost:30401/graphql
```

También puedes repetir los flujos de Postman descritos más abajo: cambia los puertos `4000`/`4001` por `30400`/`30401`, o usa los port-forward de la sección anterior y deja los puertos originales. Si necesitas probar un pod concreto del backend, fíjalo con `kubectl port-forward deployment/server 4000:4000`.

### 6. Limpieza

```bash
kubectl delete -f kubernetes.yaml
# kind delete cluster --name sanabase   # solo si usaste kind
```

## Construcción y ejecución manual con Docker (sin Compose)

Cada contenedor puede construirse y conectarse en una red Docker compartida con persistencia de datos en MongoDB:

```bash
# 1. Crear red y volumen persistente para MongoDB
docker network create sanabase-net
docker volume create sanabase-mongo-data

# 2. Construir las imágenes desde cada Dockerfile
docker build -t sanabase-mongo ./mongo
docker build -t sanabase-rest ./server
docker build -t sanabase-graphql ./graphql
docker build -t sanabase-frontend ./frontend

# 3. Levantar MongoDB con almacenamiento persistente
docker run -d --name mongo --network sanabase-net \
  -p 27017:27017 \
  -v sanabase-mongo-data:/data/db \
  -e MONGO_INITDB_ROOT_USERNAME=root \
  -e MONGO_INITDB_ROOT_PASSWORD=rootpass \
  -e MONGO_INITDB_DATABASE=sanabase \
  sanabase-mongo

# 4. Levantar contenedor CRUD REST
docker run -d --name server --network sanabase-net \
  -p 4000:4000 \
  -e PORT=4000 \
  -e NODE_ENV=production \
  -e MONGO_URI="mongodb://root:rootpass@mongo:27017/sanabase?authSource=admin" \
  -e JWT_SECRET="replace-this-with-a-random-secret-of-at-least-32-characters" \
  -e COOKIE_SECURE=false \
  sanabase-rest

# 5. Levantar contenedor CRUD GraphQL
docker run -d --name graphql --network sanabase-net \
  -p 4001:4001 \
  -e PORT=4001 \
  -e NODE_ENV=production \
  -e MONGO_URI="mongodb://root:rootpass@mongo:27017/sanabase?authSource=admin" \
  -e JWT_SECRET="replace-this-with-a-random-secret-of-at-least-32-characters" \
  -e COOKIE_SECURE=false \
  sanabase-graphql
```

### Usuarios de prueba

El contenedor de MongoDB carga datos de prueba la primera vez que arranca sobre un volumen vacío:

| Usuario | Contraseña      | Rol   |
| ------- | --------------- | ----- |
| `admin` | `Admin123!@#$`  | admin |
| `user`  | `User1234!@#$`  | user  |

También se cargan tres pacientes de ejemplo (`María González`, `Carlos Ramírez` y `Ana Torres`).

> Como el seed ya crea un administrador, el flujo de onboarding no se activa
> mientras existan usuarios, aunque permanece disponible para bases de datos vacías.

## Desarrollo local sin Docker

1. Levanta solo MongoDB:

```bash
docker compose up -d mongo
```

2. Instala y arranca la API REST:

```bash
cd server
cp .env.example .env
npm install
npm run dev
```

3. Instala y arranca la API GraphQL:

```bash
cd graphql
cp .env.example .env
npm install
npm run dev
```

4. Instala y arranca el frontend:

```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

## Variables de entorno

### Raíz (`docker-compose.yml`)

| Variable              | Descripción                                      |
| --------------------- | ------------------------------------------------ |
| `MONGO_ROOT_USER`     | Usuario root de MongoDB.                         |
| `MONGO_ROOT_PASSWORD` | Contraseña root de MongoDB.                      |
| `MONGO_DATABASE`      | Base de datos usada por la aplicación.           |
| `JWT_SECRET`          | Secreto de firma JWT. Mínimo 32 caracteres.      |
| `COOKIE_SECURE`       | `true` cuando se sirve por HTTPS.                |

### Backend REST (`server/.env`) y GraphQL (`graphql/.env`)

| Variable        | Descripción                                                         |
| --------------- | ------------------------------------------------------------------- |
| `PORT`          | Puerto del servicio (`4000` en REST, `4001` en GraphQL).            |
| `MONGO_URI`     | Cadena de conexión de MongoDB.                                      |
| `JWT_SECRET`    | Secreto de firma JWT. Mínimo 32 caracteres.                         |
| `COOKIE_SECURE` | `true` cuando se sirve por HTTPS.                                   |

### Frontend (`frontend/.env.local`)

| Variable           | Descripción                                              |
| ------------------ | -------------------------------------------------------- |
| `API_INTERNAL_URL` | URL interna del backend. En Docker: `http://server:4000`. |

## Endpoints REST (`http://localhost:4000`)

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

## Operaciones GraphQL (`http://localhost:4001/graphql`)

La introspección está habilitada para que Postman descubra automáticamente todo el esquema.

### Queries

| Operación           | Permiso       | Descripción                                  |
| ------------------- | ------------- | -------------------------------------------- |
| `health`            | Público       | Estado de la API GraphQL y de MongoDB.       |
| `authStatus`        | Público       | Indica si ya existen usuarios registrados.   |
| `session`           | Autenticado   | Devuelve la sesión actual.                   |
| `patients`          | Autenticado   | Lista todos los pacientes.                   |
| `patient(id)`       | Autenticado   | Obtiene un paciente por ID.                  |
| `users`             | Solo admin    | Lista todos los usuarios.                    |
| `user(id)`          | Solo admin    | Obtiene un usuario por ID.                   |

### Mutations

| Operación                    | Permiso       | Descripción                                                |
| ---------------------------- | ------------- | ---------------------------------------------------------- |
| `onboarding(input)`          | Público       | Crea el administrador inicial (solo si no hay usuarios).   |
| `login(input)`               | Público       | Inicia sesión, guarda cookie y devuelve `{ user, token }`. |
| `logout`                     | Público       | Cierra la sesión y elimina la cookie.                      |
| `createPatient(input)`       | Autenticado   | Crea un paciente.                                          |
| `updatePatient(id, input)`   | Autenticado   | Actualiza un paciente.                                     |
| `deletePatient(id)`          | Solo admin    | Elimina un paciente.                                       |
| `createUser(input)`          | Solo admin    | Crea un usuario.                                           |
| `updateUser(id, input)`      | Solo admin    | Actualiza un usuario.                                      |
| `deleteUser(id)`             | Solo admin    | Elimina un usuario.                                        |

## Pruebas con Postman

Puedes importar directamente la colección incluida en `postman/sanabase.postman_collection.json`, que contiene peticiones listas para probar todo el CRUD tanto en **REST** (`:4000`) como en **GraphQL** (`:4001/graphql`).

### Flujo rápido en GraphQL desde Postman

1. Crea una petición **POST** a `http://localhost:4001/graphql` (o usa una petición tipo **GraphQL** en Postman) con `Content-Type: application/json`.
2. **Iniciar sesión** (guarda automáticamente la cookie `medigest_session` en Postman y además devuelve `token` para usarlo como `Authorization: Bearer <token>` si lo prefieres):

```graphql
mutation Login($input: LoginInput!) {
  login(input: $input) {
    token
    user {
      userId
      username
      displayName
      role
    }
  }
}
```

Variables:

```json
{
  "input": {
    "username": "admin",
    "password": "Admin123!@#$"
  }
}
```

3. **Listar pacientes (`Read`)**:

```graphql
query GetPatients {
  patients {
    id
    fullName
    age
    gender
    bloodType
    email
    phone
    consultationReason
    registrationDate
  }
}
```

4. **Crear paciente (`Create`)**:

```graphql
mutation CreatePatient($input: CreatePatientInput!) {
  createPatient(input: $input) {
    id
    fullName
    age
    gender
    bloodType
    email
    registrationDate
  }
}
```

Variables:

```json
{
  "input": {
    "fullName": "Luis Mendoza",
    "age": 41,
    "gender": "Male",
    "birthDate": "1985-06-20",
    "phone": "555-0404",
    "address": "Av. Chapultepec 210, CDMX",
    "email": "luis.mendoza@example.com",
    "bloodType": "O+",
    "allergies": "Ninguna",
    "medicalHistory": "Sin antecedentes",
    "consultationReason": "Chequeo anual",
    "notes": "Creado desde GraphQL"
  }
}
```

5. **Actualizar paciente (`Update`)**:

```graphql
mutation UpdatePatient($id: ID!, $input: UpdatePatientInput!) {
  updatePatient(id: $id, input: $input) {
    id
    fullName
    age
    notes
    lastUpdated
  }
}
```

Variables:

```json
{
  "id": "PEGA_AQUI_EL_ID",
  "input": {
    "age": 42,
    "notes": "Actualizado desde GraphQL"
  }
}
```

6. **Eliminar paciente (`Delete`, solo admin)**:

```graphql
mutation DeletePatient($id: ID!) {
  deletePatient(id: $id) {
    success
  }
}
```

Variables:

```json
{
  "id": "PEGA_AQUI_EL_ID"
}
```

## Notas

- Las contraseñas se guardan con `scrypt` y salt aleatorio.
- La sesión es un JWT HS256 con duración de 8 horas (cookie `httpOnly` `medigest_session` y soporte opcional de header `Authorization: Bearer <token>` en GraphQL).
- El login tiene bloqueo temporal tras 5 intentos fallidos tanto en REST como en GraphQL.
- En producción con HTTPS configura `COOKIE_SECURE=true`.

## Conclusiones del equipo

- Separar frontend, REST, GraphQL y MongoDB en cuatro contenedores permitió desarrollar y probar cada pieza de forma independiente. REST y GraphQL no son dos sistemas distintos, sino dos fachadas sobre el mismo modelo de datos: una creación hecha desde una API se observa de inmediato en la otra porque ambas comparten colecciones, esquema de contraseñas (`scrypt`) y formato de JWT.
- El rewrite de Next.js (`/api/*` -> `http://server:4000`) evita problemas de CORS y mantiene la cookie `httpOnly` funcionando. La misma idea se traslada sin cambios a Kubernetes gracias a que el Service se llama `server`: el nombre DNS reemplaza al nombre de red de Docker Compose.
- Los Dockerfiles multi-stage con `npm ci`, ejecución como usuario `node` y el output `standalone` de Next.js reducen el tamaño y el arranque de los contenedores. El script de seed de MongoDB corre solo sobre un volumen vacío, de modo que cada despliegue nuevo arranca con usuarios y pacientes conocidos y repetibles.
- Pasar de `docker-compose.yml` a `kubernetes.yaml` hizo explícitos conceptos que Compose resolvía de forma implícita: DNS entre servicios, sondas de salud, recursos, réplicas y exposición de puertos. Con un solo `kubectl apply -f kubernetes.yaml` se levanta el entorno completo con una réplica de MongoDB y dos de cada API y del frontend, y `kubectl scale` permite aumentar las réplicas de los servicios stateless sin tocar el código.
- MongoDB se ejecuta con una sola réplica, ya que escalar una base de datos sin un replica set no mejoraría la consistencia; sobre `emptyDir` los datos tampoco sobreviven a un reinicio del pod. Para producción se debería migrar a un `StatefulSet` con PVC y replica set, mover credenciales y `JWT_SECRET` a un `Secret` de Kubernetes, sustituir los NodePort por un `Ingress` con TLS (`COOKIE_SECURE=true`) y añadir CI, monitorización y copias de seguridad.
- La containerización estandarizó el entorno de ejecución y Kubernetes añadió resiliencia y escalado horizontal sobre las piezas stateless (frontend y APIs). El ejercicio dejó claro que escalar un servicio sin estado es trivial, mientras que escalar una base de datos exige decisiones de consistencia y persistencia; elegir entre simplicidad para el laboratorio y robustez para producción es parte del diseño arquitectónico.
