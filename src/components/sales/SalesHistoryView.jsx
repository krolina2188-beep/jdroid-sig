import React, { useMemo, useState } from 'react';
import { BPM_END_EVENTS } from '../../services/bpmEngine.js';
import { formatCurrency, formatDateTime } from '../../services/formatters.js';

export function SalesHistoryView({ sales, processes, onOpenReceipt, onInspectProcess }) {
  const [search, setSearch] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('TODOS');
  const [endEventFilter, setEndEventFilter] = useState('TODOS');

  const filteredSales = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sales.filter((s) => {
      const matchMethod = paymentFilter === 'TODOS' || s.paymentMethod === paymentFilter;
      const matchText =
        !q ||
        s.receiptNumber.toLowerCase().includes(q) ||
        s.customer.name.toLowerCase().includes(q) ||
        s.customer.idDoc.toLowerCase().includes(q) ||
        s.items.some((i) => i.name.toLowerCase().includes(q) || i.sku.toLowerCase().includes(q));
      return matchMethod && matchText;
    });
  }, [sales, search, paymentFilter]);

  const alternativeClosures = useMemo(() => {
    return processes.filter((p) => {
      if (p.status !== 'FINALIZADO' || p.endEvent === 'VENTA_COMPLETADA') return false;
      return endEventFilter === 'TODOS' || p.endEvent === endEventFilter;
    });
  }, [processes, endEventFilter]);

  return (
    <div className="stack-lg">
      <div className="card stack-md">
        <div className="card-header" style={{ marginBottom: 0 }}>
          <div>
            <h2 className="card-title">Registro de ventas y comprobantes emitidos</h2>
            <p className="card-subtitle">
              Ventas validadas por el SIG con comprobante emitido y actualización de inventario
            </p>
          </div>
        </div>

        <div className="filter-toolbar">
          <input
            type="search"
            className="form-input search-box"
            placeholder="Buscar por comprobante, cliente, cédula o producto..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="form-select"
            style={{ width: 'auto', minWidth: '180px' }}
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value)}
          >
            <option value="TODOS">Todas las formas de pago</option>
            <option value="EFECTIVO">Solo Efectivo</option>
            <option value="TRANSFERENCIA">Solo Transferencia</option>
          </select>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Comprobante</th>
                <th>Fecha</th>
                <th>Cliente</th>
                <th>Producto(s)</th>
                <th>Pago</th>
                <th>Total</th>
                <th>Estado</th>
                <th>Acción</th>
              </tr>
            </thead>
            <tbody>
              {filteredSales.length === 0 ? (
                <tr>
                  <td colSpan="8" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                    No existen ventas registradas con ese filtro.
                  </td>
                </tr>
              ) : (
                filteredSales.map((sale) => (
                  <tr key={sale.id}>
                    <td><code>{sale.receiptNumber}</code></td>
                    <td style={{ whiteSpace: 'nowrap' }}>{formatDateTime(sale.date)}</td>
                    <td>
                      <strong>{sale.customer.name}</strong>
                      <div className="form-helper">{sale.customer.idDoc}</div>
                    </td>
                    <td>
                      {sale.items.map((item) => (
                        <div key={item.sku}>
                          <code>{item.sku}</code> · {item.name} × {item.quantity}
                        </div>
                      ))}
                    </td>
                    <td>
                      <span className="badge badge-neutral">{sale.paymentMethod}</span>
                      <div className="form-helper">{sale.paymentDetail}</div>
                    </td>
                    <td><strong>{formatCurrency(sale.total)}</strong></td>
                    <td>
                      {sale.deliveredAt ? (
                        <span className="badge badge-success">Entregada</span>
                      ) : (
                        <span className="badge badge-warning">Por entregar</span>
                      )}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => onOpenReceipt(sale)}
                      >
                        Comprobante
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card stack-md">
        <div className="card-header" style={{ marginBottom: 0 }}>
          <div>
            <h2 className="card-title">Solicitudes cerradas por rutas alternativas BPM</h2>
            <p className="card-subtitle">
              Trazabilidad de no-ventas: falta de existencias, compra cancelada u operación cancelada
            </p>
          </div>
          <select
            className="form-select"
            style={{ width: 'auto', minWidth: '240px' }}
            value={endEventFilter}
            onChange={(e) => setEndEventFilter(e.target.value)}
          >
            <option value="TODOS">Todos los cierres alternativos</option>
            <option value="SOLICITUD_SIN_EXISTENCIAS">Solicitud cerrada por falta de existencias</option>
            <option value="COMPRA_CANCELADA">Compra cancelada</option>
            <option value="OPERACION_CANCELADA">Operación cancelada</option>
          </select>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Solicitud</th>
                <th>Fecha cierre</th>
                <th>Cliente</th>
                <th>Producto</th>
                <th>Evento final BPM</th>
                <th>Acción</th>
              </tr>
            </thead>
            <tbody>
              {alternativeClosures.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                    No hay cierres alternativos bajo este filtro.
                  </td>
                </tr>
              ) : (
                alternativeClosures.map((proc) => {
                  const endMeta = BPM_END_EVENTS[proc.endEvent];
                  return (
                    <tr key={proc.id}>
                      <td><code>{proc.code}</code></td>
                      <td style={{ whiteSpace: 'nowrap' }}>{formatDateTime(proc.updatedAt)}</td>
                      <td>{proc.request.customerName}</td>
                      <td>
                        <code>{proc.request.productSku}</code> · {proc.request.productName} ×{' '}
                        {proc.request.quantity}
                      </td>
                      <td>
                        <span className={`badge badge-${endMeta?.tone || 'neutral'}`}>
                          {endMeta?.label || proc.endEvent}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => onInspectProcess(proc.id)}
                        >
                          Ver detalle BPM
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
