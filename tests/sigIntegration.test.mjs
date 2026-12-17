import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_PRODUCTS,
  INITIAL_PROCESSES,
  INITIAL_SALES,
} from '../src/data/seedData.js';
import {
  ROLE_PROFILES,
  canRoleExecuteLane,
  confirmOrderAcceptance,
  createProcessInstance,
  submitPaymentDetails,
  submitRequestAndSearch,
  validateSaleTransaction,
} from '../src/services/bpmEngine.js';
import { computeDashboardMetrics } from '../src/services/analyticsService.js';
import { validateEcuadorIdDoc } from '../src/services/formatters.js';
import {
  loadAllState,
  nextProcessCode,
  nextReceiptNumber,
  resetDemoData,
  saveProducts,
} from '../src/services/storageService.js';

function installMockLocalStorage() {
  const store = new Map();
  globalThis.window = {
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => {
        store.set(k, String(v));
      },
      removeItem: (k) => store.delete(k),
      clear: () => store.clear(),
    },
  };
  return store;
}

test('Permisos por roles BPM: Ventas, Propietarios y Modo Demo', () => {
  assert.equal(canRoleExecuteLane('VENTAS', 'VENTAS'), true);
  assert.equal(canRoleExecuteLane('VENTAS', 'PROPIETARIOS'), false);
  assert.equal(ROLE_PROFILES.VENTAS.canManageInventory, false);

  assert.equal(canRoleExecuteLane('PROPIETARIOS', 'PROPIETARIOS'), true);
  assert.equal(canRoleExecuteLane('PROPIETARIOS', 'VENTAS'), false);
  assert.equal(ROLE_PROFILES.PROPIETARIOS.canManageInventory, true);

  assert.equal(canRoleExecuteLane('DEMO_ADMIN', 'VENTAS'), true);
  assert.equal(canRoleExecuteLane('DEMO_ADMIN', 'PROPIETARIOS'), true);
  assert.equal(canRoleExecuteLane('DEMO_ADMIN', 'SIG'), true);
});

test('Validaciones de entrada: cédula/RUC, cantidad y pago insuficiente', () => {
  assert.equal(validateEcuadorIdDoc('9999999999'), true);
  assert.equal(validateEcuadorIdDoc('2100458912'), true);
  assert.equal(validateEcuadorIdDoc('2190012345001'), true);
  assert.equal(validateEcuadorIdDoc('12345'), false);
  assert.equal(validateEcuadorIdDoc('210045891A'), false);

  const products = JSON.parse(JSON.stringify(INITIAL_PRODUCTS));
  let proc = createProcessInstance('SOL-VAL-001');

  assert.throws(
    () =>
      submitRequestAndSearch(proc, products, {
        customerName: 'Cliente',
        customerIdDoc: '9999999999',
        productId: 'PRD-001',
        quantity: 0,
      }),
    /mayor o igual a 1/
  );

  proc = submitRequestAndSearch(proc, products, {
    customerName: 'Cliente Prueba',
    customerIdDoc: '123',
    productId: 'PRD-001',
    quantity: 1,
  });
  proc = confirmOrderAcceptance(proc, { accepted: true });
  proc = submitPaymentDetails(proc, { method: 'EFECTIVO', cashReceived: 5 });

  let receiptCounter = 0;
  const result = validateSaleTransaction(proc, products, () => {
    receiptCounter += 1;
    return 'JD-001-999999';
  });

  assert.equal(result.saleRecord, null);
  assert.equal(receiptCounter, 0);
  assert.ok(result.process.validation.rejectionReasons.length >= 2);
});

test('Persistencia en LocalStorage: carga inicial, actualización secuencial y restaurar demo', () => {
  installMockLocalStorage();

  const initial = loadAllState();
  assert.equal(initial.products.length, INITIAL_PRODUCTS.length);
  assert.equal(initial.sales.length, INITIAL_SALES.length);

  const modifiedProducts = initial.products.map((p) =>
    p.id === 'PRD-001' ? { ...p, systemStock: 99 } : p
  );
  saveProducts(modifiedProducts);

  const reloaded = loadAllState();
  assert.equal(reloaded.products.find((p) => p.id === 'PRD-001').systemStock, 99);

  const code1 = nextProcessCode(reloaded.processes);
  const rec1 = nextReceiptNumber(reloaded.sales);
  assert.match(code1, /^SOL-2026-\d{3}$/);
  assert.match(rec1, /^JD-001-\d{6}$/);

  const reset = resetDemoData();
  assert.equal(reset.products.find((p) => p.id === 'PRD-001').systemStock, 14);
});

test('Normalización de procesos existentes en LocalStorage (SOL-2026-010 y SOL-2026-012 en Act. 4)', () => {
  const store = installMockLocalStorage();
  store.set(
    'jdroid_sig_v1_processes',
    JSON.stringify([
      {
        id: 'PROC-010',
        code: 'SOL-2026-010',
        currentStage: '01',
        currentActivity: 4,
        activeLane: 'propietarios',
        status: 'EN_PROCESO',
        request: { productId: 'PRD-005', productSku: 'REP-005', quantity: 1 },
        inventoryCheck: { systemStockSnapshot: 0, physicalStockFound: null },
        trace: [],
      },
      {
        id: 'PROC-012',
        code: 'SOL-2026-012',
        currentStage: '02',
        currentActivity: '4',
        activeLane: '',
        status: 'EN_PROCESO',
        request: { productId: 'PRD-005', productSku: 'REP-005', quantity: 1 },
        inventoryCheck: { systemStockSnapshot: 0, physicalStockFound: null },
        trace: [],
      },
    ])
  );

  const loaded = loadAllState();
  assert.equal(loaded.processes[0].currentStage, '02');
  assert.equal(loaded.processes[0].currentActivity, 4);
  assert.equal(loaded.processes[0].activeLane, 'PROPIETARIOS');

  assert.equal(loaded.processes[1].currentStage, '02');
  assert.equal(loaded.processes[1].currentActivity, 4);
  assert.equal(loaded.processes[1].activeLane, 'PROPIETARIOS');
});

test('Indicadores gerenciales del Dashboard: ingresos, pagos, alertas y conversión BPM', () => {
  const metrics = computeDashboardMetrics(
    INITIAL_PRODUCTS,
    INITIAL_SALES,
    INITIAL_PROCESSES
  );

  // Ventas iniciales: 36 + 58 + 24.5 + 15 = 133.50
  assert.equal(metrics.totalRevenue, 133.5);
  assert.equal(metrics.cashRevenue, 51);
  assert.equal(metrics.transferRevenue, 82.5);
  assert.equal(metrics.cashCount, 2);
  assert.equal(metrics.transferCount, 2);
  assert.equal(metrics.finishedCount, 4);
  assert.equal(metrics.completedSalesCount, 2);
  assert.equal(metrics.conversionRate, 50);
  assert.ok(metrics.lowStockProducts.length >= 3);
  assert.ok(metrics.discrepancyProducts.length >= 2);
  assert.ok(metrics.topProducts.length > 0);
});
