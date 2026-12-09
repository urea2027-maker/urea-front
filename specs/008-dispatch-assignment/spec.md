# Especificación SDD: Asignación de despacho y viaje

**Versión:** 1.0
**Fecha:** 2026-12-09
**Estado:** En implementación
**Módulo:** Administración / White Martins

## Propósito

Permitir que un administrador asigne a un usuario conductor una unidad registrada y cree el despacho
completo que alimenta la hoja de despacho, la ruta del mapa, la flota operativa y el módulo del
conductor.

## Alcance

Incluye una página administrativa de asignaciones; selección de usuario conductor y flota registrada;
captura de origen, destino, coordenadas y producto; emisión del despacho; generación de la ruta
esquemática; creación o actualización coordinada del conductor y su viaje; y visualización de las
asignaciones vigentes.

La ruta inicial usa dos puntos (origen y destino) conectados esquemáticamente. No se integra un
proveedor externo de mapas, geocodificación ni cálculo vial. La fecha/número/código de emisión se
generan en el servidor y el administrador autenticado firma el despacho.

Fuera de alcance: turnos, múltiples paradas, navegación vial, planificación de varias rutas,
geocodificación automática y reasignación de un conductor o unidad mientras exista un viaje en curso
o una orden de servicio activa.

## Requisitos funcionales

- **RF-001**: Solo `admin` puede abrir la página de asignación y consumir los endpoints de consulta y
  escritura.
- **RF-002**: El administrador puede elegir un usuario habilitado con rol `driver` de su empresa y
  una unidad del catálogo Gestión de flotas de esa empresa.
- **RF-003**: El formulario requiere origen (nombre, dirección y coordenadas), destino (nombre,
  dirección y coordenadas) y producto; origen y destino usan latitud/longitud WGS84 válidas.
- **RF-004**: La asignación crea o actualiza el conductor operativo usando el ID del usuario,
  conserva sus datos de perfil y actualiza las placas, el destino, el vehículo y el viaje asociado.
- **RF-005**: El servidor crea una hoja de despacho con número único, fecha/hora UTC, producto,
  origen/destino y firma del administrador autenticado con código generado por el servidor.
- **RF-006**: El servidor crea una ruta esquemática de origen a destino con los dos puntos capturados;
  el conductor recibe esos puntos para su mapa y comienza en estado `idle`, con inspección pendiente.
- **RF-007**: La información persistida aparece en la hoja de despacho y el mapa del conductor, y en
  el resumen/listado de flota. La asignación usa la cuenta real del conductor, no un ID enviado para
  seleccionar otra empresa.
- **RF-008**: No se asigna un conductor con viaje asignado sin completar, con estado `on_route` o
  `arrived`, ni con una Orden de Servicio activa. Un viaje `completed` admite una nueva asignación.
- **RF-009**: Una unidad asignada queda reservada para ese conductor y no puede asignarse a otro ni
  editarse/eliminarse hasta que el viaje se complete. La reserva se escribe atómicamente con el viaje.
- **RF-010**: Un mismo conductor no puede reservar unidades diferentes mediante escrituras
  concurrentes; una reserva de unidad tampoco puede pertenecer a dos conductores.
- **RF-011**: Al confirmar la descarga, el viaje se conserva como histórico, se limpia el destino
  operativo del conductor y se libera la unidad para una asignación posterior.
- **RF-012**: Las órdenes de servicio activas bloquean una nueva asignación; el bloqueo y la reserva
  existente se mantienen durante mantenimiento.
- **RF-013**: El listado distingue estados de carga, error, vacío y asignaciones existentes; las
  mutaciones muestran errores sin confirmar éxito si falla el servidor.
- **RF-014**: Los textos se traducen a español, portugués e inglés; controles accesibles, responsivos
  desde 320 px y con tokens de tema claro/oscuro.

## Especificación de datos

### Entrada de asignación

| Campo | Tipo | Reglas |
| --- | --- | --- |
| `driverId` | string | ID del usuario de Cognito; debe pertenecer a la empresa y tener rol `driver` habilitado |
| `fleetUnitId` | string | ID de una unidad registrada en la misma empresa |
| `origin` | objeto `Destination` | Nombre y dirección obligatorios; latitud entre -90 y 90, longitud entre -180 y 180 |
| `destination` | objeto `Destination` | Nombre y dirección obligatorios; coordenadas WGS84 válidas |
| `product` | string | Obligatorio, recortado, 1–120 caracteres |

Los nombres y direcciones de origen/destino admiten de 1 a 120 caracteres. `Destination.point` se
almacena y se usa como coordenada del mapa.

### Hoja de despacho emitida

| Campo | Regla |
| --- | --- |
| `number` | Generado por servidor, único, formato `HD-<AAAAMMDD>-<sufijo>` |
| `origin` | Nombre y dirección del origen |
| `destination` | Nombre y dirección del destino |
| `product` | Valor validado del formulario |
| `issuedAt` | Reloj del servidor en UTC |
| `signature.signedBy` | Nombre del administrador autenticado; correo como fallback |
| `signature.signedAt` | Igual a `issuedAt` |
| `signature.code` | Código único generado por servidor |

### Viaje

