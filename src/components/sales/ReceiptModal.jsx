import React from 'react';
import { BUSINESS_INFO } from '../../data/seedData.js';
import { formatCurrency, formatDateTime } from '../../services/formatters.js';

export function ReceiptModal({ sale, onClose }) {
  if (!sale) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Comprobante de venta JDROID">
      <div className="modal-card stack-md">
        <div className="receipt-sheet printable-receipt">
          <div className="receipt-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
              <img src="./jdroid-logo.webp" alt="JDROID" className="receipt-logo" />
              <div>
                <h2 style={{ margin: 0, fontSize: '1.1rem' }}>{BUSINESS_INFO.name}</h2>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                  {BUSINESS_INFO.slogan}
                </div>
                <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                  {BUSINESS_INFO.location}
                </div>
                <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                  RUC (Ficticio): {BUSINESS_INFO.rucFicticio} · Tel: {BUSINESS_INFO.phoneFicticio}
                </div>
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)' }}>
                COMPROBANTE DE VENTA
              </div>
              <div style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--jdroid-red)' }}>
                {sale.receiptNumber}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                Solicitud: {sale.processCode}
              </div>
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
              gap: '0.5rem',
              fontSize: '0.84rem',
              marginBottom: '0.85rem',
            }}
          >
            <div>
              <strong>Cliente:</strong> {sale.customer.name}
            </div>
            <div>
              <strong>Cédula / RUC:</strong> {sale.customer.idDoc}
            </div>
            <div>
              <strong>Fecha emisión:</strong> {formatDateTime(sale.date)}
            </div>
            <div>
              <strong>Forma de pago:</strong> {sale.paymentMethod}
            </div>
          </div>

          <table className="data-table" style={{ marginBottom: '0.85rem' }}>
            <thead>
              <tr>
                <th>SKU</th>
                <th>Descripción</th>
                <th>Cant.</th>
                <th>P. Unit.</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {sale.items.map((item) => (
                <tr key={item.sku}>
                  <td><code>{item.sku}</code></td>
                  <td>{item.name}</td>
                  <td>{item.quantity}</td>
                  <td>{formatCurrency(item.unitPrice)}</td>
                  <td><strong>{formatCurrency(item.lineTotal)}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
              gap: '1rem',
              flexWrap: 'wrap',
              borderTop: '1px solid var(--border-color)',
              paddingTop: '0.75rem',
            }}
          >
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              <div><strong>Detalle de pago:</strong> {sale.paymentDetail}</div>
              <div>
                <strong>Estado entrega:</strong>{' '}
                {sale.deliveredAt ? `Entregado (${formatDateTime(sale.deliveredAt)})` : 'Pendiente de entrega en mostrador'}
              </div>
            </div>
            <div style={{ minWidth: '200px', textAlign: 'right', fontSize: '0.86rem' }}>
              <div>Subtotal (sin IVA): <strong>{formatCurrency(sale.subtotal)}</strong></div>
              <div>IVA (15%): <strong>{formatCurrency(sale.ivaAmount)}</strong></div>
              <div style={{ fontSize: '1.12rem', marginTop: '0.2rem', color: 'var(--jdroid-red)' }}>
                TOTAL: <strong>{formatCurrency(sale.total)}</strong>
              </div>
            </div>
          </div>

          <div
            style={{
              marginTop: '0.9rem',
              paddingTop: '0.6rem',
              borderTop: '1px dashed var(--border-color)',
              textAlign: 'center',
              fontSize: '0.75rem',
              color: 'var(--text-muted)',
            }}
          >
            Documento generado por el prototipo JDROID – Sistema de Información Gerencial (Datos ficticios de demostración académica).
          </div>
        </div>

        <div className="no-print" style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cerrar
          </button>
          <button type="button" className="btn btn-primary" onClick={() => window.print()}>
            Imprimir comprobante
          </button>
        </div>
      </div>
    </div>
  );
}
