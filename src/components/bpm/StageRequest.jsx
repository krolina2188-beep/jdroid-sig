import React, { useMemo, useState } from 'react';
import { INITIAL_CUSTOMERS } from '../../data/seedData.js';
import { formatCurrency, validateEcuadorIdDoc } from '../../services/formatters.js';

export function StageRequest({ process, products, onSubmit }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('TODOS');
  const [selectedProductId, setSelectedProductId] = useState(
    process.request.productId || products[0]?.id || ''
  );
  const [quantity, setQuantity] = useState(process.request.quantity || 1);
  const [customerName, setCustomerName] = useState(process.request.customerName || 'Consumidor Final');
  const [customerIdDoc, setCustomerIdDoc] = useState(process.request.customerIdDoc || '9999999999');
  const [customerPhone, setCustomerPhone] = useState(process.request.customerPhone || '');
  const [error, setError] = useState('');

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return products.filter((p) => {
      const matchCat = categoryFilter === 'TODOS' || p.category === categoryFilter;
      const matchText =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q);
      return matchCat && matchText;
    });
  }, [products, searchTerm, categoryFilter]);

  const selectedProduct = products.find((p) => p.id === selectedProductId) || null;
  const qtyNum = Number(quantity) || 0;
  const estimatedTotal = selectedProduct ? selectedProduct.price * qtyNum : 0;
  const hasStockInSig = selectedProduct ? selectedProduct.systemStock >= qtyNum && qtyNum >= 1 : false;

  const handleApplyCustomerPreset = (preset) => {
    setCustomerName(preset.name);
    setCustomerIdDoc(preset.idDoc);
    setCustomerPhone(preset.phone);
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    setError('');
    if (!selectedProduct) {
      setError('Selecciona un producto del catálogo para continuar.');
      return;
    }
    if (!Number.isInteger(qtyNum) || qtyNum < 1) {
      setError('La cantidad debe ser un número entero mayor o igual a 1.');
      return;
    }
    if (!customerName.trim()) {
      setError('Ingresa el nombre del cliente o usa Consumidor Final.');
      return;
    }
    if (!validateEcuadorIdDoc(customerIdDoc)) {
      setError('La cédula debe tener 10 dígitos o el RUC 13 dígitos numéricos (ej. 9999999999).');
      return;
    }
    onSubmit({
      productId: selectedProduct.id,
      quantity: qtyNum,
      customerName,
      customerIdDoc,
      customerPhone,
    });
  };

  return (
    <form className="card lane-card-ventas stack-md" onSubmit={handleFormSubmit}>
      <div className="card-header" style={{ marginBottom: 0 }}>
        <div>
          <span className="badge lane-badge-ventas">Carril 1: Personal de ventas → Carril 3: SIG</span>
          <h2 className="card-title" style={{ marginTop: '0.45rem' }}>
            Etapa 01 · Solicitud, búsqueda de producto y consulta de existencias
          </h2>
          <p className="card-subtitle">
            Actividades 1, 2 y 3 del BPM · Compuerta Decisión 1: <strong>¿Stock suficiente?</strong>
          </p>
        </div>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      <div className="grid-2">
        <div className="stack-md">
          <div>
            <div className="form-label" style={{ marginBottom: '0.4rem' }}>
              Actividad 1 · Datos del cliente (clientes frecuentes de prueba)
            </div>
            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '0.6rem' }}>
              {INITIAL_CUSTOMERS.map((c) => (
                <button
                  key={c.idDoc}
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => handleApplyCustomerPreset(c)}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>

          <div className="form-grid">
            <div className="form-field full-span">
              <label className="form-label" htmlFor="cust-name">
                Nombre / Razón social
              </label>
              <input
                id="cust-name"
                type="text"
                className="form-input"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Ej. Carlos Mendoza o Consumidor Final"
                required
              />
            </div>
            <div className="form-field">
              <label className="form-label" htmlFor="cust-doc">
                Cédula / RUC
              </label>
              <input
                id="cust-doc"
                type="text"
                className="form-input"
                value={customerIdDoc}
                onChange={(e) => setCustomerIdDoc(e.target.value)}
                placeholder="9999999999"
                required
              />
            </div>
            <div className="form-field">
              <label className="form-label" htmlFor="cust-phone">
                Teléfono de contacto
              </label>
              <input
                id="cust-phone"
                type="text"
                className="form-input"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="0990000000"
              />
            </div>
            <div className="form-field">
              <label className="form-label" htmlFor="req-qty">
                Cantidad solicitada
              </label>
              <input
                id="req-qty"
                type="number"
                min="1"
                step="1"
                className="form-input"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                required
              />
            </div>
            <div className="form-field">
              <span className="form-label">Consulta automática SIG (Act. 3)</span>
              <div
                style={{
                  padding: '0.52rem 0.75rem',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--lane-sig-bg)',
                  color: 'var(--lane-sig-text)',
                  fontWeight: 700,
                }}
              >
                Total: {formatCurrency(estimatedTotal)}
              </div>
            </div>
          </div>
        </div>

        <div className="stack-md">
          <div>
            <div className="form-label" style={{ marginBottom: '0.4rem' }}>
              Actividad 2 · Buscar producto por nombre, marca o código SKU
            </div>
            <div className="filter-toolbar" style={{ marginBottom: '0.55rem' }}>
              <input
                type="search"
                className="form-input search-box"
                placeholder="Buscar ej. cargador, pantalla, REP-002..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              <select
                className="form-select"
                style={{ width: 'auto', minWidth: '150px' }}
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
              >
                <option value="TODOS">Todas las categorías</option>
                <option value="Accesorios">Accesorios</option>
                <option value="Repuestos móviles">Repuestos móviles</option>
              </select>
            </div>

            <div className="product-picker-list" role="listbox" aria-label="Catálogo de productos JDROID">
              {filteredProducts.length === 0 ? (
                <div style={{ padding: '1rem', color: 'var(--text-muted)', textAlign: 'center' }}>
                  No hay productos que coincidan con la búsqueda.
                </div>
              ) : (
                filteredProducts.map((product) => {
                  const isSelected = product.id === selectedProductId;
                  const stockTone =
                    product.systemStock === 0
                      ? 'badge-danger'
                      : product.systemStock <= product.minStock
                        ? 'badge-warning'
                        : 'badge-success';
                  return (
                    <button
                      key={product.id}
                      type="button"
                      className={`product-picker-item ${isSelected ? 'selected' : ''}`}
                      onClick={() => setSelectedProductId(product.id)}
                    >
                      <div>
                        <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                          <code>{product.sku}</code> · {product.name}
                        </div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          {product.category} · {product.brand} · {product.location}
                        </div>
                      </div>
                      <div style={{ textAlign: 'right', flexShrink: 0 }}>
                        <div style={{ fontWeight: 800 }}>{formatCurrency(product.price)}</div>
                        <span className={`badge ${stockTone}`}>
                          Stock SIG: {product.systemStock} u.
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>

      {selectedProduct && (
        <div className={`alert ${hasStockInSig ? 'alert-success' : 'alert-warning'}`}>
          <strong>Vista previa Decisión 1 (¿Stock suficiente?):</strong>{' '}
          {hasStockInSig ? (
            <>
              Sí — El SIG registra <strong>{selectedProduct.systemStock} u.</strong> disponibles para{' '}
              <strong>{qtyNum} u.</strong> solicitadas. Avanzará directo a la Etapa 03 (Informar precio y confirmar pedido).
            </>
          ) : (
            <>
              No — El SIG registra solo <strong>{selectedProduct.systemStock} u.</strong> frente a{' '}
              <strong>{qtyNum} u.</strong> solicitadas. Se derivará al <strong>Carril 2 (Propietarios)</strong> para
              verificación física en bodega (Etapa 02).
            </>
          )}
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
        <button type="submit" className="btn btn-primary">
          Consultar precio y existencias en SIG (Act. 2 → Act. 3)
        </button>
      </div>
    </form>
  );
}
