# Plan de implementación: Gestión de flotas

**Fecha:** 2026-12-09 | **Versión de especificación:** 1.1 | **Estado:** Actualizado

## Resumen

Incorporar catálogo administrativo de combinaciones caballo mecánico + carreta con modelo. La nueva
entidad no asigna conductores al registrarse, pero el módulo Asignaciones de despacho puede
referenciarla y mantener su reserva operativa. La API y el almacenamiento DynamoDB/memoria comparten
reglas de tenant y reserva transaccional para placas únicas. La UI ofrece CRUD, validación e i18n.

## Diseño

### Backend

- Agregar endpoints admin-only de listado, creación, edición y eliminación al contrato OpenAPI.
- Generar los tipos y rutas Go desde el contrato.
- Añadir el modelo `FleetUnit` y operaciones de store para consultar y mutar registros.
- Guardar unidad y dos índices/reservas de placa en una transacción DynamoDB; la memoria aplica la
  misma unicidad y concurrencia.
- La unidad puede guardar el ID del conductor reservado; las ediciones de placas/modelo y el borrado
  se bloquean hasta que la reserva se libere al completar el viaje.
- Normalizar placas en servidor, validar longitud/formato/modelo y detectar placas duplicadas,
  incluso entre categorías.
- Limitar todas las operaciones a la empresa del token; no añadir permisos IAM ni dependencias.

### Frontend

- Crear servicio mock/HTTP tipado, página CRUD y diálogo de edición/eliminación dentro del módulo
  admin existente.
- Registrar ruta y navegación solo en Admin; reutilizar componentes y estilos existentes.
- Mantener claves equivalentes en `es`, `pt` y `en`.
- Cubrir flujos CRUD, validación, errores y unicidad en pruebas.

## Pasos de implementación

1. Escribir esta especificación y definir el contrato de `/admin/fleet-units`.
2. Implementar modelo, validación, store transaccional y sus pruebas de contrato.
3. Añadir servicio de dominio y handlers HTTP; regenerar el cliente/servidor OpenAPI.
4. Implementar adaptadores frontend, ruta, navegación, formularios, confirmación e i18n.
5. Ejecutar validaciones de frontend y backend; corregir regresiones relacionadas con la funcionalidad.

## Decisiones

1. La unicidad se aplica dentro de la empresa autenticada, consistente con el aislamiento multi-tenant
   del producto; se aplica entre ambas placas, no solo dentro de cada tipo.
2. La entidad es un catálogo administrativo independiente: no asigna conductores ni reemplaza
   registros operativos preexistentes.
3. Las reservas de placas se persisten junto con la unidad en una transacción para no depender de una
   comprobación previa vulnerable a carreras; la referencia operativa de conductor queda administrada
   por el flujo de despacho.
4. No se requieren nuevas dependencias ni migración de datos: los registros actuales no se convierten
   automáticamente en unidades administrativas.

## Riesgos y controles

- **Placa duplicada bajo concurrencia:** escrituras condicionales transaccionales; pruebas del store.
- **Cruce entre tenants:** compañía derivada del token; pruebas de acceso aislado.
- **Desacople del catálogo operativo:** alcance explícito y no modificación de conductores/viajes.
- **Errores en CRUD:** estados visibles, respuestas HTTP explícitas y test de los adaptadores.
