import { computeEcuadorIvaBreakdown, generateId, validateEcuadorIdDoc } from './formatters.js';

export const ROLE_PROFILES = {
  DEMO_ADMIN: {
    id: 'DEMO_ADMIN',
    label: 'Modo Demo (Todos los roles)',
    shortLabel: 'Demo Completo',
    allowedLanes: ['VENTAS', 'PROPIETARIOS', 'SIG'],
    canManageInventory: true,
  },
  VENTAS: {
    id: 'VENTAS',
    label: 'Rol: Personal de ventas (Carril 1)',
    shortLabel: 'Personal de ventas',
    allowedLanes: ['VENTAS', 'SIG'],
    canManageInventory: false,
  },
  PROPIETARIOS: {
    id: 'PROPIETARIOS',
    label: 'Rol: Propietarios / Inventarios (Carril 2)',
    shortLabel: 'Propietarios',
    allowedLanes: ['PROPIETARIOS', 'SIG'],
    canManageInventory: true,
  },
};

export function canRoleExecuteLane(roleId, laneId) {
  if (!roleId || roleId === 'DEMO_ADMIN') return true;
  const profile = ROLE_PROFILES[roleId] || ROLE_PROFILES.DEMO_ADMIN;
  const normalizedLane = String(laneId || '').trim().toUpperCase();
  return profile.allowedLanes.includes(normalizedLane);
}

export const BPM_LANES = {
  VENTAS: {
    id: 'VENTAS',
    name: 'Carril 1: Personal de ventas',
    shortName: 'Ventas',
    description:
      'Recibir solicitudes, seleccionar productos, informar precios, gestionar cobro y entregar mercadería.',
    badgeClass: 'lane-badge-ventas',
    cardClass: 'lane-card-ventas',
  },
  PROPIETARIOS: {
    id: 'PROPIETARIOS',
    name: 'Carril 2: Propietarios y control de inventarios',
    shortName: 'Propietarios',
    description:
      'Verificar existencias físicas, autorizar ajustes y controlar las diferencias de inventario.',
    badgeClass: 'lane-badge-propietarios',
    cardClass: 'lane-card-propietarios',
  },
  SIG: {
    id: 'SIG',
    name: 'Carril 3: Sistema de Información Gerencial',
    shortName: 'SIG',
    description:
      'Consultar registros, validar transacciones, almacenar información, emitir comprobantes y actualizar existencias.',
    badgeClass: 'lane-badge-sig',
    cardClass: 'lane-card-sig',
  },
};

export const BPM_STAGES = [
  {
    id: '01',
    title: 'Solicitud y búsqueda del producto',
    summary: 'Identificar el producto y la cantidad solicitada.',
  },
  {
    id: '02',
    title: 'Validación de inventario',
    summary: 'Consultar existencias, verificar stock físico y corregir diferencias.',
  },
  {
    id: '03',
    title: 'Confirmación de compra y pago',
    summary: 'Informar precios y seleccionar la forma de pago.',
  },
  {
    id: '04',
    title: 'Validación y registro de la venta',
    summary: 'Comprobar la información, corregir errores y emitir el comprobante.',
  },
  {
    id: '05',
    title: 'Actualización y entrega',
    summary: 'Descontar existencias y entregar el producto al cliente.',
  },
];

