import React, { useState } from 'react';
import { computeEcuadorIvaBreakdown, formatCurrency } from '../../services/formatters.js';

export function StagePayment({
  process,
  onConfirmAcceptance,
  onSubmitPayment,
}) {
  const [declineReason, setDeclineReason] = useState(
    'El cliente decidió no adquirir el producto tras revisar el precio.'
  );
  const [method, setMethod] = useState(process.payment.method || 'EFECTIVO');
  const [cashReceived, setCashReceived] = useState(
    process.payment.cashReceived > 0
      ? process.payment.cashReceived
      : process.request.totalAmount
  );
  const [transferBank, setTransferBank] = useState(
    process.payment.transferBank || 'Banco Pichincha'
  );
  const [transferReference, setTransferReference] = useState(
    process.payment.transferReference || ''
  );
  const [transferVerified, setTransferVerified] = useState(
    Boolean(process.payment.transferVerified)
  );

  const act = process.currentActivity;
  const breakdown = computeEcuadorIvaBreakdown(process.request.totalAmount, 0.15);
  const cashNum = Number(cashReceived || 0);
  const changePreview = cashNum - process.request.totalAmount;

  const handlePaymentSubmit = (e) => {
    e.preventDefault();
    onSubmitPayment({
      method,
      cashReceived: cashNum,
      transferBank,
      transferReference,
      transferVerified,
    });
  };

  return (
    <div className="card lane-card-ventas stack-md">
      <div className="card-header" style={{ marginBottom: 0 }}>
        <div>
          <span className="badge lane-badge-ventas">Carril 1: Personal de ventas</span>
          <h2 className="card-title" style={{ marginTop: '0.45rem' }}>
            Etapa 03 · Confirmación de compra y gestión de pago
          </h2>
          <p className="card-subtitle">
            {act === 8
              ? 'Actividad 8 · Informar precio y confirmar pedido · Decisión 3: ¿Acepta la compra?'
              : 'Actividades 9, 10 y 11 · Decisión 4: ¿Forma de pago? · Compuerta de unificación'}
          </p>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: '0.75rem',
          padding: '0.9rem',
          borderRadius: 'var(--radius-md)',
          background: 'var(--bg-muted)',
          border: '1px solid var(--border-color)',
        }}
      >
        <div>
          <div className="form-helper">Producto</div>
          <strong>{process.request.productSku} · {process.request.productName}</strong>
        </div>
        <div>
          <div className="form-helper">Cantidad × PVP</div>
          <strong>
            {process.request.quantity} u. × {formatCurrency(process.request.unitPrice)}
          </strong>
        </div>
        <div>
          <div className="form-helper">Desglose Ecuador (IVA 15%)</div>
          <strong>
            Sub: {formatCurrency(breakdown.subtotal)} + IVA: {formatCurrency(breakdown.ivaAmount)}
          </strong>
        </div>
        <div>
          <div className="form-helper">Total a cobrar</div>
          <strong style={{ fontSize: '1.15rem', color: 'var(--jdroid-red)' }}>
            {formatCurrency(breakdown.total)}
          </strong>
        </div>
      </div>

      {act === 8 && (
        <div className="stack-md">
          <div className="alert alert-info">
            <strong>Actividad 8:</strong> El personal de ventas informa al cliente{' '}
            <strong>{process.request.customerName}</strong> el valor total de{' '}
            <strong>{formatCurrency(process.request.totalAmount)}</strong> y consulta si acepta realizar la compra
            (<strong>Decisión 3</strong>).
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="decline-reason">
              Motivo (solo en caso de rechazo del cliente)
            </label>
            <input
              id="decline-reason"
              type="text"
              className="form-input"
              value={declineReason}
              onChange={(e) => setDeclineReason(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-danger-outline"
              onClick={() => onConfirmAcceptance({ accepted: false, declineReason })}
            >
              No acepta · Cancelar compra (Evento final)
            </button>
            <button
              type="button"
              className="btn btn-success"
              onClick={() => onConfirmAcceptance({ accepted: true })}
            >
              Sí acepta · Seleccionar forma de pago (Act. 9)
            </button>
          </div>
        </div>
      )}

      {act === 9 && (
        <form onSubmit={handlePaymentSubmit} className="stack-md">
          {process.validation.retryCount > 0 && (
            <div className="alert alert-warning">
              <strong>Reintento #{process.validation.retryCount}:</strong> Corrige el método o los datos del pago
              para volver a validar la transacción en el SIG.
            </div>
          )}

          <div className="form-field">
            <span className="form-label">Decisión 4 · ¿Forma de pago? (Act. 9)</span>
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                className={`btn ${method === 'EFECTIVO' ? 'btn-dark' : 'btn-secondary'}`}
                onClick={() => setMethod('EFECTIVO')}
              >
                Efectivo (Act. 10)
              </button>
              <button
                type="button"
                className={`btn ${method === 'TRANSFERENCIA' ? 'btn-dark' : 'btn-secondary'}`}
                onClick={() => setMethod('TRANSFERENCIA')}
              >
                Transferencia bancaria (Act. 11)
              </button>
            </div>
          </div>

          {method === 'EFECTIVO' ? (
            <div className="form-grid">
              <div className="form-field">
                <label className="form-label" htmlFor="cash-received">
                  Actividad 10 · Efectivo recibido del cliente (USD)
                </label>
                <input
                  id="cash-received"
                  type="number"
                  min="0"
                  step="0.01"
                  className="form-input"
                  value={cashReceived}
                  onChange={(e) => setCashReceived(e.target.value)}
                  required
                />
                <span className="form-helper">
                  Tip de prueba: ingresa un monto menor a {formatCurrency(process.request.totalAmount)} si deseas probar
                  la ruta alternativa de validación incorrecta (Act. 13–14).
                </span>
              </div>
              <div className="form-field">
                <span className="form-label">Cambio calculado</span>
                <div
                  className={`alert ${changePreview >= 0 ? 'alert-success' : 'alert-danger'}`}
                  style={{ padding: '0.52rem 0.75rem' }}
                >
                  {changePreview >= 0
                    ? `Cambio a entregar: ${formatCurrency(changePreview)}`
                    : `Faltante: ${formatCurrency(Math.abs(changePreview))}`}
                </div>
              </div>
            </div>
          ) : (
            <div className="form-grid">
              <div className="form-field">
                <label className="form-label" htmlFor="trf-bank">
                  Actividad 11 · Banco de origen / destino
                </label>
                <select
                  id="trf-bank"
                  className="form-select"
                  value={transferBank}
                  onChange={(e) => setTransferBank(e.target.value)}
                >
                  <option value="Banco Pichincha">Banco Pichincha</option>
                  <option value="Banco Guayaquil">Banco Guayaquil</option>
                  <option value="Produbanco">Produbanco</option>
                  <option value="Cooperativa JEP">Cooperativa JEP</option>
                  <option value="BanEcuador">BanEcuador</option>
                </select>
              </div>
              <div className="form-field">
                <label className="form-label" htmlFor="trf-ref">
                  Número de comprobante / referencia
                </label>
                <input
                  id="trf-ref"
                  type="text"
                  className="form-input"
                  value={transferReference}
                  onChange={(e) => setTransferReference(e.target.value)}
                  placeholder="Ej. TRF-904512"
                />
              </div>
              <div className="form-field full-span">
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={transferVerified}
                    onChange={(e) => setTransferVerified(e.target.checked)}
                  />
                  <span>
                    Confirmo que la transferencia bancaria por <strong>{formatCurrency(process.request.totalAmount)}</strong>{' '}
                    fue verificada en la cuenta de JDROID.
                  </span>
                </label>
                <span className="form-helper">
                  Tip de prueba: si dejas la casilla sin marcar o sin referencia, el SIG detectará el error en la Etapa 04.
                </span>
              </div>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" className="btn btn-primary">
              Unificar pago y enviar a validación del SIG (Act. 12)
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
