# Especificación SDD: Gestión de usuarios de administración

**Versión:** 1.1  
**Fecha:** 2026-12-08  
**Estado:** En implementación  
**Módulo:** UREA / White Martins

## Propósito

Permitir a los administradores de una empresa gestionar las cuentas y los perfiles de sus usuarios
desde UREA, incluyendo contacto de WhatsApp, rol y foto, sin permitir acceso cruzado entre empresas.

## Alcance

Incluye una sección de administración para listar, crear, editar y eliminar cuentas `admin`, `driver`
y `maintenance`; invitación por correo con contraseña temporal de Cognito; persistencia del perfil y
foto; validaciones; y protección tanto en interfaz como en API.

La creación de un usuario `driver` crea la cuenta y el perfil, pero no una asignación de vehículo,
flota o viaje. El usuario no puede operar el módulo de conductor hasta completar esa asignación por
el flujo de flota existente.

Fuera de alcance: gestionar empresas, vehículos o viajes; restablecer contraseñas; importar usuarios;
editar atributos de autorización fuera del rol; y enviar invitaciones por un canal distinto de Cognito.

## Requisitos funcionales

- **RF-001**: Solo `admin` puede ver y abrir Gestión de usuarios. El servidor también debe rechazar
  cualquier operación de gestión para otros roles.
- **RF-002**: El listado de la empresa del administrador muestra foto (o avatar por defecto), nombre
  completo, correo de acceso, teléfono WhatsApp, rol y fecha de registro. Usuarios sin teléfono o
  foto histórica se muestran sin dato configurado y con avatar por defecto.
- **RF-003**: El administrador puede crear usuarios con nombres, apellidos, correo, teléfono, rol y
  foto opcional. El correo es obligatorio porque es la identidad de acceso y Cognito envía allí la
  invitación y contraseña temporal.
- **RF-004**: El administrador puede editar nombre, apellido, teléfono, rol y foto. El correo de
  acceso se muestra en edición, pero es de solo lectura hasta que exista un flujo de verificación
  del nuevo correo.
- **RF-005**: El administrador puede eliminar una cuenta tras confirmar explícitamente que la acción
  es irreversible. No puede eliminar su propia cuenta ni el último administrador de la empresa.
- **RF-006**: No se permite eliminar un conductor con una orden de servicio activa. Al eliminar un
  conductor sin órdenes activas, se retira su perfil y registro de la flota activa; se conservan los
  viajes y órdenes históricas.
- **RF-007**: Los registros creados o modificados están aislados por `companyId` derivado del token;
  el cliente no puede elegir otra empresa.
- **RF-008**: Nombres, apellidos, correo, teléfono y rol son obligatorios. El correo debe tener
  formato válido; el teléfono debe ser internacional, solo dígitos, de 8 a 15 dígitos.
- **RF-009**: La foto acepta solo JPEG/JPG o PNG de hasta 5 MiB. El servidor valida tipo, tamaño,
  referencia y pertenencia a la empresa. Al quitar o no cargar foto se usa el avatar por defecto.
- **RF-010**: La lista identifica claramente estados de carga, vacío y error; las operaciones muestran
  progreso y errores sin confirmar éxito si el servidor falla.
- **RF-011**: El listado se ordena por fecha de registro descendente y tiene búsqueda por nombre o
  correo; el filtrado es solo dentro de la empresa actual.
- **RF-012**: Todos los textos se traducen a español, portugués e inglés; la vista es accesible por
  teclado y adaptable desde 320 px.
- **RF-013**: En el inicio de sesión, el backend debe resolver la referencia privada de avatar del
  perfil y devolver una URL firmada temporal en la sesión para que el usuario vea su foto en la
  aplicación; sin foto configurada, se muestra el avatar por defecto.

## Especificación de datos

### Usuario administrable

| Campo       | Tipo        | Reglas                                                                                 |
| ----------- | ----------- | -------------------------------------------------------------------------------------- |
| `id`        | string      | `sub` inmutable de Cognito                                                             |
| `firstName` | string      | Obligatorio, recortado, 1–80 caracteres                                                |
| `lastName`  | string      | Obligatorio, recortado, 1–80 caracteres                                                |
| `email` | string | Obligatorio y válido al crear; identidad Cognito inmutable desde esta pantalla |
| `phone`     | string      | 8–15 dígitos, con prefijo de país, sin `+` ni separadores                              |
| `role`      | enum        | `admin`, `driver` o `maintenance`                                                      |
| `avatarUrl` | string/null | URL de lectura temporal derivada de la referencia privada; nulo usa avatar por defecto |
| `createdAt` | RFC 3339    | Fecha de creación de Cognito, no editable                                              |

### Persistencia

- Cognito es la fuente de verdad de identidad, correo, estado y rol/empresa de autorización.
- DynamoDB guarda el perfil por empresa en `pk=C#<companyId>`, `sk=F#U#<sub>`, con nombres,
  correo, rol, teléfono WhatsApp, fecha de registro y referencia privada de avatar.