export const BPM_ACTIVITIES = {
  1: { number: 1, name: 'Recibir la solicitud del cliente', lane: 'VENTAS', stage: '01' },
  2: { number: 2, name: 'Buscar el producto por nombre o código e ingresar la cantidad', lane: 'VENTAS', stage: '01' },
  3: { number: 3, name: 'Consultar precio y existencias', lane: 'SIG', stage: '01' },
  4: { number: 4, name: 'Verificar disponibilidad física cuando sea necesario', lane: 'PROPIETARIOS', stage: '02' },
  5: { number: 5, name: 'Autorizar ajustes por diferencias de inventario', lane: 'PROPIETARIOS', stage: '02' },
  6: { number: 6, name: 'Actualizar el registro de existencias', lane: 'SIG', stage: '02' },
  7: { number: 7, name: 'Informar al cliente cuando no exista disponibilidad', lane: 'VENTAS', stage: '02' },
  8: { number: 8, name: 'Informar precio y confirmar pedido', lane: 'VENTAS', stage: '03' },
  9: { number: 9, name: 'Seleccionar la forma de pago', lane: 'VENTAS', stage: '03' },
  10: { number: 10, name: 'Recibir el pago en efectivo', lane: 'VENTAS', stage: '03' },
  11: { number: 11, name: 'Verificar la transferencia bancaria', lane: 'VENTAS', stage: '03' },
  12: { number: 12, name: 'Validar pedido, existencias y pago', lane: 'SIG', stage: '04' },
  13: { number: 13, name: 'Mostrar el motivo del rechazo de la operación', lane: 'SIG', stage: '04' },
  14: { number: 14, name: 'Revisar y corregir los datos o el pago', lane: 'VENTAS', stage: '04' },
  15: { number: 15, name: 'Registrar la venta y el pago', lane: 'SIG', stage: '04' },
  16: { number: 16, name: 'Emitir el comprobante correspondiente', lane: 'SIG', stage: '04' },
  17: { number: 17, name: 'Descontar las unidades vendidas del inventario', lane: 'SIG', stage: '05' },
  18: { number: 18, name: 'Entregar el producto al cliente', lane: 'VENTAS', stage: '05' },
};

export const BPM_END_EVENTS = {
  VENTA_COMPLETADA: {
    id: 'VENTA_COMPLETADA',
    label: 'Venta completada',
    description: 'Pago confirmado, comprobante emitido, inventario actualizado y producto entregado.',
    tone: 'success',
  },
  SOLICITUD_SIN_EXISTENCIAS: {
    id: 'SOLICITUD_SIN_EXISTENCIAS',
    label: 'Solicitud cerrada por falta de existencias',
    description: 'No se dispone del producto solicitado.',
    tone: 'danger',
  },
  COMPRA_CANCELADA: {
    id: 'COMPRA_CANCELADA',
    label: 'Compra cancelada',
    description: 'El cliente decide no adquirir el producto.',
    tone: 'warning',
  },
  OPERACION_CANCELADA: {
    id: 'OPERACION_CANCELADA',
    label: 'Operación cancelada',
    description: 'No se resuelven los inconvenientes de validación o pago.',
    tone: 'danger',
  },
};

function nowIso() {
  return new Date().toISOString();
}

function appendTrace(process, entry) {
  return [
    ...process.trace,
    {
      timestamp: nowIso(),
      ...entry,
    },
  ];
}

export function createProcessInstance(code) {
  const ts = nowIso();
  return {
    id: generateId('PROC'),
    code,
    createdAt: ts,
    updatedAt: ts,
    currentStage: '01',
    currentActivity: 1,
    activeLane: 'VENTAS',
    status: 'EN_PROCESO',
    endEvent: null,
    request: {
      customerName: 'Consumidor Final',
      customerIdDoc: '9999999999',
      customerPhone: '',
      productId: '',
      productSku: '',
      productName: '',
      unitPrice: 0,
      quantity: 1,
      totalAmount: 0,
    },
    inventoryCheck: {
      systemStockSnapshot: 0,
      physicalStockFound: null,
      adjustmentAuthorized: false,
      authorizedBy: '',
      adjustmentReason: '',
    },
    payment: {
      acceptedByCustomer: null,
      method: 'EFECTIVO',
      cashReceived: 0,
      changeAmount: 0,
      transferBank: 'Banco Pichincha',
      transferReference: '',
      transferVerified: false,
    },
    validation: {
      isValid: false,
      rejectionReasons: [],
      retryCount: 0,
    },
    saleId: null,
    receiptNumber: null,
    trace: [
      {
        timestamp: ts,
        activityNumber: 1,
        activityName: BPM_ACTIVITIES[1].name,
        lane: 'VENTAS',
        decision: 'Evento de inicio',
        outcome: 'Iniciado',
        detail: 'Solicitud de un producto por parte del cliente.',
      },
    ],
  };
}

/**
 * Actividades 1, 2 y 3 + Decisión 1 (¿Stock suficiente?)
 */
