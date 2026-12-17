import React, { useState } from 'react';
import { formatCurrency } from '../../services/formatters.js';

export function StageValidation({
  process,
  onRunValidation,
  onResolveRejection,
}) {
  const [customerName, setCustomerName] = useState(process.request.customerName);
  const [customerIdDoc, setCustomerIdDoc] = useState(process.request.customerIdDoc);
  const [customerPhone, setCustomerPhone] = useState(process.request.customerPhone || '');

  const act = process.currentActivity;

  return (
    <div
      className={`card stack-md ${
        act === 14 ? 'lane-card-ventas' : 'lane-card-sig'
      }`}
    >
      <div className="card-header" style={{ marginBottom: 0 }}>
        <div>
          <span
            className={`badge ${
              act === 14 ? 'lane-badge-ventas' : 'lane-badge-sig'
            }`}
          >
            {act === 14
              ? 'Carril 1: Personal de ventas (Revisión y corrección)'
              : 'Carril 3: Sistema de Información Gerencial (SIG)'}
          </span>
          <h2 className="card-title" style={{ marginTop: '0.45rem' }}>
            Etapa 04 · Validación integral de pedido, existencias, pago y facturación
          </h2>
          <p className="card-subtitle">
            {act === 12
              ? 'Actividad 12 · Decisión 5: ¿Venta válida? · Actividades 15 y 16 (Registro y Comprobante)'
              : 'Actividades 13 y 14 · Decisión 6: ¿Desea reintentar?'}
          </p>
        </div>
      </div>

      {act === 12 && (
        <div className="stack-md">
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
              gap: '0.8rem',
              padding: '0.9rem',
              borderRadius: 'var(--radius-md)',
              background: 'var(--bg-muted)',
              border: '1px solid var(--border-color)',
            }}
          >
            <div>
              <div className="form-helper">Cliente</div>
              <strong>{process.request.customerName}</strong>
              <div className="form-helper">Doc: {process.request.customerIdDoc}</div>
            </div>
            <div>
              <div className="form-helper">Pedido</div>
              <strong>
                {process.request.productSku} × {process.request.quantity} u.
              </strong>
              <div className="form-helper">Total: {formatCurrency(process.request.totalAmount)}</div>
            </div>
            <div>
              <div className="form-helper">Pago unificado</div>
              <strong>{process.payment.method}</strong>
              <div className="form-helper">
                {process.payment.method === 'EFECTIVO'
                  ? `Recibido: ${formatCurrency(process.payment.cashReceived)}`
                  : `${process.payment.transferBank} · Ref: ${process.payment.transferReference || 'Sin ref.'} (${
                      process.payment.transferVerified ? 'Verificada' : 'No verificada'
                    })`}
              </div>
            </div>
          </div>

          <div className="alert alert-info">
            El <strong>SIG (Carril 3)</strong> verificará automáticamente la integridad del pedido, la vigencia de
            existencias y la consistencia del pago antes de registrar la venta (<strong>Act. 15</strong>) y emitir el
            comprobante (<strong>Act. 16</strong>).
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-warning"
              onClick={() =>
                onRunValidation({
                  forceRejectionReason:
                    'Simulación de inconsistencia: comprobante de pago con observación bancaria pendiente.',
                })
              }
            >
              Simular error de validación (Act. 13)
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onRunValidation({})}
            >
              Ejecutar validación SIG (Act. 12 → Decisión 5)
            </button>
          </div>
        </div>
      )}

      {act === 14 && (
        <div className="stack-md">
          <div className="alert alert-danger">
            <strong>Actividad 13 · Motivo del rechazo de la operación (SIG):</strong>
            <ul style={{ margin: '0.45rem 0 0 1.2rem' }}>
              {process.validation.rejectionReasons.map((reason, idx) => (
                <li key={idx}>{reason}</li>
              ))}
            </ul>
          </div>

          <div className="alert alert-warning">
            <strong>Actividad 14 (Carril Ventas):</strong> Revisa y corrige los datos del cliente si es necesario, y
            decide mediante la <strong>Decisión 6 (¿Desea reintentar?)</strong> si regresas a la gestión del pago o
            cancelas definitivamente la operación.
          </div>

          <div className="form-grid">
            <div className="form-field">
              <label className="form-label" htmlFor="fix-name">
                Nombre del cliente
              </label>
              <input
                id="fix-name"
                type="text"
                className="form-input"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
              />
            </div>
            <div className="form-field">
              <label className="form-label" htmlFor="fix-doc">
                Cédula / RUC
              </label>
              <input
                id="fix-doc"
                type="text"
                className="form-input"
                value={customerIdDoc}
                onChange={(e) => setCustomerIdDoc(e.target.value)}
              />
            </div>
            <div className="form-field full-span">
              <label className="form-label" htmlFor="fix-phone">
                Teléfono
              </label>
              <input
                id="fix-phone"
                type="text"
                className="form-input"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-danger-outline"
              onClick={() => onResolveRejection({ retry: false })}
            >
              No reintentar · Cancelar operación (Evento final)
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() =>
                onResolveRejection({
                  retry: true,
                  customerName,
                  customerIdDoc,
                  customerPhone,
                })
              }
            >
              Sí reintentar · Regresar a gestión del pago (Act. 9)
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
