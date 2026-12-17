import React, { useMemo } from 'react';
import { computeDashboardMetrics } from '../../services/analyticsService.js';
import { formatCurrency } from '../../services/formatters.js';

export function DashboardView({ products, sales, processes, adjustments, onNavigate, onOpenReceipt }) {
  const metrics = useMemo(
    () => computeDashboardMetrics(products, sales, processes),
    [products, sales, processes]
  );

  return (
    <div className="stack-lg">
      <div className="grid-4">
        <div className="kpi-card accent-red">
          <div className="kpi-label">Ingresos por ventas</div>
          <div className="kpi-value">{formatCurrency(metrics.totalRevenue)}</div>
          <div className="kpi-meta">{sales.length} comprobantes emitidos</div>
        </div>

        <div className="kpi-card accent-green">
          <div className="kpi-label">Efectivo vs Transferencia</div>
          <div className="kpi-value">{formatCurrency(metrics.cashRevenue)}</div>
          <div className="kpi-meta">
            Efectivo ({metrics.cashCount}) · Transferencia: {formatCurrency(metrics.transferRevenue)} ({metrics.transferCount})
          </div>
        </div>

        <div className="kpi-card accent-amber">
          <div className="kpi-label">Valorización de inventario</div>
          <div className="kpi-value">{formatCurrency(metrics.inventoryValue)}</div>
          <div className="kpi-meta">
            {metrics.totalUnits} u. en sistema · {metrics.lowStockProducts.length} alertas de stock
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Efectividad del flujo BPM</div>
          <div className="kpi-value">{metrics.conversionRate}%</div>
          <div className="kpi-meta">
            {metrics.completedSalesCount} de {metrics.finishedCount} procesos finalizados en venta
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card stack-md">
          <div className="card-header" style={{ marginBottom: 0 }}>
            <div>
              <h2 className="card-title">Productos con mayor demanda</h2>
              <p className="card-subtitle">Soporte gerencial para planificación de compras en Pacayacu</p>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onNavigate('sales')}
            >
              Ver ventas
            </button>
          </div>

          {metrics.topProducts.length === 0 ? (
            <p className="form-helper">Aún no existen ventas registradas.</p>
          ) : (
            <div className="stack-md">
              {metrics.topProducts.map((item) => (
                <div key={item.sku}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '0.86rem',
                      marginBottom: '0.3rem',
                    }}
                  >
                    <span>
                      <code>{item.sku}</code> · {item.name}
                    </span>
                    <strong>
                      {item.units} u. ({formatCurrency(item.revenue)})
                    </strong>
                  </div>
                  <div className="bar-track">
                    <div
                      className="bar-fill"
                      style={{ width: `${Math.round((item.units / metrics.maxUnits) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card stack-md">
          <div className="card-header" style={{ marginBottom: 0 }}>
            <div>
              <h2 className="card-title">Eventos de finalización BPM</h2>
              <p className="card-subtitle">Distribución de cierres exitosos y rutas alternativas</p>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onNavigate('audit')}
            >
              Ver trazabilidad
            </button>
          </div>

          <div className="stack-md">
            {metrics.endCounts.map((ev) => {
              const pct =
                metrics.finishedCount > 0
                  ? Math.round((ev.count / metrics.finishedCount) * 100)
                  : 0;
              return (
                <div key={ev.id}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      fontSize: '0.85rem',
                      marginBottom: '0.3rem',
                    }}
                  >
                    <span className={`badge badge-${ev.tone}`}>{ev.label}</span>
                    <strong>
                      {ev.count} ({pct}%)
                    </strong>
                  </div>
                  <div className="bar-track">
                    <div className="bar-fill dark" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card stack-md">
          <div className="card-header" style={{ marginBottom: 0 }}>
            <div>
              <h2 className="card-title">Alertas de stock y diferencias físicas</h2>
              <p className="card-subtitle">
                Productos bajo mínimo o con discrepancia sistema vs bodega ({adjustments.length} ajustes históricos)
              </p>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onNavigate('inventory')}
            >
              Gestionar inventario
            </button>
          </div>

          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>SKU</th>
                  <th>Producto</th>
                  <th>Stock SIG</th>
                  <th>Físico real</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {metrics.lowStockProducts.map((p) => {
                  const hasDiff = p.systemStock !== p.physicalStock;
                  return (
                    <tr key={p.id}>
                      <td><code>{p.sku}</code></td>
                      <td>{p.name}</td>
                      <td><strong>{p.systemStock}</strong></td>
                      <td>{p.physicalStock}</td>
                      <td>
                        {p.systemStock === 0 ? (
                          <span className="badge badge-danger">Agotado</span>
                        ) : hasDiff ? (
                          <span className="badge badge-warning">Diferencia física</span>
                        ) : (
                          <span className="badge badge-warning">Stock bajo (mín. {p.minStock})</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card stack-md">
          <div className="card-header" style={{ marginBottom: 0 }}>
            <div>
              <h2 className="card-title">Últimas ventas confirmadas</h2>
              <p className="card-subtitle">Comprobantes recientes generados por el SIG</p>
            </div>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Comprobante</th>
                  <th>Cliente</th>
                  <th>Pago</th>
                  <th>Total</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {sales.slice(0, 5).map((sale) => (
                  <tr key={sale.id}>
                    <td><code>{sale.receiptNumber}</code></td>
                    <td>{sale.customer.name}</td>
                    <td>
                      <span className="badge badge-neutral">{sale.paymentMethod}</span>
                    </td>
                    <td><strong>{formatCurrency(sale.total)}</strong></td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => onOpenReceipt(sale)}
                      >
                        Ver
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