export function submitRequestAndSearch(process, products, payload) {
  const product = products.find((p) => p.id === payload.productId);
  if (!product) {
    throw new Error('Debe seleccionar un producto válido del catálogo.');
  }
  const qty = Number(payload.quantity);
  if (!Number.isInteger(qty) || qty < 1) {
    throw new Error('La cantidad solicitada debe ser un número entero mayor o igual a 1.');
  }
  const customerName = (payload.customerName || '').trim() || 'Consumidor Final';
  const customerIdDoc = (payload.customerIdDoc || '').trim() || '9999999999';
  const customerPhone = (payload.customerPhone || '').trim();
  const totalAmount = Number((product.price * qty).toFixed(2));

  let nextTrace = appendTrace(process, {
    activityNumber: 2,
    activityName: BPM_ACTIVITIES[2].name,
    lane: 'VENTAS',
    decision: 'Búsqueda de producto',
    outcome: `${product.sku} x ${qty}`,
    detail: `Cliente: ${customerName} (${customerIdDoc}). Producto: ${product.name}.`,
  });

  const stockSufficient = product.systemStock >= qty;
  nextTrace = [
    ...nextTrace,
    {
      timestamp: nowIso(),
      activityNumber: 3,
      activityName: BPM_ACTIVITIES[3].name,
      lane: 'SIG',
      decision: 'Decisión 1: ¿Stock suficiente?',
      outcome: stockSufficient ? 'Sí' : 'No',
      detail: `Stock en sistema: ${product.systemStock} u. | Solicitado: ${qty} u. | Total: $${totalAmount.toFixed(2)}.`,
    },
  ];

  return {
    ...process,
    updatedAt: nowIso(),
    currentStage: stockSufficient ? '03' : '02',
    currentActivity: stockSufficient ? 8 : 4,
    activeLane: stockSufficient ? 'VENTAS' : 'PROPIETARIOS',
    request: {
      customerName,
      customerIdDoc,
      customerPhone,
      productId: product.id,
      productSku: product.sku,
      productName: product.name,
      unitPrice: product.price,
      quantity: qty,
      totalAmount,
    },
    inventoryCheck: {
      ...process.inventoryCheck,
      systemStockSnapshot: product.systemStock,
      physicalStockFound: null,
      adjustmentAuthorized: false,
    },
    trace: nextTrace,
  };
}

/**
 * Actividad 4 + Decisión 2 (¿Stock físico suficiente?)
 */
export function verifyPhysicalStock(process, { verifiedPhysicalStock, notes }) {
  if (verifiedPhysicalStock === '' || verifiedPhysicalStock === null || verifiedPhysicalStock === undefined) {
    throw new Error('Debe ingresar el conteo físico (0 o mayor).');
  }
  const physical = Number(verifiedPhysicalStock);
  if (!Number.isInteger(physical) || physical < 0) {
    throw new Error('El conteo físico debe ser un número entero mayor o igual a 0.');
  }
  const sufficient = physical >= process.request.quantity;
  const nextTrace = appendTrace(process, {
    activityNumber: 4,
    activityName: BPM_ACTIVITIES[4].name,
    lane: 'PROPIETARIOS',
    decision: 'Decisión 2: ¿Stock físico suficiente?',
    outcome: sufficient ? 'Sí' : 'No',
    detail: `Conteo físico verificado: ${physical} u. ${notes ? `(${notes})` : ''}`.trim(),
  });

  return {
    ...process,
    updatedAt: nowIso(),
    currentStage: '02',
    currentActivity: sufficient ? 5 : 7,
    activeLane: sufficient ? 'PROPIETARIOS' : 'VENTAS',
    inventoryCheck: {
      ...process.inventoryCheck,
      physicalStockFound: physical,
      adjustmentReason: notes || '',
    },
    trace: nextTrace,
  };
}

/**
 * Actividades 5 (Propietarios) y 6 (SIG) + retorno a Actividad 3 (SIG)
 */
