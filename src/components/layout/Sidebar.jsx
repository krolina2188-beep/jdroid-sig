import React from 'react';
import { BUSINESS_INFO } from '../../data/seedData.js';
import {
  IconAudit,
  IconDashboard,
  IconInventory,
  IconReceipt,
  IconWorkflow,
} from '../common/Icons.jsx';

export function Sidebar({ activeView, onSelectView, activeProcessCount, lowStockCount, salesCount }) {
  const navItems = [
    {
      id: 'bpm',
      label: 'Proceso BPM Ventas',
      icon: <IconWorkflow />,
      badge: activeProcessCount > 0 ? `${activeProcessCount} activa` : null,
    },
    {
      id: 'dashboard',
      label: 'Dashboard Gerencial',
      icon: <IconDashboard />,
      badge: null,
    },
    {
      id: 'inventory',
      label: 'Inventario y Catálogo',
      icon: <IconInventory />,
      badge: lowStockCount > 0 ? `${lowStockCount} alerta` : null,
    },
    {
      id: 'sales',
      label: 'Ventas y Comprobantes',
      icon: <IconReceipt />,
      badge: salesCount > 0 ? String(salesCount) : null,
    },
    {
      id: 'audit',
      label: 'Trazabilidad BPM',
      icon: <IconAudit />,
      badge: null,
    },
  ];

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="sidebar-logo-frame">
          <img
            src="./jdroid-logo.webp"
            alt="Logotipo oficial JDROID - Soluciones tecnológicas a tu alcance"
            className="sidebar-logo-img"
          />
        </div>
        <div className="sidebar-location">
          Pacayacu · Lago Agrio · Sucumbíos
        </div>
      </div>

      <nav className="sidebar-nav" aria-label="Navegación principal del SIG">
        <div className="nav-section-label">Módulos del SIG</div>
        {navItems.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`nav-btn ${activeView === item.id ? 'active' : ''}`}
            onClick={() => onSelectView(item.id)}
          >
            {item.icon}
            <span>{item.label}</span>
            {item.badge && <span className="nav-badge">{item.badge}</span>}
          </button>
        ))}
      </nav>

      <div className="sidebar-footer">
        <strong>{BUSINESS_INFO.name} SIG v1.0</strong>
        <div>{BUSINESS_INFO.processName}</div>
        <div style={{ marginTop: '0.35rem', color: '#64748b' }}>
          Persistencia local activa (LocalStorage · Datos ficticios)
        </div>
      </div>
    </aside>
  );
}
