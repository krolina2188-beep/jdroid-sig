import {
  INITIAL_PRODUCTS,
  INITIAL_SALES,
  INITIAL_PROCESSES,
  INITIAL_ADJUSTMENTS,
} from '../data/seedData.js';

const KEYS = {
  PRODUCTS: 'jdroid_sig_v1_products',
  SALES: 'jdroid_sig_v1_sales',
  PROCESSES: 'jdroid_sig_v1_processes',
  ADJUSTMENTS: 'jdroid_sig_v1_adjustments',
  RECEIPT_SEQ: 'jdroid_sig_v1_receipt_seq',
  PROCESS_SEQ: 'jdroid_sig_v1_process_seq',
};

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function safeRead(key, fallback) {
  if (typeof window === 'undefined' || !window.localStorage) {
    return clone(fallback);
  }
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) {
      window.localStorage.setItem(key, JSON.stringify(fallback));
      return clone(fallback);
    }
    return JSON.parse(raw);
  } catch {
    return clone(fallback);
  }
}

function safeWrite(key, value) {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignorar error de cuota si el almacenamiento está restringido
  }
}

function normalizeProcessRecord(proc) {
  if (!proc || typeof proc !== 'object') return proc;
  const act = Number(proc.currentActivity);
  let stage = proc.currentStage;
  let lane = proc.activeLane ? String(proc.activeLane).toUpperCase() : 'VENTAS';

  if (act >= 1 && act <= 3) {
    stage = '01';
    lane = act === 3 ? 'SIG' : 'VENTAS';
  } else if (act >= 4 && act <= 7) {
    stage = '02';
    lane = act === 6 ? 'SIG' : act === 7 ? 'VENTAS' : 'PROPIETARIOS';
  } else if (act >= 8 && act <= 11) {
    stage = '03';
    lane = 'VENTAS';
  } else if (act >= 12 && act <= 16) {
    stage = '04';
    lane = act === 14 ? 'VENTAS' : 'SIG';
  } else if (act >= 17 && act <= 18) {
    stage = '05';
    lane = act === 17 ? 'SIG' : 'VENTAS';
  }

  return {
    ...proc,
    currentActivity: Number.isFinite(act) ? act : 1,
    currentStage: stage || '01',
    activeLane: lane,
  };
}

export function loadAllState() {
  const rawProcesses = safeRead(KEYS.PROCESSES, INITIAL_PROCESSES);
  return {
    products: safeRead(KEYS.PRODUCTS, INITIAL_PRODUCTS),
    sales: safeRead(KEYS.SALES, INITIAL_SALES),
    processes: Array.isArray(rawProcesses) ? rawProcesses.map(normalizeProcessRecord) : clone(INITIAL_PROCESSES),
    adjustments: safeRead(KEYS.ADJUSTMENTS, INITIAL_ADJUSTMENTS),
  };
}

export function saveProducts(products) {
  safeWrite(KEYS.PRODUCTS, products);
}

export function saveSales(sales) {
  safeWrite(KEYS.SALES, sales);
}

export function saveProcesses(processes) {
  safeWrite(KEYS.PROCESSES, processes);
}

export function saveAdjustments(adjustments) {
  safeWrite(KEYS.ADJUSTMENTS, adjustments);
}

export function nextProcessCode(existingProcesses = []) {
  const defaultNext = Math.max(6, existingProcesses.length) + 1;
  const currentSeq = Number(safeRead(KEYS.PROCESS_SEQ, defaultNext - 1));
  const next = Math.max(currentSeq + 1, existingProcesses.length + 1);
  safeWrite(KEYS.PROCESS_SEQ, next);
  return `SOL-2026-${String(next).padStart(3, '0')}`;
}

export function nextReceiptNumber(existingSales = []) {
  const currentSeq = Number(safeRead(KEYS.RECEIPT_SEQ, 100 + existingSales.length));
  const next = currentSeq + 1;
  safeWrite(KEYS.RECEIPT_SEQ, next);
  return `JD-001-${String(next).padStart(6, '0')}`;
}

export function resetDemoData() {
  const fresh = {
    products: clone(INITIAL_PRODUCTS),
    sales: clone(INITIAL_SALES),
    processes: clone(INITIAL_PROCESSES),
    adjustments: clone(INITIAL_ADJUSTMENTS),
  };
  saveProducts(fresh.products);
  saveSales(fresh.sales);
  saveProcesses(fresh.processes);
  saveAdjustments(fresh.adjustments);
  safeWrite(KEYS.RECEIPT_SEQ, 104);
  safeWrite(KEYS.PROCESS_SEQ, 6);
  return fresh;
}