export function authorizeAndSyncInventory(process, products, { authorizedBy, reason }) {
  const product = products.find((p) => p.id === process.request.productId);
  if (!product) {
    throw new Error('Producto no encontrado para ajustar inventario.');
  }
  const newStock = Number(process.inventoryCheck.physicalStockFound);
  const prevStock = product.systemStock;
  const diff = newStock - prevStock;
  const owner = (authorizedBy || '').trim() || 'Propietario JDROID';
  const note = (reason || '').trim() || 'Ajuste autorizado tras verificación física en bodega.';

  const updatedProducts = products.map((p) =>
    p.id === product.id ? { ...p, systemStock: newStock, physicalStock: newStock } : p
  );

  const adjustmentRecord = {
    id: generateId('ADJ'),
    processId: process.id,
    sku: product.sku,
    productName: product.name,
    previousSystemStock: prevStock,
    newSystemStock: newStock,
    difference: diff,
    authorizedBy: owner,
    notes: note,
    timestamp: nowIso(),
  };

  let nextTrace = appendTrace(process, {
    activityNumber: 5,
    activityName: BPM_ACTIVITIES[5].name,
    lane: 'PROPIETARIOS',
    decision: 'Autorización de ajuste',
    outcome: 'Autorizado',
    detail: `${owner} autoriza ajuste de ${prevStock} u. a ${newStock} u. (${diff >= 0 ? `+${diff}` : diff}).`,
  });

  nextTrace = [
    ...nextTrace,
    {
      timestamp: nowIso(),
      activityNumber: 6,
      activityName: BPM_ACTIVITIES[6].name,
      lane: 'SIG',
      decision: 'Sincronización de inventario',
      outcome: 'Actualizado',
      detail: `Registro de ${product.sku} actualizado a ${newStock} u. en el SIG.`,
    },
    {
      timestamp: nowIso(),
      activityNumber: 3,
      activityName: BPM_ACTIVITIES[3].name,
      lane: 'SIG',
      decision: 'Decisión 1 (Re-consulta): ¿Stock suficiente?',
      outcome: 'Sí',
      detail: `Re-consulta post-ajuste: ${newStock} u. disponibles para ${process.request.quantity} u. solicitadas.`,
    },
  ];

  const nextProcess = {
    ...process,
    updatedAt: nowIso(),
    currentStage: '03',
    currentActivity: 8,
    activeLane: 'VENTAS',
    inventoryCheck: {
      ...process.inventoryCheck,
      systemStockSnapshot: newStock,
      adjustmentAuthorized: true,
      authorizedBy: owner,
      adjustmentReason: note,
    },
    trace: nextTrace,
  };

  return { process: nextProcess, products: updatedProducts, adjustmentRecord };
}

/**
 * Actividad 7 -> Evento final: Solicitud cerrada por falta de existencias
 */
export function closeWithoutStock(process, { notes }) {
  const nextTrace = appendTrace(process, {
    activityNumber: 7,
    activityName: BPM_ACTIVITIES[7].name,
    lane: 'VENTAS',
    decision: 'Evento de finalización',
    outcome: BPM_END_EVENTS.SOLICITUD_SIN_EXISTENCIAS.label,
    detail: (notes || '').trim() || 'Se informa al cliente que no existen unidades disponibles.',
  });

  return {
    ...process,
    updatedAt: nowIso(),
    currentStage: '02',
    currentActivity: 7,
    activeLane: 'VENTAS',
    status: 'FINALIZADO',
    endEvent: 'SOLICITUD_SIN_EXISTENCIAS',
    trace: nextTrace,
  };
}

/**
 * Actividad 8 + Decisión 3 (¿Acepta la compra?)
 */
export function confirmOrderAcceptance(process, { accepted, declineReason }) {
  if (!accepted) {
    const nextTrace = appendTrace(process, {
      activityNumber: 8,
      activityName: BPM_ACTIVITIES[8].name,
      lane: 'VENTAS',
      decision: 'Decisión 3: ¿Acepta la compra?',
      outcome: 'No — Compra cancelada',
      detail: (declineReason || '').trim() || 'El cliente no acepta el precio o características del producto.',
    });

    return {
      ...process,
      updatedAt: nowIso(),
      currentStage: '03',
      currentActivity: 8,
      activeLane: 'VENTAS',
      status: 'FINALIZADO',
      endEvent: 'COMPRA_CANCELADA',
      payment: { ...process.payment, acceptedByCustomer: false },
      trace: nextTrace,
    };
  }

  const nextTrace = appendTrace(process, {
    activityNumber: 8,
    activityName: BPM_ACTIVITIES[8].name,
    lane: 'VENTAS',
    decision: 'Decisión 3: ¿Acepta la compra?',
    outcome: 'Sí',
    detail: `Pedido confirmado por $${process.request.totalAmount.toFixed(2)}.`,
  });

  return {
    ...process,
    updatedAt: nowIso(),
    currentStage: '03',
    currentActivity: 9,
    activeLane: 'VENTAS',
    payment: { ...process.payment, acceptedByCustomer: true },
    trace: nextTrace,
  };
}

