import React, { useMemo, useState } from 'react';
import { ROLE_PROFILES } from '../../services/bpmEngine.js';
import { formatCurrency, formatDateTime } from '../../services/formatters.js';

export function InventoryView({
  products,
  adjustments,
  activeRole,
  onChangeRole,
  onManualAdjustStock,
  onAddProduct,
}) {
  const canManageInventory = ROLE_PROFILES[activeRole]?.canManageInventory ?? true;
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('TODOS');
  const [statusFilter, setStatusFilter] = useState('TODOS');

  const [editingProduct, setEditingProduct] = useState(null);
  const [newStockValue, setNewStockValue] = useState(0);
  const [adjustOwner, setAdjustOwner] = useState('Propietario JDROID');
  const [adjustNote, setAdjustNote] = useState('');

  const [showNewForm, setShowNewForm] = useState(false);
  const [newProd, setNewProd] = useState({
    sku: '',
    name: '',
    category: 'Accesorios',
    brand: '',
    price: '',
    systemStock: '',
    minStock: '3',
    location: 'Vitrina Principal',
  });
  const [formError, setFormError] = useState('');

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchText =
        !q ||
        p.sku.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q);
      const matchCat = category === 'TODOS' || p.category === category;
      const matchStatus =
        statusFilter === 'TODOS' ||
        (statusFilter === 'ALERTA' && p.systemStock <= p.minStock) ||
        (statusFilter === 'DIFERENCIA' && p.systemStock !== p.physicalStock) ||
        (statusFilter === 'AGOTADO' && p.systemStock === 0);
      return matchText && matchCat && matchStatus;
    });
  }, [products, search, category, statusFilter]);

  const openAdjustModal = (product) => {
    setEditingProduct(product);
    setNewStockValue(product.physicalStock);
    setAdjustNote('Verificación física directa desde módulo de inventarios.');
  };

  const handleConfirmAdjust = (e) => {
    e.preventDefault();
    const count = Number(newStockValue);
    if (!Number.isInteger(count) || count < 0) return;
    onManualAdjustStock(editingProduct.id, count, adjustOwner, adjustNote);
    setEditingProduct(null);
  };

  const handleCreateProduct = (e) => {
    e.preventDefault();
    setFormError('');
    const priceNum = Number(newProd.price);
    const stockNum = Number(newProd.systemStock);
    const minNum = Number(newProd.minStock);

    if (!newProd.sku.trim() || !newProd.name.trim()) {
      setFormError('El código SKU y el nombre del producto son obligatorios.');
      return;
    }
    if (products.some((p) => p.sku.toLowerCase() === newProd.sku.trim().toLowerCase())) {
      setFormError('Ya existe un producto con ese código SKU.');
      return;
    }
    if (Number.isNaN(priceNum) || priceNum <= 0) {
      setFormError('El precio debe ser mayor a $0.00.');
      return;
    }
    if (!Number.isInteger(stockNum) || stockNum < 0) {
      setFormError('El stock inicial debe ser un entero mayor o igual a 0.');
      return;
    }

    onAddProduct({
      sku: newProd.sku.trim().toUpperCase(),
      name: newProd.name.trim(),
      category: newProd.category,
      brand: newProd.brand.trim() || 'Genérico',
      price: Number(priceNum.toFixed(2)),
      systemStock: stockNum,
      physicalStock: stockNum,
      minStock: Number.isInteger(minNum) && minNum >= 0 ? minNum : 2,
      location: newProd.location.trim() || 'Vitrina Principal',
    });

    setNewProd({
      sku: '',
      name: '',
      category: 'Accesorios',
      brand: '',
      price: '',
      systemStock: '',
      minStock: '3',
      location: 'Vitrina Principal',
    });
    setShowNewForm(false);
  };

  return (
    <div className="stack-lg">
      <div className="card stack-md">
        <div className="card-header" style={{ marginBottom: 0 }}>
          <div>
            <h2 className="card-title">Catálogo y control de existencias JDROID</h2>
            <p className="card-subtitle">
              {products.length} productos registrados · Comparativo entre Stock SIG y Stock físico en bodega
            </p>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={!canManageInventory}
            title={
              canManageInventory
                ? 'Registrar nuevo producto en el catálogo'
                : 'Exclusivo del rol Propietarios'
            }
            onClick={() => setShowNewForm((prev) => !prev)}
          >
            {showNewForm ? 'Cerrar formulario' : '+ Registrar producto'}
          </button>
        </div>

        {!canManageInventory && (
          <div
            className="alert alert-warning"
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '0.75rem',
              flexWrap: 'wrap',
            }}
          >
            <span>
              <strong>Modo lectura ({ROLE_PROFILES[activeRole]?.shortLabel}):</strong> El registro de productos y la
              autorización de ajustes de stock corresponden exclusivamente al <strong>Carril 2: Propietarios</strong>.
            </span>
            <button
              type="button"
              className="btn btn-dark btn-sm"
              onClick={() => onChangeRole('PROPIETARIOS')}
            >
              Cambiar a Propietarios
            </button>
          </div>
        )}

        {showNewForm && (
          <form
            onSubmit={handleCreateProduct}
            className="card"
            style={{ background: 'var(--bg-muted)', boxShadow: 'none' }}
          >
            <h3 className="card-title" style={{ marginBottom: '0.75rem' }}>
              Nuevo accesorio o repuesto
            </h3>
            {formError && (
              <div className="alert alert-danger" style={{ marginBottom: '0.75rem' }}>
                {formError}
              </div>
            )}
            <div className="form-grid">
              <div className="form-field">
                <label className="form-label" htmlFor="new-sku">Código SKU</label>
                <input
                  id="new-sku"
                  type="text"
                  className="form-input"
                  placeholder="Ej. REP-011"
                  value={newProd.sku}
                  onChange={(e) => setNewProd({ ...newProd, sku: e.target.value })}
                  required
                />
              </div>
              <div className="form-field">
                <label className="form-label" htmlFor="new-name">Nombre del producto</label>
                <input
                  id="new-name"
                  type="text"
                  className="form-input"
                  placeholder="Ej. Pantalla Redmi 12C"
                  value={newProd.name}
                  onChange={(e) => setNewProd({ ...newProd, name: e.target.value })}
                  required
                />
              </div>
              <div className="form-field">
                <label className="form-label" htmlFor="new-cat">Categoría</label>
                <select
                  id="new-cat"
                  className="form-select"
                  value={newProd.category}
                  onChange={(e) => setNewProd({ ...newProd, category: e.target.value })}
                >
                  <option value="Accesorios">Accesorios</option>
                  <option value="Repuestos móviles">Repuestos móviles</option>
                </select>
              </div>
              <div className="form-field">
                <label className="form-label" htmlFor="new-brand">Marca</label>
                <input
                  id="new-brand"
                  type="text"
                  className="form-input"
                  placeholder="Ej. Samsung / Xiaomi"
                  value={newProd.brand}
                  onChange={(e) => setNewProd({ ...newProd, brand: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label className="form-label" htmlFor="new-price">PVP (USD)</label>
                <input
                  id="new-price"
                  type="number"
                  min="0.1"
                  step="0.01"
                  className="form-input"
                  value={newProd.price}
                  onChange={(e) => setNewProd({ ...newProd, price: e.target.value })}
                  required
                />
              </div>
              <div className="form-field">
                <label className="form-label" htmlFor="new-stock">Stock inicial</label>
                <input
                  id="new-stock"
                  type="number"
                  min="0"
                  step="1"
                  className="form-input"
                  value={newProd.systemStock}
                  onChange={(e) => setNewProd({ ...newProd, systemStock: e.target.value })}
                  required
                />
              </div>
              <div className="form-field">
                <label className="form-label" htmlFor="new-min-stock">Stock mínimo alerta</label>
                <input
                  id="new-min-stock"
                  type="number"
                  min="0"
                  step="1"
                  className="form-input"
                  value={newProd.minStock}
                  onChange={(e) => setNewProd({ ...newProd, minStock: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label className="form-label" htmlFor="new-location">Ubicación física</label>
                <input
                  id="new-location"
                  type="text"
                  className="form-input"
                  placeholder="Ej. Vitrina A-5"
                  value={newProd.location}
                  onChange={(e) => setNewProd({ ...newProd, location: e.target.value })}
                />
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.85rem' }}>
              <button type="submit" className="btn btn-success btn-sm">
                Guardar en catálogo SIG
              </button>
            </div>
          </form>
        )}

        <div className="filter-toolbar">
          <input
            type="search"
            className="form-input search-box"
            placeholder="Filtrar por código SKU, nombre o marca..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="form-select"
            style={{ width: 'auto', minWidth: '170px' }}
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="TODOS">Todas las categorías</option>
            <option value="Accesorios">Accesorios</option>
            <option value="Repuestos móviles">Repuestos móviles</option>
          </select>
          <select
            className="form-select"
            style={{ width: 'auto', minWidth: '185px' }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="TODOS">Todos los estados</option>
            <option value="ALERTA">Stock bajo o agotado</option>
            <option value="DIFERENCIA">Con diferencia física</option>
            <option value="AGOTADO">Solo agotados (0 u.)</option>
          </select>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>SKU</th>
                <th>Producto</th>
                <th>Categoría</th>
                <th>PVP</th>
                <th>Stock SIG</th>
                <th>Físico Bodega</th>
                <th>Estado</th>
                <th>Acción Propietarios</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan="8" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                    No se encontraron productos con los filtros actuales.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p) => {
                  const hasDiff = p.systemStock !== p.physicalStock;
                  return (
                    <tr key={p.id}>
                      <td><code>{p.sku}</code></td>
                      <td>
                        <strong>{p.name}</strong>
                        <div className="form-helper">{p.brand} · {p.location}</div>
                      </td>
                      <td>{p.category}</td>
                      <td><strong>{formatCurrency(p.price)}</strong></td>
                      <td><strong>{p.systemStock} u.</strong></td>
                      <td>{p.physicalStock} u.</td>
                      <td>
                        {p.systemStock === 0 ? (
                          <span className="badge badge-danger">Sin stock</span>
                        ) : hasDiff ? (
                          <span className="badge badge-warning">Diferencia física</span>
                        ) : p.systemStock <= p.minStock ? (
                          <span className="badge badge-warning">Stock bajo</span>
                        ) : (
                          <span className="badge badge-success">Óptimo</span>
                        )}
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          disabled={!canManageInventory}
                          title={
                            canManageInventory
                              ? 'Verificar y ajustar existencias'
                              : 'Exclusivo del rol Propietarios'
                          }
                          onClick={() => openAdjustModal(p)}
                        >
                          Ajustar stock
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

      <div className="card stack-md">
        <div className="card-header" style={{ marginBottom: 0 }}>
          <div>
            <h2 className="card-title">Bitácora de ajustes autorizados (Carril Propietarios → SIG)</h2>
            <p className="card-subtitle">Registro de correcciones por diferencias entre sistema y conteo físico</p>
          </div>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>SKU</th>
                <th>Producto</th>
                <th>Anterior</th>
                <th>Nuevo</th>
                <th>Diferencia</th>
                <th>Autorizado por</th>
                <th>Motivo</th>
              </tr>
            </thead>
            <tbody>
              {adjustments.map((adj) => (
                <tr key={adj.id}>
                  <td style={{ whiteSpace: 'nowrap' }}>{formatDateTime(adj.timestamp)}</td>
                  <td><code>{adj.sku}</code></td>
                  <td>{adj.productName}</td>
                  <td>{adj.previousSystemStock} u.</td>
                  <td><strong>{adj.newSystemStock} u.</strong></td>
                  <td>
                    <span className={`badge ${adj.difference >= 0 ? 'badge-success' : 'badge-warning'}`}>
                      {adj.difference >= 0 ? `+${adj.difference}` : adj.difference} u.
                    </span>
                  </td>
                  <td>{adj.authorizedBy}</td>
                  <td>{adj.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {editingProduct && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <form className="modal-card stack-md" onSubmit={handleConfirmAdjust}>
            <div className="card-header" style={{ marginBottom: 0 }}>
              <div>
                <span className="badge lane-badge-propietarios">Carril 2: Propietarios</span>
                <h2 className="card-title" style={{ marginTop: '0.4rem' }}>
                  Autorizar ajuste de inventario · {editingProduct.sku}
                </h2>
                <p className="card-subtitle">{editingProduct.name}</p>
              </div>
            </div>

            <div className="alert alert-info">
              Stock actual en sistema: <strong>{editingProduct.systemStock} u.</strong> · Conteo físico sugerido:{' '}
              <strong>{editingProduct.physicalStock} u.</strong>
            </div>

            <div className="form-grid">
              <div className="form-field">
                <label className="form-label" htmlFor="adj-qty">Nuevo stock verificado</label>
                <input
                  id="adj-qty"
                  type="number"
                  min="0"
                  step="1"
                  className="form-input"
                  value={newStockValue}
                  onChange={(e) => setNewStockValue(e.target.value)}
                  required
                />
              </div>
              <div className="form-field">
                <label className="form-label" htmlFor="adj-owner">Autorizado por</label>
                <input
                  id="adj-owner"
                  type="text"
                  className="form-input"
                  value={adjustOwner}
                  onChange={(e) => setAdjustOwner(e.target.value)}
                  required
                />
              </div>
              <div className="form-field full-span">
                <label className="form-label" htmlFor="adj-note">Motivo del ajuste</label>
                <input
                  id="adj-note"
                  type="text"
                  className="form-input"
                  value={adjustNote}
                  onChange={(e) => setAdjustNote(e.target.value)}
                  required
                />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setEditingProduct(null)}
              >
                Cancelar
              </button>
              <button type="submit" className="btn btn-success">
                Autorizar y sincronizar SIG
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
