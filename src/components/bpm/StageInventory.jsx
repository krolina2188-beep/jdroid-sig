import React, { useEffect, useState } from 'react';
import { formatCurrency } from '../../services/formatters.js';

export function StageInventory({
  process,
  product,
  onVerifyPhysical,
  onAuthorizeAdjustment,
  onCloseNoStock,
}) {
  const [physicalCount, setPhysicalCount] = useState(
    product !== null && product !== undefined ? String(product.physicalStock ?? 0) : '0'
  );
  const [notes, setNotes] = useState('');
  const [authorizedBy, setAuthorizedBy] = useState('Propietario JDROID');
  const [adjustReason, setAdjustReason] = useState(
    'Diferencia detectada durante conteo físico en bodega de Pacayacu.'
  );
  const [closeNotes, setCloseNotes] = useState(
    'Se informó al cliente la falta de disponibilidad inmediata del producto.'
  );
  const [error, setError] = useState('');

  useEffect(() => {
    setPhysicalCount(
      product !== null && product !== undefined ? String(product.physicalStock ?? 0) : '0'
    );
    setError('');
  }, [process.id, product?.id]);

  const parsedAct = Number(process.currentActivity);
  const act = [4, 5, 7].includes(parsedAct) ? parsedAct : 4;

  const handleVerifySubmit = (e) => {
    e.preventDefault();
    setError('');
    if (String(physicalCount).trim() === '') {
      setError('Ingrese un conteo físico entero mayor o igual a 0.');
      return;
    }
    const num = Number(physicalCount);
    if (!Number.isInteger(num) || num < 0) {
      setError('Ingrese un conteo físico entero mayor o igual a 0.');
      return;
    }
    onVerifyPhysical({ verifiedPhysicalStock: num, notes });
  };

  return (
    <div
      className={`card stack-md ${
        act === 7 ? 'lane-card-ventas' : 'lane-card-propietarios'
      }`}
    >
      <div className="card-header" style={{ marginBottom: 0 }}>
        <div>
          <span
            className={`badge ${
              act === 7 ? 'lane-badge-ventas' : 'lane-badge-propietarios'
            }`}
          >
            {act === 7
              ? 'Carril 1: Personal de ventas (Cierre sin stock)'
              : 'Carril 2: Propietarios y control de inventarios'}
          </span>
          <h2 className="card-title" style={{ marginTop: '0.45rem' }}>
            Etapa 02 · Validación de inventario físico y resolución de diferencias
          </h2>
          <p className="card-subtitle">
            Producto: <strong>{process.request.productSku}</strong> — {process.request.productName} ·
            Solicitado: <strong>{process.request.quantity} u.</strong> · Stock en SIG:{' '}
            <strong>{process.inventoryCheck.systemStockSnapshot} u.</strong>
          </p>
        </div>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      {act === 4 && (
        <form onSubmit={handleVerifySubmit} className="stack-md">
          <div className="alert alert-warning">
            <strong>Decisión 1 resultó en NO:</strong> El SIG indica que no hay existencias suficientes.
            Conforme al BPM, los <strong>Propietarios</strong> deben ejecutar la{' '}
            <strong>Actividad 4 (Verificar disponibilidad física)</strong> en vitrina/bodega.
            {product && (
              <div style={{ marginTop: '0.35rem' }}>
                Referencia de bodega registrada para pruebas: <strong>{product.physicalStock} u.</strong> físicas reales
                ({product.location}). Puedes confirmar ese valor o ingresar otro conteo real.
              </div>
            )}
          </div>

          <div className="form-grid">
            <div className="form-field">
              <label className="form-label" htmlFor="physical-count">
                Unidades físicas encontradas en bodega/vitrina
              </label>
              <input
                id="physical-count"
                type="number"
                min="0"
                step="1"
                className="form-input"
                value={physicalCount}
                onChange={(e) => setPhysicalCount(e.target.value)}
                required
              />
              <span className="form-helper">
                Ingresa 0 si no existen unidades físicas para evaluar Decisión 2 como NO.
              </span>
            </div>
            <div className="form-field">
              <label className="form-label" htmlFor="verify-notes">
                Observación de verificación física
              </label>
              <input
                id="verify-notes"
                type="text"
                className="form-input"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ej. Unidades ubicadas en gaveta de repuestos"
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" className="btn btn-dark">
              Registrar conteo físico y evaluar Decisión 2
            </button>
          </div>
        </form>
      )}

      {act === 5 && (
        <div className="stack-md">
          <div className="alert alert-success">
            <strong>Decisión 2 (¿Stock físico suficiente?) → SÍ:</strong> Se encontraron{' '}
            <strong>{process.inventoryCheck.physicalStockFound} u.</strong> físicas para cubrir{' '}
            <strong>{process.request.quantity} u.</strong> solicitadas. Ahora los Propietarios autorizan el ajuste
            (<strong>Act. 5</strong>) y el SIG actualiza el registro (<strong>Act. 6</strong>) para re-consultar existencias (<strong>Act. 3</strong>).
          </div>

          <div className="form-grid">
            <div className="form-field">
              <label className="form-label" htmlFor="auth-owner">
                Autorizado por (Carril Propietarios)
              </label>
              <input
                id="auth-owner"
                type="text"
                className="form-input"
                value={authorizedBy}
                onChange={(e) => setAuthorizedBy(e.target.value)}
              />
            </div>
            <div className="form-field">
              <label className="form-label" htmlFor="auth-reason">
                Motivo del ajuste de inventario
              </label>
              <input
                id="auth-reason"
                type="text"
                className="form-input"
                value={adjustReason}
                onChange={(e) => setAdjustReason(e.target.value)}
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button
              type="button"
              className="btn btn-success"
              onClick={() => onAuthorizeAdjustment({ authorizedBy, reason: adjustReason })}
            >
              Autorizar ajuste (Act. 5) y actualizar SIG (Act. 6 → Act. 3)
            </button>
          </div>
        </div>
      )}

      {act === 7 && (
        <div className="stack-md">
          <div className="alert alert-danger">
            <strong>Decisión 2 (¿Stock físico suficiente?) → NO:</strong> Solo existen{' '}
            <strong>{process.inventoryCheck.physicalStockFound} u.</strong> físicas frente a{' '}
            <strong>{process.request.quantity} u.</strong> solicitadas ({formatCurrency(process.request.unitPrice)} c/u).
            El <strong>Personal de ventas</strong> debe ejecutar la <strong>Actividad 7</strong> e informar al cliente para cerrar la solicitud.
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="close-notes">
              Nota de cierre para el cliente
            </label>
            <input
              id="close-notes"
              type="text"
              className="form-input"
              value={closeNotes}
              onChange={(e) => setCloseNotes(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onCloseNoStock({ notes: closeNotes })}
            >
              Informar falta de existencias y cerrar solicitud (Act. 7)
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
