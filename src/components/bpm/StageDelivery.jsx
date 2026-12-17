import React from 'react';
import { formatCurrency } from '../../services/formatters.js';

export function StageDelivery({ process, sale, onCompleteDelivery, onOpenReceipt }) {
  return (
    <div className="card lane-card-sig stack-md">
      <div className="card-header" style={{ marginBottom: 0 }}>
        <div>
          <span className="badge lane-badge-sig">Carril 3: SIG → Carril 1: Personal de ventas</span>
          <h2 className="card-title" style={{ marginTop: '0.45rem' }}>
            Etapa 05 · Actualización de inventario y entrega del producto
          </h2>
          <p className="card-subtitle">
            Actividades 17 y 18 · Evento de finalización: <strong>Venta completada</strong>
          </p>
        </div>
      </div>

      <div className="alert alert-success">
        <strong>Validación exitosa (Act. 15 y 16 completadas):</strong> La venta fue registrada y se emitió el
        comprobante <strong>{process.receiptNumber}</strong> por un total de{' '}
        <strong>{formatCurrency(process.request.totalAmount)}</strong>.
      </div>

      {sale && (
        <div
          style={{
            padding: '0.9rem',
            borderRadius: 'var(--radius-md)',
            background: 'var(--bg-muted)',
            border: '1px solid var(--border-color)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '1rem',
            flexWrap: 'wrap',
          }}
        >
          <div>
            <div>
              <strong>Comprobante emitido:</strong> <code>{sale.receiptNumber}</code>
            </div>
            <div className="form-helper">
              Cliente: {sale.customer.name} ({sale.customer.idDoc}) · {sale.paymentMethod} ({sale.paymentDetail})
            </div>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onOpenReceipt(sale)}
          >
            Ver / Imprimir comprobante
          </button>
        </div>
      )}

      <div className="alert alert-info">
        Al confirmar este paso final, el <strong>SIG (Act. 17)</strong> descontará{' '}
        <strong>{process.request.quantity} u.</strong> de <code>{process.request.productSku}</code> del inventario y el{' '}
        <strong>Personal de ventas (Act. 18)</strong> registrará la entrega física del producto al cliente.
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button type="button" className="btn btn-success" onClick={onCompleteDelivery}>
          Descontar existencias (Act. 17) y entregar producto (Act. 18)
        </button>
      </div>
    </div>
  );
}
