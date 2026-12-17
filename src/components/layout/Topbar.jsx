import React from 'react';
import { BPM_LANES, ROLE_PROFILES } from '../../services/bpmEngine.js';
import { IconReset } from '../common/Icons.jsx';

const VIEW_TITLES = {
  bpm: {
    title: 'Ejecución del Proceso BPM Integrado',
    subtitle: 'Gestión integrada de ventas, inventarios y facturación (5 etapas · 18 actividades · 3 carriles)',
  },
  dashboard: {
    title: 'Dashboard Gerencial JDROID',
    subtitle: 'Indicadores de ingresos, demanda de productos, control de stock y resultados BPM',
  },
  inventory: {
    title: 'Inventario, Verificación Física y Ajustes',
    subtitle: 'Catálogo de accesorios y repuestos móviles con control de diferencias en bodega',
  },
  sales: {
    title: 'Historial de Ventas y Comprobantes',
    subtitle: 'Comprobantes emitidos y registro de solicitudes cerradas por rutas alternativas',
  },
  audit: {
    title: 'Trazabilidad Completa del Proceso BPM',
    subtitle: 'Auditoría paso a paso por carril responsable, compuertas de decisión y eventos finales',
  },
};

export function Topbar({
  activeView,
  activeProcess,
  activeRole,
  onChangeRole,
  onStartNewProcess,
  onResetDemo,
}) {
  const meta = VIEW_TITLES[activeView] || VIEW_TITLES.bpm;
  const activeLane = activeProcess ? BPM_LANES[activeProcess.activeLane] : null;

  return (
    <header className="topbar">
      <div className="topbar-title-group">
        <h1>{meta.title}</h1>
        <div className="topbar-subtitle">{meta.subtitle}</div>
      </div>

      <div className="topbar-actions">
        {activeProcess && activeProcess.status === 'EN_PROCESO' && activeLane && (
          <span className={`badge ${activeLane.badgeClass}`}>
            Carril activo: {activeLane.shortName} · Act. {activeProcess.currentActivity}
          </span>
        )}
        <select
          aria-label="Selector de rol operativo"
          className="form-select"
          style={{ width: 'auto', minWidth: '220px', padding: '0.38rem 0.65rem', fontSize: '0.82rem' }}
          value={activeRole}
          onChange={(e) => onChangeRole(e.target.value)}
        >
          {Object.values(ROLE_PROFILES).map((role) => (
            <option key={role.id} value={role.id}>
              {role.label}
            </option>
          ))}
        </select>
        <button type="button" className="btn btn-primary btn-sm" onClick={onStartNewProcess}>
          + Nueva solicitud BPM
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={onResetDemo}
          title="Restaura productos, ventas y procesos ficticios iniciales"
        >
          <IconReset />
          Restaurar demo
        </button>
      </div>
    </header>
  );
}
