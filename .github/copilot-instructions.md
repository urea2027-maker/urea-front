# Urea Front: instrucciones para Copilot

Web app en React + TypeScript (Vite), lista para empaquetarse con Capacitor. Desarrollo guiado por
especificaciones con GitHub Spec Kit.

## Antes de escribir código

1. Lee `.specify/memory/constitution.md` (reglas obligatorias del proyecto).
2. Toda funcionalidad nueva parte de una spec en `specs/NNN-nombre/` (skill `urea-sdd-workflow`).
3. Ante una duda de requisitos, pregunta al usuario; no la asumas.

## Skills disponibles (`.github/skills/`)

| Skill                   | Cuándo usarlo                              |
| ----------------------- | ------------------------------------------ |
| `urea-sdd-workflow`     | Nueva funcionalidad o cambio de requisitos |
| `urea-feature-scaffold` | Crear un módulo de feature                 |
| `urea-i18n`             | Cualquier texto visible (es / pt / en)     |
| `urea-theming`          | Estilos, colores, modo claro/oscuro        |
| `urea-testing`          | Escribir o arreglar pruebas                |
| `urea-aws-deploy`       | Despliegue a S3 con GitHub Actions         |
| `urea-mobile-capacitor` | Compilar para Android / iOS                |
| `speckit-*`             | Comandos de Spec Kit                       |

## Reglas rápidas

- Estructura por feature en `src/features/<nombre>/`, API pública solo por su `index.ts`.
- Nada de texto fijo: todo en `src/i18n/locales/{es,pt,en}` con las mismas claves.
- Nada de colores sueltos: solo variables de `src/theme/tokens.css`; probar claro y oscuro.
- Componentes llaman a hooks/servicios (interfaz + adaptador), nunca a `fetch` directamente.
- Antes de terminar: `npm run lint && npm run typecheck && npm run i18n:check && npm test`.
- No hagas commits ni push; el equipo se encarga de eso.
