# Sanabase Frontend

Interfaz web de Sanabase construida con Next.js 16, React 19, TypeScript,
Tailwind CSS y Radix UI.

La lógica de negocio y la persistencia viven en el backend (`../server`). Este
proyecto solo contiene la interfaz, las páginas SSR y el proxy de `/api/*`.

## Arquitectura

```text
Navegador
   |
   v
Next.js :3000  --- /api/* --->  Express :4000  --->  MongoDB
```

Next.js reescribe las peticiones `/api/*` hacia `API_INTERNAL_URL`. De esta
forma el navegador siempre habla con el mismo origen y la cookie de sesión
`httpOnly` funciona sin CORS.

## Desarrollo

```bash
cp .env.example .env.local
npm install
npm run dev
```

El frontend estará en http://localhost:3000 y usará por defecto
`API_INTERNAL_URL=http://localhost:4000`.

## Scripts

```bash
npm run dev      # servidor de desarrollo
npm run build    # build de producción
npm run start    # servidor de producción
npm run lint     # ESLint
npm run lint:fix # ESLint con correcciones automáticas
```

## Docker

El `Dockerfile` usa una build multi-stage y el output `standalone` de Next.js.
El `API_INTERNAL_URL` se recibe como build arg porque los rewrites se resuelven
durante el build.

```bash
docker build --build-arg API_INTERNAL_URL=http://server:4000 -t sanabase-frontend .
```

## Estructura

```text
app/                 páginas y layouts de Next.js
components/          componentes de UI
  layout/            header y layout compartido
  pages/             componentes por página
  ui/                componentes base reutilizables
hooks/               hooks compartidos
shared/lib/          tipos y helpers de sesión del servidor Next.js
public/              assets estáticos
styles/              estilos globales
```

## Sesión

`shared/lib/auth.ts` consulta el backend para obtener el estado del sistema y
la sesión actual, reenviando la cookie `medigest_session`. No hay acceso directo
a la base de datos desde el frontend.
