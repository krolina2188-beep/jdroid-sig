import React from 'react';
import { BPM_ACTIVITIES, BPM_END_EVENTS, BPM_LANES, BPM_STAGES } from '../../services/bpmEngine.js';
import { formatDateTime } from '../../services/formatters.js';

export function BpmTracker({ process }) {
  const stageOrder = ['01', '02', '03', '04', '05'];
  const activeStageIndex = stageOrder.indexOf(process.currentStage);
  const currentActivity = BPM_ACTIVITIES[process.currentActivity];
  const activeLane = BPM_LANES[process.activeLane];
  const endMeta = process.endEvent ? BPM_END_EVENTS[process.endEvent] : null;

  return (
    <div className="stack-md">
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              Solicitud {process.code}{' '}
              {endMeta ? (
                <span className={`badge badge-${endMeta.tone}`}>{endMeta.label}</span>
              ) : (
                <span className="badge badge-info">En ejecución</span>
              )}
            </h2>
            <p className="card-subtitle">
              Actividad actual: <strong>N.º {currentActivity?.number}</strong> — {currentActivity?.name}
            </p>
          </div>
          {activeLane && (
            <span className={`badge ${activeLane.badgeClass}`}>
              Responsable: {activeLane.name}
            </span>
          )}
        </div>

        <div className="bpm-stepper" aria-label="Etapas del proceso BPM">
          {BPM_STAGES.map((stage, idx) => {
            const isCurrent = stage.id === process.currentStage && process.status === 'EN_PROCESO';
            const isDone =
              process.status === 'FINALIZADO'
                ? idx <= activeStageIndex
                : idx < activeStageIndex;
            return (
              <div
                key={stage.id}
                className={`bpm-step ${isCurrent ? 'is-active' : ''} ${isDone ? 'is-done' : ''}`}
              >
                <div className="bpm-step-num">ETAPA {stage.id}</div>
                <div className="bpm-step-title">{stage.title}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                  {stage.summary}
                </div>
              </div>
            );
          })}
        </div>

        <div
          style={{
            marginTop: '0.9rem',
            display: 'flex',
            gap: '0.5rem',
            flexWrap: 'wrap',
            alignItems: 'center',
          }}
        >
          <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
            Carriles del Pool JDROID:
          </span>
          {Object.values(BPM_LANES).map((lane) => (
            <span
              key={lane.id}
              className={`badge ${lane.badgeClass}`}
              style={{
                opacity: process.activeLane === lane.id ? 1 : 0.65,
                outline: process.activeLane === lane.id ? '2px solid currentColor' : 'none',
              }}
            >
              {lane.name}
            </span>
          ))}
        </div>
      </div>

      {process.trace.length > 0 && (
        <div className="card">
          <div className="card-header" style={{ marginBottom: '0.5rem' }}>
            <h3 className="card-title" style={{ fontSize: '0.95rem' }}>
              Bitácora en vivo de esta solicitud ({process.trace.length} eventos)
            </h3>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Hora</th>
                  <th>Act.</th>
                  <th>Carril</th>
                  <th>Actividad BPM</th>
                  <th>Decisión / Compuerta</th>
                  <th>Resultado</th>
                  <th>Detalle</th>
                </tr>
              </thead>
              <tbody>
                {[...process.trace].reverse().map((item, idx) => {
                  const lane = BPM_LANES[item.lane];
                  return (
                    <tr key={`${item.timestamp}-${idx}`}>
                      <td style={{ whiteSpace: 'nowrap' }}>{formatDateTime(item.timestamp)}</td>
                      <td>
                        <strong>#{item.activityNumber}</strong>
                      </td>
                      <td>
                        <span className={`badge ${lane?.badgeClass || 'badge-neutral'}`}>
                          {lane?.shortName || item.lane}
                        </span>
                      </td>
                      <td>{item.activityName}</td>
                      <td>{item.decision}</td>
                      <td>
                        <strong>{item.outcome}</strong>
                      </td>
                      <td>{item.detail}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
