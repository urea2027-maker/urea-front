# Especificación SDD: Gestión de flotas

**Versión:** 1.1
**Fecha:** 2026-12-09
**Estado:** Implementado
**Módulo:** Administración / White Martins

## Propósito

Permitir que el administrador registre y mantenga flotas compuestas por un caballo mecánico y una
carreta, con placas únicas y un modelo asociado.

## Alcance

Incluye una pantalla exclusiva del panel del administrador para listar, crear, editar y eliminar
registros de flota; validación de campos y placas; API autenticada; y persistencia aislada por empresa.
Las placas se consideran únicas entre los registros de flota de una misma empresa, tanto al crear
como al editar. Las unidades registradas pueden ser seleccionadas por el módulo de Asignaciones de
despacho; registrar una unidad no le asigna automáticamente un conductor.

No incluye asignación de conductores, viajes, órdenes de servicio ni cambios en vehículos o
asignaciones operativas existentes. El registro de flota es un catálogo administrativo independiente.

## Requisitos funcionales

- **RF-001**: Solo los administradores pueden acceder a la navegación, pantalla y operaciones API de
  gestión de flotas.
- **RF-002**: La pantalla muestra los registros de la empresa del administrador, identificando las
  placas del caballo mecánico y de la carreta, y el modelo.
- **RF-003**: El administrador puede crear registros con placa de caballo, placa de carreta y modelo.
- **RF-004**: El administrador puede editar cualquiera de los campos de un registro existente.
- **RF-005**: El administrador puede eliminar un registro solo después de confirmar la acción; una
  unidad reservada por un viaje no se puede borrar.
- **RF-006**: Las dos placas y el modelo son obligatorios. Las placas se normalizan a mayúsculas y
  deben ser únicas entre los caballos y carretas registrados de la misma empresa.
- **RF-007**: El servidor valida los datos y la unicidad; la validación del cliente no sustituye la
  validación del servidor.
- **RF-008**: Las operaciones de escritura preservan unicidad ante solicitudes simultáneas y no
  modifican asignaciones, viajes ni historial de operación.
- **RF-009**: La pantalla comunica estados de carga, lista vacía, error, guardado y eliminación; un
  error no se presenta como una operación exitosa.
- **RF-010**: Los textos están traducidos a español, portugués e inglés; los formularios son
  accesibles y responsivos, con soporte de tema claro y oscuro mediante tokens existentes.
- **RF-011**: Una unidad asignada conserva su `assignedDriverId` solo como estado de lectura; no se
  permite editar placas/modelo ni borrarla hasta liberar la reserva al completar el viaje.

## Especificación de datos

### Registro de flota

| Campo | Tipo | Reglas |
| --- | --- | --- |
| `id` | string | Identificador opaco, único dentro de la empresa; generado por el servidor |
| `tractorPlate` | string | Obligatorio, trim, mayúsculas, 1–16 caracteres alfanuméricos o guion; único |
| `trailerPlate` | string | Obligatorio, trim, mayúsculas, 1–16 caracteres alfanuméricos o guion; único |
| `model` | string | Obligatorio, trim, 1–100 caracteres |

La persistencia usa `pk=C#<companyId>` y una clave de unidad más reservas transaccionales de ambas
placas. Las placas se reservan sin distinguir el tipo de unidad, evitando que una misma placa se
registre como caballo y carreta. El `companyId` proviene de la sesión autenticada y nunca del cliente.

## Flujo de interfaz

1. El administrador abre **Gestión de flotas** desde el panel administrativo.
2. Se carga el listado de su empresa; se presentan estados de carga, error con reintento o lista vacía.
3. **Crear flota** abre el formulario con los tres campos obligatorios.
4. **Editar** abre el mismo formulario con los valores del registro; se pueden cambiar placas y modelo.
5. El cliente recorta y normaliza placas y valida campos antes de enviar; el servidor aplica las
   mismas reglas y comprueba unicidad.
6. **Eliminar** abre una confirmación. Cancelar no altera el registro; confirmar llama a la API.
7. Tras mutación correcta, el listado se actualiza; ante error, se informa el motivo y no se cierra el
   formulario/confirmación ni se muestra éxito.

## Reglas de negocio

1. La autorización se aplica tanto a las rutas React como a los endpoints, que declaran rol `admin`.
2. Toda lectura y escritura está limitada a la empresa derivada del token.
3. Ninguna placa puede pertenecer a más de un registro de flota de la misma empresa, incluyendo el
   caso cruzado caballo/carreta. En edición, el registro puede conservar sus propias placas.
4. La persistencia debe realizar la operación y las reservas de placas en una transacción con
   condición de no existencia/versión para impedir duplicados concurrentes.
5. Si el modelo o cualquier placa está vacío/inválido, se rechaza la mutación sin modificar datos.
6. El borrado elimina el registro y libera sus dos placas atómicamente; no borra órdenes ni viajes.
7. No se pueden cambiar placas/modelo ni borrar una unidad mientras `assignedDriverId` mantenga una
   asignación operativa; el módulo de despacho es quien establece y libera esa reserva.

## Casos de uso

### CU-01: Consultar flotas

**Actor:** Administrador. **Precondición:** Sesión administrativa válida.
**Flujo:** Abrir Gestión de flotas → solicitar el listado de la empresa del token → mostrar placas y
modelo.
**Alternos:** Sin registros se muestra estado vacío; error de API ofrece reintento; otro rol recibe
403.

### CU-02: Crear flota

**Actor:** Administrador. **Precondición:** Sesión válida.
**Flujo:** Abrir formulario → introducir caballo, carreta y modelo → validar → guardar registro y
reservas de placas → insertar en listado.
**Alternos:** Campo requerido o placa inválida devuelve validación; placa ya registrada devuelve
conflicto y no crea un registro.

### CU-03: Editar flota

**Actor:** Administrador. **Precondición:** El registro pertenece a su empresa.
**Flujo:** Abrir edición → cambiar campos → validar disponibilidad de placas → guardar en transacción
y refrescar el listado.
**Alternos:** Registro ajeno/inexistente devuelve no encontrado; placa ocupada devuelve conflicto; un
cambio concurrente se reintenta o devuelve error explícito.

### CU-04: Eliminar flota

**Actor:** Administrador. **Precondición:** Registro de la empresa.
**Flujo:** Pulsar eliminar → confirmar explícitamente → eliminar registro y liberar placas en
transacción → actualizar listado.
**Alternos:** Cancelar conserva datos; error de servidor mantiene el diálogo y muestra el error.

## Criterios de aceptación

- **CA-001**: Solo un administrador puede entrar en la pantalla y usar sus endpoints.
- **CA-002**: Crear, listar, editar y eliminar funcionan con persistencia real y mock.
- **CA-003**: Se rechazan campos obligatorios vacíos, placas inválidas y placas repetidas, también al
  intercambiar tipo o en solicitudes simultáneas.
- **CA-004**: El aislamiento por empresa se conserva y las mutaciones no cambian registros de otra
  empresa.
- **CA-005**: Eliminar requiere confirmación y libera las placas; cancelar no cambia datos.
- **CA-006**: `npm run lint`, `typecheck`, `i18n:check`, pruebas de frontend y `go test ./...` pasan.
