# JDROID – Sistema de Información Gerencial (SIG)

Aplicativo web modular desarrollado con **React + Vite + JavaScript + CSS** para automatizar el proceso BPM **«Gestión integrada de ventas, inventarios y facturación de JDROID»**, emprendimiento ubicado en la parroquia **Pacayacu, cantón Lago Agrio, provincia de Sucumbíos, Ecuador**, dedicado a la comercialización de accesorios, repuestos tecnológicos y reparación de dispositivos móviles.

---

## 1. Correspondencia con el modelo BPM original

El sistema respeta íntegramente el Pool **JDROID – Gestión integrada de ventas** del modelado Bizagi:

* **3 Carriles (Responsables):**
  1. **Carril 1 — Personal de ventas (`Ventas`):** Recepción de solicitudes, búsqueda de productos, informe de precios, cobro (efectivo o transferencia), corrección en reintentos y entrega del producto.
  2. **Carril 2 — Propietarios y control de inventarios (`Propietarios`):** Verificación física en bodega cuando el SIG detecta falta de stock y autorización de ajustes por diferencias de inventario.
  3. **Carril 3 — Sistema de Información Gerencial (`SIG`):** Consulta automática de precios y existencias, actualización de inventario, validación integral de la operación, emisión de comprobantes y descuento de existencias.
* **5 Etapas y 18 Actividades:** Ejecución guiada paso a paso con bitácora en tiempo real (`src/services/bpmEngine.js`).
* **6 Decisiones + Compuerta de unificación:**
  1. `¿Stock suficiente?`
  2. `¿Stock físico suficiente?`
  3. `¿Acepta la compra?`
  4. `¿Forma de pago?` (Efectivo / Transferencia + compuerta convergente de unificación)
  5. `¿Venta válida?`
  6. `¿Desea reintentar?`
* **4 Eventos de finalización:**
  * `Venta completada`
  * `Solicitud cerrada por falta de existencias`
  * `Compra cancelada`
  * `Operación cancelada`

---

## 2. Arquitectura y módulos del aplicativo

* **Proceso BPM Ventas (`src/components/bpm/`):** Flujo interactivo completo por etapas, carriles y compuertas.
* **Dashboard Gerencial (`src/components/dashboard/DashboardView.jsx`):** KPIs de ingresos, comparativo efectivo vs. transferencia, valorización de inventario, productos con mayor demanda, tasa de conversión BPM y alertas de stock.
* **Inventario y Catálogo (`src/components/inventory/InventoryView.jsx`):** Búsqueda, filtros por categoría/estado, registro de nuevos productos y ajuste autorizado entre stock lógico y físico.
* **Ventas y Comprobantes (`src/components/sales/`):** Historial de ventas y cierres alternativos, más comprobante imprimible (`ReceiptModal.jsx`) con desglose de IVA 15% (Ecuador).
* **Trazabilidad BPM (`src/components/audit/AuditLogView.jsx`):** Auditoría histórica por solicitud, actividad y carril responsable.
* **Persistencia (`src/services/storageService.js`):** Almacenamiento automático en `localStorage` usando exclusivamente datos ficticios (`src/data/seedData.js`) y botón **Restaurar demo**.

---

## 3. Requisitos previos en Windows

Este proyecto requiere **Node.js (v18 LTS o v20 LTS)**, **npm** y **Git**.  
Si no los tienes instalados en tu equipo, puedes instalarlos desde PowerShell ejecutando:

```powershell
winget install OpenJS.NodeJS.LTS
winget install Git.Git
```

Luego cierra y vuelve a abrir la terminal y verifica:

```powershell
node -v
npm -v
git --version
```

---

## 4. Instalación y ejecución local

1. Abre una terminal en la carpeta `PROTOTIPO` *(en Windows PowerShell con política de scripts restringida usa `npm.cmd` en lugar de `npm`)*.
2. Instala las dependencias:
   ```bash
   npm install
   ```
3. Inicia el servidor de desarrollo:
   ```bash
   npm run dev
   ```
4. Abre en tu navegador la URL local que muestre Vite (por defecto `http://localhost:5173`).

---

## 5. Pruebas y compilación

* **Ejecutar pruebas unitarias e integración del motor BPM y SIG** (sin dependencias externas, 11 pruebas usando `node:test`):
  ```bash
  npm test
  ```
* **Generar compilación de producción (`dist/`)**:
  ```bash
  npm run build
  ```
* **Previsualizar el build compilado localmente**:
  ```bash
  npm run preview
  ```

---

## 6. Publicación en GitHub Pages

El proyecto está configurado con `base: './'` en `vite.config.js`, `public/.nojekyll` para evitar interferencias de Jekyll, navegación por hash (`#bpm`, `#dashboard`, `#inventory`, `#sales`, `#audit`) y el flujo automático `.github/workflows/deploy.yml`.

### Pasos para publicar:
1. Configura tu identidad Git (si aún no lo has hecho en tu equipo):
   ```bash
   git config --global user.name "Tu Nombre"
   git config --global user.email "tu-correo@ejemplo.com"
   ```
2. Crea un repositorio público en GitHub (por ejemplo `jdroid-sig`) sin inicializar README ni `.gitignore`.
3. Inicializa Git localmente, crea el commit inicial y sube el código a la rama `main`:
   ```bash
   git init
   git add .
   git commit -m "JDROID - Sistema de Información Gerencial"
   git branch -M main
   git remote add origin https://github.com/<tu-usuario>/<tu-repositorio>.git
   git push -u origin main
   ```
4. En GitHub, abre **Settings → Pages → Build and deployment → Source** y selecciona **GitHub Actions**.
5. Ve a la pestaña **Actions** (si el primer flujo no arrancó antes de activar Pages, ejecuta **Run workflow** en *Desplegar JDROID SIG en GitHub Pages*).
6. Al finalizar el job `deploy`, obtendrás:
   * **Enlace público:** `https://<tu-usuario>.github.io/<tu-repositorio>/`
   * **Repositorio del código fuente:** `https://github.com/<tu-usuario>/<tu-repositorio>`
