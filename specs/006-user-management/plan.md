# Plan de implementación: Gestión de usuarios

**Fecha:** 2026-12-08 | **Versión de especificación:** 1.1 | **Estado:** En curso

## Resumen

Agregar Gestión de usuarios al módulo admin y un contrato HTTP admin-only. Cognito administra las
cuentas e invitaciones; DynamoDB mantiene los perfiles empresariales y referencias de fotos. El
formulario de avatar reutiliza el flujo privado de S3 con restricciones más estrictas que las fotos
de órdenes. El alta de conductores no inventa datos de flota.

## Decisiones confirmadas

1. El correo es obligatorio y Cognito envía invitación/contraseña temporal. En edición es de solo
   lectura porque cambiarlo requiere verificación del propietario, un flujo fuera del alcance actual.
2. Un conductor se crea como cuenta/perfil solamente; la asignación de flota/viaje queda pendiente.
3. Al borrar, se impide autoeliminación, eliminación del último admin y conductor con orden activa;
   se retiran cuenta/perfil/registro activo, preservando historia.
4. Foto JPG/PNG, máximo 5 MiB; teléfono internacional en dígitos, 8–15 caracteres.

## Diseño

### Backend

- Extender OpenAPI con list/create/update/delete de `/admin/users` y propósito `avatar` en `/uploads`.
- Generar los tipos/handlers Go desde OpenAPI; mantener la autorización declarativa `x-roles: [admin]`.
- Añadir administrador Cognito para listar por empresa, invitar, editar atributos y borrar usuarios.
- Enriquecer perfiles `F#U#<sub>` con nombre/apellido, correo, rol, teléfono, fecha y referencia de
  foto; hacer fallback de fecha para perfiles previos desde Cognito.
- Resolver la foto de perfil desde el registro privado al crear la sesión de inicio de sesión, para
  que el encabezado del usuario autenticado reciba una URL firmada temporal.
- Añadir borrados versionados a `store.Commit`; mantener aislamiento por `companyId` y preservar
  órdenes/viajes históricos.
- Validar rol, self-delete, último admin, órdenes activas, teléfono y referencias/tipos/tamaño de foto.
- Limitar IAM a las operaciones Cognito administrativas necesarias.

### Frontend

- Añadir `UserManagementService` mock/HTTP, tipos y validadores; todas las llamadas HTTP usan el token.
- Registrar `/admin/users` y acceso de navegación; las rutas globales ya están role-gated.
- Implementar tabla responsiva, búsqueda y estados; diálogo de alta/edición y confirmación de baja.
- Validar campos y archivo localmente, cargar avatar con propósito `avatar`, presentar avatar default.
- Añadir traducciones equivalentes es/pt/en y pruebas para CRUD, validación, permisos y errores.

## Pasos de implementación

1. Actualizar el contrato OpenAPI y regenerar `internal/api`.
2. Ampliar modelos, contrato de store y adaptadores DynamoDB/memoria con lecturas y borrados seguros.
3. Añadir operaciones Cognito, servicio de usuarios, endpoints, validación de avatar e IAM mínimo.
4. Implementar servicio frontend, navegación, página, formularios, confirmación e i18n.
5. Añadir pruebas de contrato/servicio/store/infra/UI y validar en ambos submódulos.
6. Revisar `git diff` para confirmar alcance y registrar la compatibilidad/limitación de alta de
   conductores sin asignación operativa.

## Riesgos y controles

- Cognito y DynamoDB no comparten transacción: devolver errores, compensar altas y deshabilitar la
  cuenta antes de limpiar datos en una baja.
- Perfil histórico incompleto: mostrar teléfono vacío y foto por defecto, no reutilizar número legado
  de flota como contacto sin perfil confiable.
- URL firmada expira: persistir referencia S3, generar URL de lectura en cada respuesta.
- Rol/empresa no se aceptan de claims del cliente; el servidor deriva empresa del token y valida que
  la cuenta Cognito pertenezca a ella.
- Sin inicialización de flota: no mostrar falso éxito operativo para nuevos conductores; su cuenta
  existe pero no recibe vehículo, viaje ni destinos automáticamente.
