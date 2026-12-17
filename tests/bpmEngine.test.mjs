import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_PRODUCTS } from '../src/data/seedData.js';
import {
  authorizeAndSyncInventory,
  closeWithoutStock,
  completeDeliveryAndUpdateStock,
  confirmOrderAcceptance,
  createProcessInstance,
  resolveValidationRejection,
  submitPaymentDetails,
  submitRequestAndSearch,
  validateSaleTransaction,
  verifyPhysicalStock,
} from '../src/services/bpmEngine.js';

function cloneProducts() {
  return JSON.parse(JSON.stringify(INITIAL_PRODUCTS));
}

test('Ruta feliz: venta completada en efectivo descuenta inventario y emite comprobante', () => {
  const products = cloneProducts();
  let proc = createProcessInstance('SOL-TEST-001');

  proc = submitRequestAndSearch(proc, products, {
    customerName: 'Carlos Mendoza',
    customerIdDoc: '2100458912',
    productId: 'PRD-001',
    quantity: 2,
  });
  assert.equal(proc.currentStage, '03');
  assert.equal(proc.currentActivity, 8);

  proc = confirmOrderAcceptance(proc, { accepted: true });
  assert.equal(proc.currentActivity, 9);

  proc = submitPaymentDetails(proc, {
    method: 'EFECTIVO',
    cashReceived: 40,
  });
  assert.equal(proc.currentStage, '04');
  assert.equal(proc.currentActivity, 12);

  const val = validateSaleTransaction(proc, products, 'JD-001-000999');
  assert.ok(val.saleRecord);
  assert.equal(val.saleRecord.receiptNumber, 'JD-001-000999');
  assert.equal(val.process.currentStage, '05');

  const done = completeDeliveryAndUpdateStock(val.process, products, [val.saleRecord]);
  assert.equal(done.process.status, 'FINALIZADO');
  assert.equal(done.process.endEvent, 'VENTA_COMPLETADA');

  const updatedPrd = done.products.find((p) => p.id === 'PRD-001');
  assert.equal(updatedPrd.systemStock, 12);
});

test('Ruta alternativa 1a: diferencia de inventario verificada y ajustada por Propietarios', () => {
  let products = cloneProducts();
  let proc = createProcessInstance('SOL-TEST-002');

  // PRD-002 tiene systemStock = 1, physicalStock = 6
  proc = submitRequestAndSearch(proc, products, {
    customerName: 'Taller Móvil Oriente',
    customerIdDoc: '2190012345001',
    productId: 'PRD-002',
    quantity: 3,
  });
  assert.equal(proc.currentStage, '02');
  assert.equal(proc.currentActivity, 4);
  assert.equal(proc.activeLane, 'PROPIETARIOS');

  proc = verifyPhysicalStock(proc, {
    verifiedPhysicalStock: 6,
    notes: 'Conteo físico en gaveta B-2',
  });
  assert.equal(proc.currentActivity, 5);

  const adj = authorizeAndSyncInventory(proc, products, {
    authorizedBy: 'Propietario JDROID',
    reason: 'Stock encontrado en bodega',
  });
  products = adj.products;
  proc = adj.process;

  assert.equal(products.find((p) => p.id === 'PRD-002').systemStock, 6);
  assert.equal(proc.currentStage, '03');
  assert.equal(proc.currentActivity, 8);
});

test('Ruta alternativa 1b: solicitud cerrada por falta de existencias', () => {
  const products = cloneProducts();
  let proc = createProcessInstance('SOL-TEST-003');

  // PRD-005 tiene systemStock = 0, physicalStock = 0
  proc = submitRequestAndSearch(proc, products, {
    customerName: 'Cliente Prueba',
    customerIdDoc: '9999999999',
    productId: 'PRD-005',
    quantity: 1,
  });
  assert.equal(proc.currentActivity, 4);

  proc = verifyPhysicalStock(proc, { verifiedPhysicalStock: 0 });
  assert.equal(proc.currentActivity, 7);
  assert.equal(proc.activeLane, 'VENTAS');

  proc = closeWithoutStock(proc, { notes: 'Sin unidades en bodega' });
  assert.equal(proc.status, 'FINALIZADO');
  assert.equal(proc.endEvent, 'SOLICITUD_SIN_EXISTENCIAS');
});

