# Despliegue en AWS S3 con GitHub Actions

El workflow `.github/workflows/deploy.yml` compila la app y la publica en S3 cada vez que hay un
push a `main` (o manualmente desde la pestaña **Actions**). Antes de publicar ejecuta el CI
(lint, tipos, traducciones, pruebas y build).

La autenticación usa **OIDC**: GitHub pide un token temporal y AWS le da un rol. No se guardan
claves de acceso en el repositorio.

## 1. Crear el bucket

Crea un bucket S3 para la web (por ejemplo `urea-front-prod`). Dos opciones habituales:

- **S3 + CloudFront (recomendado):** bucket privado y CloudFront delante, con HTTPS y la página de
  error 403/404 apuntando a `/index.html` (la app es una SPA con rutas como `/login`).
- **S3 website hosting:** bucket público con `index.html` como documento de índice y de error.
  Solo HTTP; no sirve para el service worker ni para la PWA en producción.

> Las apps instaladas (PWA y Capacitor) requieren HTTPS, así que CloudFront es la opción correcta.

Para crear CloudFront sobre un bucket existente usa `infra/aws/cloudfront.yml` (parámetro
`BucketName`). Las salidas del stack son `DistributionId` (variable `CLOUDFRONT_DISTRIBUTION_ID`) y
`SiteUrl`. Después actualiza el stack del rol (paso 2) con ese `CloudFrontDistributionId` para que
pueda invalidar la caché.

## 2. Crear el rol de despliegue

Con la plantilla `infra/aws/github-deploy-role.yml`:

```bash
aws cloudformation deploy \
  --stack-name urea-front-github-deploy \
  --template-file infra/aws/github-deploy-role.yml \
  --capabilities CAPABILITY_NAMED_IAM \
  --parameter-overrides \
      BucketName=urea-front-prod \
      CloudFrontDistributionId=EXXXXXXXXXXXXX
```

- Si la cuenta **ya tiene** el proveedor OIDC de GitHub, añade `CreateOidcProvider=false`
  (solo puede existir uno por cuenta).
- Deja `CloudFrontDistributionId` vacío si no usas CloudFront.
- El rol solo lo puede asumir el repositorio `urea2027-maker/urea-front` en la rama `main`, y solo
  puede escribir en ese bucket (y crear invalidaciones en esa distribución).

Al terminar, copia el valor `RoleArn` de las salidas del stack:

```bash
aws cloudformation describe-stacks --stack-name urea-front-github-deploy \
  --query "Stacks[0].Outputs[?OutputKey=='RoleArn'].OutputValue" --output text
```

## 3. Configurar el repositorio

En GitHub: **Settings → Secrets and variables → Actions → Variables** (no son secretos).

| Variable                     | Obligatoria             | Ejemplo                                                   |
| ---------------------------- | ----------------------- | --------------------------------------------------------- |
| `AWS_ROLE_ARN`               | Sí                      | `arn:aws:iam::123456789012:role/urea-front-github-deploy` |
| `AWS_REGION`                 | Sí                      | `us-east-1`                                               |
| `S3_BUCKET`                  | Sí                      | `urea-front-prod`                                         |
| `CLOUDFRONT_DISTRIBUTION_ID` | No                      | `EXXXXXXXXXXXXX`                                          |
| `VITE_AUTH_MODE`             | No (por defecto `mock`) | `http`                                                    |
| `VITE_API_URL`               | Solo con `http`         | `https://api.urea.com`                                    |
| `VITE_TELEMETRY_MODE`        | No (por defecto `mock`) | `gps`                                                     |
| `VITE_MAINTENANCE_WHATSAPP`  | No                      | Número para `wa.me`, solo dígitos con código de país     |
| `VITE_WHATSAPP_DRIVER_ID`    | No                      | ID exacto del conductor cuyo contacto se sobrescribe    |
| `VITE_WHATSAPP_DRIVER_PHONE` | No                      | Teléfono para ese enlace, solo dígitos con código país  |

Con `VITE_TELEMETRY_MODE=gps`, el módulo del conductor solicita geolocalización del navegador y
envía la posición/velocidad al backend en modo HTTP. El dispositivo debe conceder permiso de
ubicación.

## 4. Desplegar

Haz merge a `main`, o ejecuta el workflow a mano: **Actions → Deploy to AWS S3 → Run workflow**.

## Cómo se sube

- Archivos con hash en el nombre (`assets/*`, `workbox-*.js`, iconos): caché de 1 año.
- `index.html`, `sw.js` y `manifest.webmanifest`: `no-cache`, para que las versiones nuevas se
  vean de inmediato. La invalidación también limpia `/assets/*` para retirar bundles antiguos de
  la caché de CloudFront.
- `--delete` elimina del bucket los archivos que ya no existen en el build.

## Problemas frecuentes

- **`Not authorized to perform sts:AssumeRoleWithWebIdentity`**: la rama no es `main`, el nombre
  del repositorio no coincide con los parámetros de la plantilla, o falta el permiso
  `id-token: write` (ya está en el workflow).
- **`AccessDenied` al subir**: el parámetro `BucketName` no coincide con la variable `S3_BUCKET`.
- **Las rutas como `/login` dan 403/404 al recargar**: falta la página de error de CloudFront que
  devuelve `/index.html` con código 200.
- **Se sigue viendo la versión anterior**: revisa que la invalidación de CloudFront se ejecutó y
  recarga con el service worker actualizado.