/**
 * Actividades 9, 10 / 11 + Decisión 4 (¿Forma de pago?) + Compuerta de unificación
 */
export function submitPaymentDetails(process, paymentPayload) {
  const method = paymentPayload.method === 'TRANSFERENCIA' ? 'TRANSFERENCIA' : 'EFECTIVO';
  const total = process.request.totalAmount;
  const cashReceived = Number(paymentPayload.cashReceived || 0);
  const changeAmount = method === 'EFECTIVO' ? Number((cashReceived - total).toFixed(2)) : 0;
  const transferBank = (paymentPayload.transferBank || '').trim();
  const transferReference = (paymentPayload.transferReference || '').trim();
  const transferVerified = Boolean(paymentPayload.transferVerified);

  let nextTrace = appendTrace(process, {
    activityNumber: 9,
    activityName: BPM_ACTIVITIES[9].name,
    lane: 'VENTAS',
    decision: 'Decisión 4: ¿Forma de pago?',
    outcome: method === 'EFECTIVO' ? 'Efectivo' : 'Transferencia',
    detail: `Forma de pago seleccionada: ${method === 'EFECTIVO' ? 'Efectivo' : 'Transferencia bancaria'}.`,
  });

  if (method === 'EFECTIVO') {
    nextTrace = [
      ...nextTrace,
      {
        timestamp: nowIso(),
        activityNumber: 10,
        activityName: BPM_ACTIVITIES[10].name,
        lane: 'VENTAS',
        decision: 'Compuerta de unificación',
        outcome: 'Efectivo recibido',
        detail: `Monto recibido: $${cashReceived.toFixed(2)} | Total pedido: $${total.toFixed(2)}.`,
      },
    ];
  } else {
    nextTrace = [
      ...nextTrace,
      {
        timestamp: nowIso(),
        activityNumber: 11,
        activityName: BPM_ACTIVITIES[11].name,
        lane: 'VENTAS',
        decision: 'Compuerta de unificación',
        outcome: transferVerified ? 'Transferencia verificada' : 'Transferencia pendiente de confirmación',
        detail: `Banco: ${transferBank || 'No especificado'} | Ref: ${transferReference || 'Sin referencia'}.`,
      },
    ];
  }

  return {
    ...process,
    updatedAt: nowIso(),
    currentStage: '04',
    currentActivity: 12,
    activeLane: 'SIG',
    payment: {
      ...process.payment,
      acceptedByCustomer: true,
      method,
      cashReceived,
      changeAmount,
      transferBank,
      transferReference,
      transferVerified,
    },
    trace: nextTrace,
  };
}

/**
 * Actividades 12, 13 (si falla) o 15 y 16 (si válida) + Decisión 5 (¿Venta válida?)
 */
