import React, { useMemo, useState } from 'react';
import { BPM_END_EVENTS, BPM_LANES } from '../../services/bpmEngine.js';
import { formatDateTime } from '../../services/formatters.js';

export function AuditLogView({ processes, onOpenInWorkflow }) {
  const [selectedProcessId, setSelectedProcessId] = useState(processes[0]?.id || 'TODOS');
  const [laneFilter, setLaneFilter] = useState('TODOS');
  const [query, setQuery] = useState('');

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = [];
    processes.forEach((proc) => {
      if (selectedProcessId !== 'TODOS' && proc.id !== selectedProcessId) return;
      proc.trace.forEach((step, index) => {
        if (laneFilter !== 'TODOS' && step.lane !== laneFilter) return;
        const matchText =
          !q ||
          proc.code.toLowerCase().includes(q) ||
          step.activityName.toLowerCase().includes(q) ||
          step.decision.toLowerCase().includes(q) ||
          step.detail.toLowerCase().includes(q);
        if (!matchText) return;
        list.push({
          key: `${proc.id}-${index}`,
          processId: proc.id,
          processCode: proc.code,
          endEvent: proc.endEvent,
          ...step,
        });
      });
    });
    return list.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  }, [processes, selectedProcessId, laneFilter, query]);

  return (
    <div className="stack-lg">
      <div className="card stack-md">
        <div className="card-header" style={{ marginBottom: 0 }}>
          <div>
            <h2 className="card-title">Auditoría y trazabilidad integral del BPM</h2>
            <p className="card-subtitle">
              Consulta histórica de actividades, responsables por carril, decisiones y eventos de cierre
            </p>
          </div>
          {selectedProcessId !== 'TODOS' && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onOpenInWorkflow(selectedProcessId)}
            >
              Abrir solicitud en el flujo BPM
            </button>
          )}
        </div>

        <div className="filter-toolbar">
          <input
            type="search"
            className="form-input search-box"
            placeholder="Buscar por código de solicitud, actividad, decisión o detalle..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <select
            className="form-select"
            style={{ width: 'auto', minWidth: '210px' }}
            value={selectedProcessId}
            onChange={(e) => setSelectedProcessId(e.target.value)}
          >
            <option value="TODOS">Todas las solicitudes ({processes.length})</option>
            {processes.map((p) => (
              <option key={p.id} value={p.id}>
                {p.code} — {p.endEvent ? BPM_END_EVENTS[p.endEvent]?.label : 'En proceso'}
              </option>
            ))}
          </select>
          <select
            className="form-select"
            style={{ width: 'auto', minWidth: '185px' }}
            value={laneFilter}
            onChange={(e) => setLaneFilter(e.target.value)}
          >
            <option value="TODOS">Todos los carriles</option>
            <option value="VENTAS">Carril 1: Ventas</option>
            <option value="PROPIETARIOS">Carril 2: Propietarios</option>
            <option value="SIG">Carril 3: SIG</option>
          </select>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Fecha / Hora</th>
                <th>Solicitud</th>
                <th>Act.</th>
                <th>Carril</th>
                <th>Actividad BPM</th>
                <th>Decisión / Compuerta</th>
                <th>Resultado</th>
                <th>Detalle</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan="8" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                    No hay eventos registrados para los filtros seleccionados.
                  </td>
                </tr>
              ) : (
                rows.map((r) => {
                  const lane = BPM_LANES[r.lane];
                  return (
                    <tr key={r.key}>
                      <td style={{ whiteSpace: 'nowrap' }}>{formatDateTime(r.timestamp)}</td>
                      <td><code>{r.processCode}</code></td>
                      <td><strong>#{r.activityNumber}</strong></td>
                      <td>
                        <span className={`badge ${lane?.badgeClass || 'badge-neutral'}`}>
                          {lane?.shortName || r.lane}
                        </span>
                      </td>
                      <td>{r.activityName}</td>
                      <td>{r.decision}</td>
                      <td><strong>{r.outcome}</strong></td>
                      <td>{r.detail}</td>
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
