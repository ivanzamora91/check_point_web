# Check Point — Web

Panel administrativo (Next.js 16) del sistema de control de asistencia. API: `../check_point_api`. Plan: `../check_point_api/docs/PLAN_DESARROLLO.md`.

## Desarrollo
```bash
npm install
cp .env.example .env.local   # CHECKPOINT_API_URL=http://127.0.0.1:8000
npm run dev                  # http://localhost:3000
```
Requiere la API corriendo (`php artisan serve` en `check_point_api`).

## Cómo funciona la sesión
- El navegador nunca ve el token de la API: se guarda en la cookie `httpOnly` `cp_token` y todas las llamadas a la API se hacen desde el servidor de Next (Server Actions / Server Components) con `src/lib/api.ts`.
- `src/proxy.ts` redirige a `/iniciar-sesion` si no hay cookie; la validación real la hace la API.
- Si el usuario debe cambiar su contraseña, se le envía a `/cambiar-contrasena` antes de entrar al panel.

## Verificación
```bash
npm run lint
npm run build
```