export function validateSaleTransaction(process, products, receiptNumberOrProvider, options = {}) {
  const product = products.find((p) => p.id === process.request.productId);
  const reasons = [];

  if (!process.request.customerName || process.request.customerName.trim().length < 2) {
    reasons.push('Los datos del cliente son inválidos o están incompletos.');
  }
  if (!validateEcuadorIdDoc(process.request.customerIdDoc)) {
    reasons.push('La cédula (10 dígitos) o RUC (13 dígitos) del cliente tiene un formato inválido.');
  }
  if (!product) {
    reasons.push('El producto seleccionado no existe en el catálogo.');
  } else if (product.systemStock < process.request.quantity) {
    reasons.push(
      `Stock insuficiente al validar: sistema tiene ${product.systemStock} u. y se requieren ${process.request.quantity} u.`
    );
  }

  if (process.payment.method === 'EFECTIVO') {
    if (
      Number.isNaN(process.payment.cashReceived) ||
      process.payment.cashReceived < process.request.totalAmount
    ) {
      reasons.push(
        `Efectivo insuficiente: recibido $${Number(process.payment.cashReceived || 0).toFixed(2)} frente a un total de $${process.request.totalAmount.toFixed(2)}.`
      );
    }
  } else if (process.payment.method === 'TRANSFERENCIA') {
    if (!process.payment.transferBank) {
      reasons.push('Debe indicar la entidad bancaria de la transferencia.');
    }
    if (!process.payment.transferReference || process.payment.transferReference.trim().length < 4) {
      reasons.push('El número de referencia bancaria debe tener al menos 4 caracteres.');
    }
    if (!process.payment.transferVerified) {
      reasons.push('La transferencia bancaria aún no ha sido confirmada como acreditada.');
    }
  }

  if (options.forceRejectionReason) {
    reasons.push(options.forceRejectionReason);
  }

  const isValid = reasons.length === 0;

  let nextTrace = appendTrace(process, {
    activityNumber: 12,
    activityName: BPM_ACTIVITIES[12].name,
    lane: 'SIG',
    decision: 'Decisión 5: ¿Venta válida?',
    outcome: isValid ? 'Sí' : 'No',
    detail: isValid
      ? 'Pedido, existencias y pago verificados sin inconsistencias.'
      : `Inconsistencias detectadas: ${reasons.join(' ')}`,
  });

  if (!isValid) {
    nextTrace = [
      ...nextTrace,
      {
        timestamp: nowIso(),
        activityNumber: 13,
        activityName: BPM_ACTIVITIES[13].name,
        lane: 'SIG',
        decision: 'Ruta alternativa: Validación incorrecta',
        outcome: 'Rechazo mostrado',
        detail: reasons.join(' | '),
      },
    ];

    return {
      process: {
        ...process,
        updatedAt: nowIso(),
        currentStage: '04',
        currentActivity: 14,
        activeLane: 'VENTAS',
        validation: {
          ...process.validation,
          isValid: false,
          rejectionReasons: reasons,
        },
        trace: nextTrace,
      },
      saleRecord: null,
    };
  }

  const receiptNumber =
    typeof receiptNumberOrProvider === 'function'
      ? receiptNumberOrProvider()
      : receiptNumberOrProvider;
  const breakdown = computeEcuadorIvaBreakdown(process.request.totalAmount, 0.15);
  const saleId = generateId('VTA');
  const paymentDetail =
    process.payment.method === 'EFECTIVO'
      ? `Efectivo recibido: $${process.payment.cashReceived.toFixed(2)} | Cambio: $${Math.max(0, process.payment.changeAmount).toFixed(2)}`
      : `${process.payment.transferBank} · Ref. ${process.payment.transferReference} (Verificada)`;

  const saleRecord = {
    id: saleId,
    receiptNumber,
    processId: process.id,
    processCode: process.code,
    date: nowIso(),
    customer: {
      name: process.request.customerName,
      idDoc: process.request.customerIdDoc,
      phone: process.request.customerPhone || 'No registrado',
    },
    items: [
      {
        productId: process.request.productId,
        sku: process.request.productSku,
        name: process.request.productName,
        quantity: process.request.quantity,
        unitPrice: process.request.unitPrice,
        lineTotal: process.request.totalAmount,
      },
    ],
    ...breakdown,
    paymentMethod: process.payment.method,
    paymentDetail,
    deliveredAt: null,
  };

  nextTrace = [
    ...nextTrace,
    {
      timestamp: nowIso(),
      activityNumber: 15,
      activityName: BPM_ACTIVITIES[15].name,
      lane: 'SIG',
      decision: 'Registro transaccional',
      outcome: 'Registrado',
      detail: `Venta ${saleId} y pago (${process.payment.method}) registrados en el SIG.`,
    },
    {
      timestamp: nowIso(),
      activityNumber: 16,
      activityName: BPM_ACTIVITIES[16].name,
      lane: 'SIG',
      decision: 'Facturación',
      outcome: receiptNumber,
      detail: `Comprobante ${receiptNumber} emitido correctamente.`,
    },
  ];

  return {
    process: {
      ...process,
      updatedAt: nowIso(),
      currentStage: '05',
      currentActivity: 17,
      activeLane: 'SIG',
      validation: {
        ...process.validation,
        isValid: true,
        rejectionReasons: [],
      },
      saleId,
      receiptNumber,
      trace: nextTrace,
    },
    saleRecord,
  };
}