- La foto se guarda en el bucket privado por referencia `s3://...`; la API genera URL temporal para
  mostrarla. No se guardan bytes de imagen ni URLs firmadas como dato persistente.
- En edición se conserva `createdAt`. En perfiles históricos sin fecha, se usa `UserCreateDate` de
  Cognito; teléfonos ausentes se representan vacíos hasta ser completados.
- El perfil de flota `F#D#<sub>` solo se elimina al retirar un conductor sin órdenes activas; órdenes
  y viajes históricos no se eliminan.

## Flujo de interfaz

1. El administrador abre **Gestión de usuarios** desde la navegación exclusiva de administración.
2. La página carga el listado y ofrece búsqueda, estado vacío, reintento ante error y botón **Crear usuario**.
3. Crear/editar abre un formulario con nombres, apellidos, correo, teléfono, rol y selector de foto
   con vista previa, reemplazo y eliminación. El avatar predeterminado se muestra si no hay foto.
4. Validación local da mensajes junto a los campos; el servidor vuelve a validar las reglas y permisos.
5. Al crear, se confirma el éxito solo después de que Cognito y el perfil se hayan persistido; Cognito
   envía la invitación. El conductor creado queda pendiente de asignación de flota/viaje.
6. Eliminar solicita confirmación indicando que no se puede deshacer; impide ofrecer la acción para
   el administrador actual y explica el bloqueo si existe una orden activa.
7. El listado se actualiza tras una mutación correcta; errores conservan el formulario para corregir
   o reintentar.

## Reglas de negocio

1. La empresa se deriva exclusivamente de las claims autenticadas; toda consulta y escritura queda
   acotada a esa empresa.
2. Roles válidos son los ya definidos por UREA: administrador, conductor y mantenimiento.
3. El alta usa invitación Cognito con contraseña temporal; las contraseñas nunca pasan por DynamoDB.
4. La API rechaza autoría no admin, autoeliminación, eliminación o degradación del último administrador,
   teléfono inválido, foto inválida o referencia de otra empresa.
5. Una orden se considera activa mientras su estado no sea `released`; un conductor con una orden
   activa no puede eliminarse.
6. El cambio de avatar no cambia la fecha de registro. El borrado de avatar deja la referencia nula.
7. Las operaciones entre Cognito y DynamoDB no son atómicas; fallos se devuelven explícitamente y se
   registran. El alta compensa una creación Cognito si falla el guardado del perfil; una eliminación
   deshabilita primero la cuenta y elimina el acceso de forma segura antes de completar la baja.
8. Nunca se elimina la historia de órdenes/viajes al borrar una cuenta.

## Casos de uso

### CU-01: Consultar usuarios

**Actor:** Administrador. **Precondición:** Sesión admin válida.  
**Flujo:** Abrir sección → API lista usuarios de su empresa → ver datos y buscar por nombre/correo.  
**Alternos:** 403 para otro rol; estado vacío si no hay resultados; error con reintento si la API falla.

### CU-02: Crear usuario

**Actor:** Administrador. **Precondición:** Correo no registrado y campos válidos.  
**Flujo:** Completar formulario → validar → subir foto opcional → Cognito crea cuenta e invita →
guardar perfil → actualizar listado.  
**Alternos:** Correo duplicado, validación, carga de foto o backend fallidos; no se confirma éxito.

### CU-03: Editar usuario

**Actor:** Administrador. **Precondición:** Usuario pertenece a la empresa.  
**Flujo:** Abrir edición → cambiar datos/foto → validar → actualizar Cognito y perfil → refrescar lista.  
**Alternos:** Usuario inexistente o de otra empresa devuelve no encontrado; foto/correo inválido deja
los cambios sin confirmar.

### CU-04: Eliminar usuario

**Actor:** Administrador. **Precondición:** Usuario de la empresa distinto del actor y no último admin.  
**Flujo:** Solicitar eliminación → mostrar advertencia irreversible → confirmar → comprobar orden
activa → deshabilitar y eliminar cuenta/perfil → retirar conductor de flota si aplica → conservar historia.  
**Alternos:** Cancelación no cambia datos; autoeliminación, último admin o conductor con orden activa
se rechazan con explicación.

## Criterios de aceptación

- **CA-001**: Rutas y endpoints de gestión solo son accesibles por admin; pruebas cubren los tres roles.
- **CA-002**: Lista muestra los seis datos requeridos, búsqueda, vacío, error y reintento.
- **CA-003**: Crear envía invitación Cognito y persiste perfil correcto en la empresa del token.
- **CA-004**: Edición actualiza atributos y perfil; los datos de otra empresa son inaccesibles.
- **CA-005**: La eliminación respeta confirmación, autoeliminación, último admin, orden activa e historia.
- **CA-006**: JPG/PNG válidos de hasta 5 MiB se aceptan; tipo no permitido o archivo mayor se rechaza
  en cliente y servidor.
- **CA-007**: `npm run lint`, `typecheck`, `i18n:check`, pruebas front, `go test ./...`, generación
  OpenAPI y pruebas CDK pasan.
