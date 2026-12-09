# Plan de implementación: Asignación de despacho y viaje

**Fecha:** 2026-12-09 | **Versión de especificación:** 1.0 | **Estado:** En implementación

## Resumen

Agregar Asignaciones de despacho al módulo admin para crear el viaje operativo completo de un usuario
conductor y una unidad del catálogo Gestión de flotas. El servidor crea la hoja, firma y ruta
esquemática; persiste conductor, viaje y reserva del vehículo atómicamente. La descarga libera la
reserva. La UI reemplaza el formulario previo de destino simple por un enlace al flujo completo.

## Diseño

### Backend

- Extender OpenAPI con `GET /admin/dispatch-assignments` y `POST /admin/dispatch-assignments`, ambos
  limitados a `admin`; generar código desde el contrato.
- Añadir `ListTrips` al store para formar la disponibilidad y las asignaciones mostradas.
- Añadir a `FleetUnit` una reserva interna `AssignedDriverID` y a `Trip` un `FleetUnitID` y origen.
- Emitir número/código con UUID, fecha UTC del servidor y firmante obtenido de claims.
- En una transacción optimista guardar `Driver`, `Trip`, unidad nueva y liberación de unidad anterior.
- Hacer que la descarga complete/libere conductor y vehículo de forma atómica.
- Rechazar cambio de placas/modelo o eliminación de unidades reservadas.
- Integrar unidades del catálogo en el snapshot operativo de flota, evitando duplicar placas antiguas.

### Frontend

- Crear la feature admin `assignments` con adaptadores HTTP/mock, formulario y listado.
- Componer el formulario con usuarios driver habilitados y unidades de `FleetUnitService`; no llamar
  `fetch` desde componentes.
- Capturar origen/destino, dirección, coordenadas y producto; generar ruta local con esos dos puntos.
- Añadir ruta y entrada de navegación exclusiva admin; sustituir la asignación parcial en `DriverCard`
  por enlace al módulo.
- Añadir claves i18n equivalentes `es`, `pt`, `en`; actualizar tests del destino legacy y de Gestión
  de flotas para las nuevas reglas de reserva.

## Pasos

1. Escribir esta especificación/plan y ajustar la compatibilidad documentada de Gestión de flotas.
2. Extender modelos, store (memoria/DynamoDB), transacciones y contrato OpenAPI.
3. Implementar los servicios/handlers, reglas de disponibilidad, emisión de hoja y liberación al
   confirmar descarga; probar aislamiento y concurrencia.
4. Implementar servicio HTTP/mock, página admin, formulario, listado, navegación e i18n.
5. Reemplazar la edición inline de destino por enlace al despacho completo.
6. Ejecutar pruebas, tipos, lint, i18n, build, `go test` y comprobar el diff.

## Decisiones confirmadas

1. La asignación es completa: conductor + unidad existente + origen + destino + producto.
2. Coordenadas se capturan manualmente; el mapa actual dibuja un segmento esquemático, sin proveedor
   externo ni cálculo de calles.
3. El servidor genera número, emisión, código de firma y toma el nombre del administrador del token.
4. Una asignación sin completar, viajes activos (`on_route`/`arrived`) y órdenes abiertas bloquean
   una segunda asignación. Tras completar la descarga, el conductor y la unidad pueden seleccionarse
   para el siguiente despacho.
5. `FleetUnit.assignedDriverId` es estado de reserva controlado por el servidor; no es editable.
6. La descarga final libera la unidad y borra el destino operativo; el viaje y su hoja completados se
   conservan.

## Riesgos y controles

- **Doble asignación simultánea:** escritura condicional de conductor y unidad en una sola transacción.
- **Cambios parciales del despacho:** guardar ruta, hoja, conductor y reserva con optimistic locking.
- **Geodatos erróneos:** validar rangos WGS84 tanto en OpenAPI como en el servicio.
- **Unidad editada/eliminada durante un viaje:** bloquear cambios mientras exista reserva.
- **Cuenta sin perfil operativo:** crear el Driver al asignar, tomando identidad del usuario validado
  en la empresa; no aceptar datos de usuario arbitrarios.
- **Flota heredada:** mantener viajes existentes; unidades del catálogo sin asignación se integran al
  resumen de vehículos sin duplicar placas ya presentes.
