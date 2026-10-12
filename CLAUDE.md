@AGENTS.md

# Check Point Web

Next.js 16 (App Router, Cache Components enabled) admin panel for the Check Point attendance SaaS. API: ../check_point_api (Laravel). Plan: ../check_point_api/docs/PLAN_DESARROLLO.md.

## Architecture
- BFF: the browser never sees the Sanctum token. It lives in the httpOnly cookie `cp_token`; Server Actions and Server Components call the API through `src/lib/api.ts` (`solicitarApi`), which forwards client IP/User-Agent.
- `src/lib/autenticacion.ts` → `obtenerUsuarioActual()` is the session data-access layer. It reads cookies, so call it inside a `<Suspense>` boundary (Cache Components requirement).
- `src/proxy.ts` (Next 16 name for middleware) only does optimistic cookie checks.
- API errors come as `{codigo, mensaje, errores?}` → `ErrorApi`.

## Conventions
- UI text and identifiers in Spanish. Colors via tokens in `src/app/globals.css` (`bg-superficie`, `text-marca`, …).
- `.env.local`: `CHECKPOINT_API_URL=http://127.0.0.1:8000`.
- Check: `npm run lint`, `npm run build`.
