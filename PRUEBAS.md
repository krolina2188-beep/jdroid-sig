# Resultados reales de pruebas y validación (Fase 3)

**Proyecto:** JDROID – Sistema de Información Gerencial  
**Fecha de ejecución:** 2026-12-16  
**Entorno verificado:** Node.js `v26.15.0` · npm `11.21.3` · Git `2.56.1.windows.2` · Vite `5.4.21`

---

## 1. Instalación de dependencias y compilación

* **`npm.cmd install`:** 63 paquetes instalados en `15s` (`exit code 0`).
* **`npm.cmd run build`:** Compilación exitosa en `830ms` (`52 modules transformed`):
  * `dist/index.html` — `0.68 kB` (`gzip: 0.41 kB`)
  * `dist/assets/index-DgqDOvR2.css` — `12.02 kB` (`gzip: 3.16 kB`)
  * `dist/assets/index-C3yChc-4.js` — `249.44 kB` (`gzip: 70.59 kB`)

---

## 2. Suite de pruebas automatizadas (`npm.cmd test`)

Ejecución mediante `node --test tests/*.test.mjs`: **11/11 pruebas aprobadas, 0 fallidas, 0 omitidas** (`161.34 ms`).

### Cobertura del motor BPM (`tests/bpmEngine.test.mjs`)
1. **Flujo principal (Ruta feliz en efectivo):** Solicitud → búsqueda y consulta SIG → aceptación → pago en efectivo → validación SIG → emisión de comprobante → descuento de inventario (`14` → `12` unidades) → `Venta completada`. **Aprobada.**
2. **Ruta alternativa 1a (Diferencia de inventario):** `REP-002` con `systemStock: 1`, `physicalStock: 6` y solicitud de `3` u. → derivación a Carril 2 (`Propietarios`) → verificación física → autorización de ajuste y actualización SIG → retorno automático a re-consulta en Act. 3 → avance a Etapa 03. **Aprobada.**
3. **Ruta alternativa 1b (Sin existencias):** `REP-005` con `0` unidades en sistema y bodega → Act. 7 (`Ventas`) → cierre `Solicitud cerrada por falta de existencias`. **Aprobada.**
4. **Ruta alternativa 2 (Rechazo del cliente):** Decisión 3 (`¿Acepta la compra?` → `No`) → cierre `Compra cancelada` sin alterar stock. **Aprobada.**
5. **Ruta alternativa 3 (Validación incorrecta y reintento):** Transferencia sin verificar → Act. 13 (`SIG`) muestra rechazo → Act. 14 (`Ventas`) corrige y reintenta con éxito, y rama alternativa sin reintento cierra como `Operación cancelada`. **Aprobada.**

### Cobertura transversal del SIG (`tests/sigIntegration.test.mjs`)
6. **Regresión `REP-005` (`SOL-2026-010` y `SOL-2026-012`):** Verificación de flujo completo con `0` unidades en sistema y físicas, entrada `'0'` en Act. 4, evaluación Decisión 2 (`No`), paso a Act. 7 y cierre `Solicitud cerrada por falta de existencias`. **Aprobada.**
7. **Permisos por roles BPM:** Verificación de `canRoleExecuteLane` y `ROLE_PROFILES` para `Personal de ventas`, `Propietarios` y `Modo Demo`. **Aprobada.**
8. **Validaciones de entrada:** Formato ecuatoriano de cédula (10 dígitos) / RUC (13 dígitos) mediante `validateEcuadorIdDoc`, cantidad mínima entera (`>= 1`) y detección de pago en efectivo insuficiente sin consumir numeración de comprobante cuando la validación falla. **Aprobada.**
9. **Persistencia en `localStorage`:** Carga inicial desde `seedData.js`, guardado de cambios en inventario, generación secuencial de códigos `SOL-2026-*` / `JD-001-*` y restauración con `resetDemoData()`. **Aprobada.**
10. **Normalización de procesos existentes en `localStorage`:** Reparación automática de registros previos (`SOL-2026-010` y `SOL-2026-012` en Act. 4) al recargar el estado. **Aprobada.**
11. **Indicadores gerenciales del Dashboard:** Verificación exacta de `computeDashboardMetrics` (ingresos totales `$133.50`, efectivo `$51.00`, transferencia `$82.50`, efectividad BPM `50%`, alertas de stock bajo y diferencias físicas). **Aprobada.**

---

## 3. Correcciones aplicadas durante la Fase 3

1. **Secuencia de comprobantes (`src/services/bpmEngine.js`, `src/App.jsx`):** Se cambió la generación del número de comprobante a evaluación diferida para evitar incrementar el consecutivo `JD-001-*` cuando la validación SIG rechaza la operación.
2. **Validación de cédula/RUC ecuatoriana (`src/services/formatters.js`, `src/components/bpm/StageRequest.jsx`, `src/services/bpmEngine.js`):** Se incorporó `validateEcuadorIdDoc` (10 o 13 dígitos) tanto en el formulario inicial como en la validación del SIG.
3. **Permisos por roles en interfaz (`src/services/bpmEngine.js`, `src/components/layout/Topbar.jsx`, `src/components/bpm/BpmWorkflowView.jsx`, `src/components/inventory/InventoryView.jsx`):** Se añadió selector de rol operativo (`Modo Demo`, `Personal de ventas`, `Propietarios`) con bloqueo y guía contextual cuando un rol intenta ejecutar actividades o ajustes de otro carril.
4. **Fuente única para KPIs (`src/services/analyticsService.js`):** Se extrajo `computeDashboardMetrics` para compartir exactamente la misma lógica entre `DashboardView.jsx` y las pruebas automatizadas.
5. **Campos faltantes en registro de producto (`src/components/inventory/InventoryView.jsx`):** Se habilitaron los campos `Stock mínimo alerta` y `Ubicación física` en el formulario de creación de productos.

---

## 4. Servidor local y verificación HTTP

* **Servidor activo:** `http://localhost:5173/` (`vite --port 5173 --strictPort`).
* **Verificación HTTP directa:**
  * `GET http://localhost:5173/` → `200 OK` (`842 bytes`)
  * `GET http://localhost:5173/jdroid-logo.webp` → `200 OK` (`24250 bytes`)
  * `GET http://localhost:5173/src/main.jsx` → `200 OK` (`2323 bytes`)
* **Nota sobre automatización de navegador:** No fue posible conectar el agente de navegador mediante Chrome DevTools MCP porque la instancia local de Chrome no tiene habilitada la depuración remota (`chrome://inspect/#remote-debugging` / `DevToolsActivePort` ausente). El servidor local queda activo en `http://localhost:5173/` para validación visual directa en el navegador.
