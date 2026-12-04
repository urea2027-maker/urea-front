# Urea Front

Web app de Urea en **React + TypeScript** (Vite), instalable como PWA y lista para empaquetarse con
**Capacitor** para Android e iOS. Desarrollo guiado por especificaciones con **GitHub Spec Kit**.

## Empezar

Requisitos: Node.js 22+.

```bash
npm install
npm run dev        # http://localhost:5173
```

Con el modo de autenticación simulado (por defecto) puedes entrar con cualquiera de estos usuarios
(misma contraseña: `Urea1234`); cada rol entra a su propio panel y no puede abrir los de los demás:

| Rol           | Correo                 | Panel          |
| ------------- | ---------------------- | -------------- |
| Administrador | `demo@urea.com`        | `/admin`       |
| Conductor     | `driver@urea.com`      | `/driver`      |
| Mantenimiento | `maintenance@urea.com` | `/maintenance` |

Copia `.env.example` a `.env.local` para cambiar la configuración (`VITE_AUTH_MODE=http` y
`VITE_API_URL` para usar `urea-back`). En modo HTTP, autenticación, flota, mantenimiento y viaje del
conductor usan los endpoints autenticados del backend; las acciones se guardan en DynamoDB y las
fotos se suben a S3 con URL firmada. Los permisos y la empresa se derivan del token, no de datos que
el navegador pueda elegir. En modo mock, los datos son ficticios y solo viven en memoria.

En el módulo del conductor, `VITE_TELEMETRY_MODE=gps` lee la posición y la velocidad reales del
dispositivo y envía telemetría al backend. Por defecto un simulador recorre la ruta y supera los
80 km/h de vez en cuando para ver la alerta; en modo HTTP esas posiciones simuladas no se guardan.

## Scripts

| Comando                              | Qué hace                                          |
| ------------------------------------ | ------------------------------------------------- |
| `npm run dev`                        | Servidor de desarrollo                            |
| `npm run build`                      | Compilado de producción en `dist/`                |
| `npm test`                           | Pruebas unitarias (Vitest)                        |
| `npm run test:coverage`              | Pruebas con cobertura                             |
| `npm run lint` / `npm run typecheck` | ESLint / TypeScript                               |
| `npm run i18n:check`                 | Verifica que es, pt y en tengan las mismas claves |
| `npm run icons`                      | Regenera los iconos desde el logo (requiere `uv`) |
| `npm run cap:sync`                   | Compila y sincroniza con Capacitor                |

## Arquitectura

```text
src/
├── app/          # composición de providers y rutas
├── config/       # variables de entorno tipadas
├── features/     # un módulo por funcionalidad (auth, home, ...)
├── i18n/         # traducciones es / pt / en
├── shared/       # componentes y utilidades reutilizables
├── theme/        # tokens de diseño, modo claro / oscuro
└── test/         # utilidades de pruebas
specs/            # especificaciones SDD (una carpeta por feature)
.specify/         # Spec Kit (constitución, plantillas, scripts)
.github/          # workflows, skills y instrucciones de Copilot
infra/aws/        # plantilla CloudFormation del rol de despliegue
docs/             # guías (despliegue AWS)
```

Más detalle en `specs/001-login/plan.md` y en `.specify/memory/constitution.md`.

## Idiomas y temas

- Idiomas: español (referencia), portugués e inglés. Se detecta el del navegador y se puede cambiar
  en la pantalla. Archivos en `src/i18n/locales/`.
- Temas: claro, oscuro o sistema. Colores definidos como variables en `src/theme/tokens.css`.

## Desarrollo con Spec Kit

Los comandos están disponibles en Copilot Chat como skills:
`/speckit-constitution`, `/speckit-specify`, `/speckit-clarify`, `/speckit-plan`,
`/speckit-tasks`, `/speckit-analyze`, `/speckit-implement`.
Cada funcionalidad nueva empieza con una spec en `specs/`. Los skills propios de Urea
(`.github/skills/urea-*`) son genéricos y se pueden copiar a otros front-ends.

## Despliegue

GitHub Actions publica en S3 con cada push a `main`, usando OIDC (sin claves guardadas).
Guía completa en [docs/aws-deploy.md](docs/aws-deploy.md).

## Android e iOS

Ver el skill `urea-mobile-capacitor`. Resumen: `npm i @capacitor/android @capacitor/ios`,
`npx cap add android`, `npx cap add ios`, y luego `npm run cap:sync`.