test('Regresión REP-005 (SOL-2026-010 y SOL-2026-012): conteo físico 0 unidades en Act. 4 y cierre sin stock', () => {
  const products = cloneProducts();
  for (const code of ['SOL-2026-010', 'SOL-2026-012']) {
    let proc = createProcessInstance(code);
    proc = submitRequestAndSearch(proc, products, {
      customerName: 'Consumidor Final',
      customerIdDoc: '9999999999',
      productId: 'PRD-005',
      quantity: 1,
    });

    assert.equal(proc.currentStage, '02');
    assert.equal(proc.currentActivity, 4);
    assert.equal(proc.activeLane, 'PROPIETARIOS');

    // Conteo físico explícito de 0 unidades (como string '0' desde input HTML)
    proc = verifyPhysicalStock(proc, {
      verifiedPhysicalStock: '0',
      notes: 'Verificado 0 unidades físicas de REP-005',
    });
    assert.equal(proc.currentStage, '02');
    assert.equal(proc.currentActivity, 7);
    assert.equal(proc.activeLane, 'VENTAS');
    assert.equal(proc.inventoryCheck.physicalStockFound, 0);

    proc = closeWithoutStock(proc, {
      notes: 'Cliente informado de falta de existencias de REP-005.',
    });
    assert.equal(proc.status, 'FINALIZADO');
    assert.equal(proc.endEvent, 'SOLICITUD_SIN_EXISTENCIAS');
  }
});

test('Ruta alternativa 2: compra cancelada sin afectar inventario', () => {
  const products = cloneProducts();
  let proc = createProcessInstance('SOL-TEST-004');

  proc = submitRequestAndSearch(proc, products, {
    customerName: 'María Cedeño',
    customerIdDoc: '2100891122',
    productId: 'PRD-010',
    quantity: 1,
  });
  proc = confirmOrderAcceptance(proc, {
    accepted: false,
    declineReason: 'Fuera de presupuesto',
  });

  assert.equal(proc.status, 'FINALIZADO');
  assert.equal(proc.endEvent, 'COMPRA_CANCELADA');
  assert.equal(products.find((p) => p.id === 'PRD-010').systemStock, 6);
});

test('Ruta alternativa 3: validación incorrecta con reintento exitoso y cancelación definitiva', () => {
  const products = cloneProducts();
  let proc = createProcessInstance('SOL-TEST-005');

  proc = submitRequestAndSearch(proc, products, {
    customerName: 'Lucía Paredes',
    customerIdDoc: '2100782341',
    productId: 'PRD-003',
    quantity: 1,
  });
  proc = confirmOrderAcceptance(proc, { accepted: true });

  // Pago por transferencia sin verificar
  proc = submitPaymentDetails(proc, {
    method: 'TRANSFERENCIA',
    transferBank: 'Banco Pichincha',
    transferReference: '12',
    transferVerified: false,
  });

  const failed = validateSaleTransaction(proc, products, 'JD-001-001000');
  assert.equal(failed.saleRecord, null);
  assert.equal(failed.process.currentActivity, 14);
  assert.ok(failed.process.validation.rejectionReasons.length > 0);

  // Caso A: reintenta y corrige transferencia
  let retried = resolveValidationRejection(failed.process, { retry: true });
  assert.equal(retried.currentStage, '03');
  assert.equal(retried.currentActivity, 9);

  retried = submitPaymentDetails(retried, {
    method: 'TRANSFERENCIA',
    transferBank: 'Banco Pichincha',
    transferReference: 'TRF-554433',
    transferVerified: true,
  });
  const ok = validateSaleTransaction(retried, products, 'JD-001-001001');
  assert.ok(ok.saleRecord);

  // Caso B: no reintenta -> Operación cancelada
  const cancelled = resolveValidationRejection(failed.process, { retry: false });
  assert.equal(cancelled.status, 'FINALIZADO');
  assert.equal(cancelled.endEvent, 'OPERACION_CANCELADA');
});
