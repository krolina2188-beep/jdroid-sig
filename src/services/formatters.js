export function formatCurrency(amount) {
  const num = Number(amount || 0);
  return new Intl.NumberFormat('es-EC', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

export function formatDateTime(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('es-EC', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(date);
}

export function formatDate(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('es-EC', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  }).format(date);
}

export function generateId(prefix = 'ID') {
  const rand = Math.random().toString(36).slice(2, 7).toUpperCase();
  const time = Date.now().toString(36).toUpperCase();
  return `${prefix}-${time}-${rand}`;
}

export function computeEcuadorIvaBreakdown(totalAmount, ivaRate = 0.15) {
  const total = Number(totalAmount || 0);
  const subtotal = Number((total / (1 + ivaRate)).toFixed(2));
  const ivaAmount = Number((total - subtotal).toFixed(2));
  return { subtotal, ivaRate, ivaAmount, total: Number(total.toFixed(2)) };
}

export function validateEcuadorIdDoc(doc) {
  const clean = String(doc || '').trim();
  return /^\d{10}$/.test(clean) || /^\d{13}$/.test(clean);
}
