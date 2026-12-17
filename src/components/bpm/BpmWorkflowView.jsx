import React from 'react';
import {
  BPM_END_EVENTS,
  BPM_LANES,
  ROLE_PROFILES,
  canRoleExecuteLane,
} from '../../services/bpmEngine.js';
import { formatDateTime } from '../../services/formatters.js';
import { BpmTracker } from './BpmTracker.jsx';
import { StageRequest } from './StageRequest.jsx';
import { StageInventory } from './StageInventory.jsx';
import { StagePayment } from './StagePayment.jsx';
import { StageValidation } from './StageValidation.jsx';
import { StageDelivery } from './StageDelivery.jsx';

export function BpmWorkflowView({
  processes,
  activeProcess,
  activeRole,
  onChangeRole,
  products,
  sales,
  onSelectProcess,
  onStartNewProcess,
  onSubmitRequest,
  onVerifyPhysical,
  onAuthorizeAdjustment,
  onCloseNoStock,
  onConfirmAcceptance,
  onSubmitPayment,
  onRunValidation,
  onResolveRejection,
  onCompleteDelivery,
  onOpenReceipt,
}) {
  const inProgressList = processes.filter((p) => p.status === 'EN_PROCESO');
  const recentFinished = processes.filter((p) => p.status === 'FINALIZADO').slice(0, 5);

  const selectedProduct = activeProcess
    ? products.find((p) => p.id === activeProcess.request.productId) || null
    : null;
  const linkedSale = activeProcess?.saleId
    ? sales.find((s) => s.id === activeProcess.saleId) || null
    : null;

  const endMeta = activeProcess?.endEvent ? BPM_END_EVENTS[activeProcess.endEvent] : null;
  const activeActNum = activeProcess ? Number(activeProcess.currentActivity) : 1;
  const activeStageId = activeProcess ? String(activeProcess.currentStage || '01').padStart(2, '0') : '01';
  const effectiveLane =
    activeProcess?.activeLane ||
    (activeActNum === 4 || activeActNum === 5 ? 'PROPIETARIOS' : 'VENTAS');
  const isRoleAllowed = activeProcess
    ? canRoleExecuteLane(activeRole, effectiveLane)
    : true;
  const activeLaneMeta = activeProcess ? BPM_LANES[String(effectiveLane).toUpperCase()] : null;
  const currentRoleMeta = ROLE_PROFILES[activeRole] || ROLE_PROFILES.DEMO_ADMIN;

  const isStage01 = activeStageId === '01' && ![4, 5, 7].includes(activeActNum);
  const isStage02 = activeStageId === '02' || [4, 5, 7].includes(activeActNum);
  const isStage03 = activeStageId === '03' && ![4, 5, 7].includes(activeActNum);
  const isStage04 = activeStageId === '04';
  const isStage05 = activeStageId === '05';

  return (
    <div className="stack-lg">
      <div className="card">
        <div className="card-header" style={{ marginBottom: '0.6rem' }}>
          <div>
            <h2 className="card-title">Solicitudes BPM registradas</h2>
            <p className="card-subtitle">
              Inicia una nueva venta o retoma cualquier instancia activa en su carril correspondiente.
            </p>
          </div>
          <button type="button" className="btn btn-primary btn-sm" onClick={onStartNewProcess}>
            + Nueva solicitud
          </button>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          {inProgressList.map((proc) => (
            <button
              key={proc.id}
              type="button"
              className={`btn btn-sm ${
                activeProcess?.id === proc.id ? 'btn-dark' : 'btn-secondary'
              }`}
              onClick={() => onSelectProcess(proc.id)}
            >
              {proc.code} · Act. {proc.currentActivity} (Activa)
            </button>
          ))}
          {recentFinished.map((proc) => (
            <button
              key={proc.id}
              type="button"
              className={`btn btn-sm ${
                activeProcess?.id === proc.id ? 'btn-dark' : 'btn-secondary'
              }`}
              onClick={() => onSelectProcess(proc.id)}
            >
              {proc.code} · {BPM_END_EVENTS[proc.endEvent]?.label || 'Finalizada'}
            </button>
          ))}
        </div>
      </div>

      {!activeProcess ? (
        <div className="card" style={{ textAlign: 'center', padding: '2.2rem 1rem' }}>
          <h2 className="card-title">No hay una solicitud seleccionada</h2>
          <p className="card-subtitle" style={{ marginBottom: '1rem' }}>
            Crea una nueva solicitud para ejecutar paso a paso las 5 etapas del proceso BPM de JDROID.
          </p>
          <button type="button" className="btn btn-primary" onClick={onStartNewProcess}>
            Iniciar solicitud de cliente (Evento de inicio)
          </button>
        </div>
      ) : (
        <>
          {activeProcess.status === 'EN_PROCESO' && !isRoleAllowed && (
            <div className="card alert alert-warning stack-md">
              <div>
                <strong>Permiso restringido por rol BPM:</strong> La actividad actual (N.º{' '}
                {activeProcess.currentActivity}) corresponde al{' '}
                <strong>{activeLaneMeta?.name}</strong>, pero estás operando como{' '}
                <strong>{currentRoleMeta.shortLabel}</strong>.
              </div>
              <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                {String(effectiveLane).toUpperCase() !== 'SIG' && (
                  <button
                    type="button"
                    className="btn btn-dark btn-sm"
                    onClick={() => onChangeRole(String(effectiveLane).toUpperCase())}
                  >
                    Cambiar a {activeLaneMeta?.shortName}
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => onChangeRole('DEMO_ADMIN')}
                >
                  Activar Modo Demo Completo
                </button>
              </div>
            </div>
          )}

          {activeProcess.status === 'EN_PROCESO' && isRoleAllowed && (
            <>
              {isStage01 && (
                <StageRequest
                  key={`${activeProcess.id}-${activeActNum}`}
                  process={activeProcess}
                  products={products}
                  onSubmit={onSubmitRequest}
                />
              )}

              {isStage02 && (
                <StageInventory
                  key={`${activeProcess.id}-${activeActNum}`}
                  process={activeProcess}
                  product={selectedProduct}
                  onVerifyPhysical={onVerifyPhysical}
                  onAuthorizeAdjustment={onAuthorizeAdjustment}
                  onCloseNoStock={onCloseNoStock}
                />
              )}

              {isStage03 && (
                <StagePayment
                  key={`${activeProcess.id}-${activeActNum}`}
                  process={activeProcess}
                  onConfirmAcceptance={onConfirmAcceptance}
                  onSubmitPayment={onSubmitPayment}
                />
              )}

              {isStage04 && (
                <StageValidation
                  key={`${activeProcess.id}-${activeActNum}`}
                  process={activeProcess}
                  onRunValidation={onRunValidation}
                  onResolveRejection={onResolveRejection}
                />
              )}

              {isStage05 && (
                <StageDelivery
                  key={`${activeProcess.id}-${activeActNum}`}
                  process={activeProcess}
                  sale={linkedSale}
                  onCompleteDelivery={onCompleteDelivery}
                  onOpenReceipt={onOpenReceipt}
                />
              )}
            </>
          )}

          {activeProcess.status === 'FINALIZADO' && endMeta && (
            <div className={`card alert alert-${endMeta.tone}`} style={{ padding: '1.25rem' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '1rem',
                  flexWrap: 'wrap',
                }}
              >
                <div>
                  <div style={{ fontSize: '0.78rem', fontWeight: 800, textTransform: 'uppercase' }}>
                    Evento de finalización BPM · {activeProcess.code}
                  </div>
                  <h2 style={{ margin: '0.25rem 0', fontSize: '1.2rem' }}>{endMeta.label}</h2>
                  <div>{endMeta.description}</div>
                  <div style={{ fontSize: '0.82rem', marginTop: '0.35rem' }}>
                    Cliente: <strong>{activeProcess.request.customerName}</strong> · Producto:{' '}
                    <strong>{activeProcess.request.productName || '—'}</strong> · Cierre:{' '}
                    {formatDateTime(activeProcess.updatedAt)}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                  {linkedSale && (
                    <button
                      type="button"
                      className="btn btn-dark"
                      onClick={() => onOpenReceipt(linkedSale)}
                    >
                      Ver comprobante {linkedSale.receiptNumber}
                    </button>
                  )}
                  <button type="button" className="btn btn-primary" onClick={onStartNewProcess}>
                    + Iniciar nueva solicitud
                  </button>
                </div>
              </div>
            </div>
          )}

          <BpmTracker process={activeProcess} />
        </>
      )}
    </div>
  );
}