El viaje referencia `driverId` y `fleetUnitId`, guarda la unidad/modelo, hoja, origen, destino,
ruta `[origin.point, destination.point]`, estado `idle`, inspección `pending`, y timestamps nulos de
salida/llegada/descarga. Su clave de persistencia continúa siendo por empresa y conductor, conservando
un viaje operativo por usuario. Los viajes completados se reemplazan como estado operativo, pero la
hoja y eventos históricos preexistentes no se eliminan de órdenes ni de otras entidades.

La unidad mantiene `assignedDriverId` como reserva interna. Ese campo no es editable en el formulario;
se establece y libera únicamente en transacciones de asignación y finalización.

## Flujo de interfaz

1. El administrador abre **Asignaciones de despacho** desde la navegación admin.
2. La vista carga conductores, unidades registradas y asignaciones pendientes/en curso; los datos se
   limitan a la empresa autenticada.
3. **Nueva asignación** permite seleccionar conductor y unidad disponibles e ingresar los datos de
   origen/destino, coordenadas y producto.
4. La validación local muestra errores por campo; el servidor valida rol, empresa, reglas operativas y
   disponibilidad transaccional.
5. Al confirmar, el servidor emite la hoja, guarda el viaje y la reserva de unidad; solo entonces la
   interfaz muestra éxito y actualiza el listado.
6. El conductor ve la nueva hoja, ruta esquemática y destino al recargar/cargar su viaje; su estado
   permanece fuera de ruta hasta completar la inspección y comenzar el viaje.
7. El formulario antiguo de destino simple se sustituye por un acceso a este módulo para evitar
   modificar solo el texto del destino dejando desactualizados despacho y mapa.

## Reglas de negocio

1. La empresa se deriva del token; el cliente no envía ni selecciona `companyId`.
2. La cuenta elegida debe existir, estar habilitada y tener rol `driver`; si aún no existe un registro
   operativo `Driver`, el servidor lo crea usando el ID y nombre del usuario.
3. Solo unidades del catálogo de flota pertenecientes a la empresa pueden asignarse.
4. Las condiciones de disponibilidad se verifican de nuevo en el servidor: conductor sin viaje activo,
   sin orden de servicio activa; unidad sin reserva ajena.
5. Las actualizaciones de `Driver`, `Trip` y `FleetUnit` se escriben en una única transacción
   optimista. Una carrera devuelve conflicto y se revalida con datos actuales.
6. Un conductor con una asignación que aún no se completa no puede recibir una segunda; no se
   sobrescriben despachos existentes. Un viaje `completed` admite una nueva asignación.
7. `ConfirmUnload` libera la reserva del vehículo y deja el viaje anterior completado; el conductor
   queda disponible para el siguiente despacho.
8. Editar placas/modelo o eliminar una unidad con `assignedDriverId` devuelve conflicto. La unidad
   no se puede borrar durante la operación de conductor/viaje.
9. La creación de la asignación no inicia el viaje ni completa la inspección.
10. Un fallo en la transacción no actualiza el conductor, el viaje, la reserva ni confirma éxito.

## Casos de uso

### CU-01: Consultar disponibilidad

**Actor:** Administrador. **Precondición:** Sesión admin válida.
**Flujo:** Abrir Asignaciones → consultar usuarios conductor, unidades y viajes de su empresa → ver
disponibilidad y despachos pendientes/en curso.
**Alternos:** Lista vacía, error con reintento, 403 para otros roles.

### CU-02: Crear asignación

**Actor:** Administrador. **Precondición:** Conductor y unidad disponibles de la empresa; sin
asignación pendiente, viaje activo ni orden abierta; datos completos.
**Flujo:** Seleccionar conductor/unidad disponibles → ingresar origen, destino, coordenadas y producto
→ validar → emitir hoja firmada por el administrador → guardar conductor, viaje y reserva → actualizar
vista.
**Alternos:** Usuario no driver, unidad ajena, placa/unidad reservada, orden activa, viaje en curso,
coordenadas inválidas o conflicto concurrente: no se guarda la nueva asignación y se explica el error.

### CU-03: Liberar unidad al completar descarga

**Actor:** Conductor. **Precondición:** Viaje en estado `arrived`.
**Flujo:** Confirmar descarga → marcar viaje completado, limpiar destino operativo y liberar la unidad
en la misma transacción → unidad aparece disponible.
**Alternos:** Conflicto o error de store mantiene el estado previo y se informa al usuario.

## Criterios de aceptación

- **CA-001**: Rutas y endpoints solo admiten `admin`; pruebas cubren roles no autorizados.
- **CA-002**: La asignación produce una hoja completa y un viaje consumible por el módulo conductor.
- **CA-003**: El mapa muestra origen/destino y segmento con los puntos guardados; no requiere API externa.
- **CA-004**: El driver y la unidad aparecen en la flota y la unidad reservada no se ofrece a otro
  conductor.
- **CA-005**: Se rechazan conductor no habilitado, rol incorrecto, orden activa, viaje activo, unidad
  de otro tenant y datos fuera de rango.
- **CA-006**: Pruebas concurrentes demuestran una sola reserva por conductor/unidad y rollback sin
  éxito parcial.
- **CA-007**: Descargar libera la reserva; editar o borrar una unidad reservada falla explícitamente.
- **CA-008**: `npm run lint`, `typecheck`, `i18n:check`, pruebas/build frontend y `go test ./cmd/... ./internal/...`
  pasan.
