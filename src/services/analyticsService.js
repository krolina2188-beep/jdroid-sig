import { BPM_END_EVENTS } from './bpmEngine.js';

export function computeDashboardMetrics(products, sales, processes) {
  const totalRevenue = sales.reduce((acc, s) => acc + Number(s.total || 0), 0);
  const cashSales = sales.filter((s) => s.paymentMethod === 'EFECTIVO');
  const transferSales = sales.filter((s) => s.paymentMethod === 'TRANSFERENCIA');
  const cashRevenue = cashSales.reduce((acc, s) => acc + Number(s.total || 0), 0);
  const transferRevenue = transferSales.reduce((acc, s) => acc + Number(s.total || 0), 0);

  const totalUnits = products.reduce((acc, p) => acc + Number(p.systemStock || 0), 0);
  const inventoryValue = products.reduce(
    (acc, p) => acc + Number(p.price || 0) * Number(p.systemStock || 0),
    0
  );
  const lowStockProducts = products.filter((p) => p.systemStock <= p.minStock);
  const discrepancyProducts = products.filter((p) => p.systemStock !== p.physicalStock);

  const finishedProcesses = processes.filter((p) => p.status === 'FINALIZADO');
  const completedSalesCount = finishedProcesses.filter(
    (p) => p.endEvent === 'VENTA_COMPLETADA'
  ).length;
  const conversionRate =
    finishedProcesses.length > 0
      ? Math.round((completedSalesCount / finishedProcesses.length) * 100)
      : 0;

  const demandMap = new Map();
  sales.forEach((sale) => {
    sale.items.forEach((item) => {
      const prev = demandMap.get(item.sku) || {
        sku: item.sku,
        name: item.name,
        units: 0,
        revenue: 0,
      };
      prev.units += item.quantity;
      prev.revenue += item.lineTotal;
      demandMap.set(item.sku, prev);
    });
  });
  const topProducts = [...demandMap.values()].sort((a, b) => b.units - a.units).slice(0, 5);
  const maxUnits = topProducts[0]?.units || 1;

  const endCounts = Object.keys(BPM_END_EVENTS).map((key) => ({
    ...BPM_END_EVENTS[key],
    count: finishedProcesses.filter((p) => p.endEvent === key).length,
  }));

  return {
    totalRevenue: Number(totalRevenue.toFixed(2)),
    cashRevenue: Number(cashRevenue.toFixed(2)),
    transferRevenue: Number(transferRevenue.toFixed(2)),
    cashCount: cashSales.length,
    transferCount: transferSales.length,
    totalUnits,
    inventoryValue: Number(inventoryValue.toFixed(2)),
    lowStockProducts,
    discrepancyProducts,
    finishedCount: finishedProcesses.length,
    completedSalesCount,
    conversionRate,
    topProducts,
    maxUnits,
    endCounts,
  };
}