/**
 * Actividad 14 + Decisión 6 (¿Desea reintentar?)
 */
export function resolveValidationRejection(process, { retry, customerName, customerIdDoc, customerPhone }) {
  if (!retry) {
    const nextTrace = appendTrace(process, {
      activityNumber: 14,
      activityName: BPM_ACTIVITIES[14].name,
      lane: 'VENTAS',
      decision: 'Decisión 6: ¿Desea reintentar?',
      outcome: 'No — Operación cancelada',
      detail: 'No se resuelven los inconvenientes de validación o pago. Operación finalizada.',
    });

    return {
      ...process,
      updatedAt: nowIso(),
      currentStage: '04',
      currentActivity: 14,
      activeLane: 'VENTAS',
      status: 'FINALIZADO',
      endEvent: 'OPERACION_CANCELADA',
      trace: nextTrace,
    };
  }

  const nextName = (customerName ?? process.request.customerName).trim() || 'Consumidor Final';
  const nextDoc = (customerIdDoc ?? process.request.customerIdDoc).trim() || '9999999999';
  const nextPhone = (customerPhone ?? process.request.customerPhone).trim();

  const nextTrace = appendTrace(process, {
    activityNumber: 14,
    activityName: BPM_ACTIVITIES[14].name,
    lane: 'VENTAS',
    decision: 'Decisión 6: ¿Desea reintentar?',
    outcome: 'Sí — Regresa a gestión de pago',
    detail: `Datos revisados para ${nextName}. Se reintenta el cobro y validación.`,
  });

  return {
    ...process,
    updatedAt: nowIso(),
    currentStage: '03',
    currentActivity: 9,
    activeLane: 'VENTAS',
    request: {
      ...process.request,
      customerName: nextName,
      customerIdDoc: nextDoc,
      customerPhone: nextPhone,
    },
    validation: {
      ...process.validation,
      rejectionReasons: [],
      retryCount: process.validation.retryCount + 1,
    },
    trace: nextTrace,
  };
}

/**
 * Actividades 17 (SIG) y 18 (Ventas) -> Evento final: Venta completada
 */
export function completeDeliveryAndUpdateStock(process, products, sales) {
  const product = products.find((p) => p.id === process.request.productId);
  if (!product || product.systemStock < process.request.quantity) {
    throw new Error('No hay existencias suficientes para descontar del inventario.');
  }

  const updatedProducts = products.map((p) => {
    if (p.id !== product.id) return p;
    const nextSystem = Math.max(0, p.systemStock - process.request.quantity);
    const nextPhysical = Math.max(0, p.physicalStock - process.request.quantity);
    return { ...p, systemStock: nextSystem, physicalStock: nextPhysical };
  });

  const deliveredTs = nowIso();
  const updatedSales = sales.map((s) =>
    s.id === process.saleId ? { ...s, deliveredAt: deliveredTs } : s
  );

  let nextTrace = appendTrace(process, {
    activityNumber: 17,
    activityName: BPM_ACTIVITIES[17].name,
    lane: 'SIG',
    decision: 'Actualización de inventario',
    outcome: `-${process.request.quantity} u.`,
    detail: `Stock de ${product.sku} actualizado de ${product.systemStock} u. a ${product.systemStock - process.request.quantity} u.`,
  });

  nextTrace = [
    ...nextTrace,
    {
      timestamp: deliveredTs,
      activityNumber: 18,
      activityName: BPM_ACTIVITIES[18].name,
      lane: 'VENTAS',
      decision: 'Evento de finalización',
      outcome: BPM_END_EVENTS.VENTA_COMPLETADA.label,
      detail: `Producto y comprobante ${process.receiptNumber} entregados a ${process.request.customerName}.`,
    },
  ];

  const nextProcess = {
    ...process,
    updatedAt: deliveredTs,
    currentStage: '05',
    currentActivity: 18,
    activeLane: 'VENTAS',
    status: 'FINALIZADO',
    endEvent: 'VENTA_COMPLETADA',
    trace: nextTrace,
  };

  return {
    process: nextProcess,
    products: updatedProducts,
    sales: updatedSales,
  };
}
