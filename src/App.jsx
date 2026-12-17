import React, { useEffect, useState } from 'react';
import {
  authorizeAndSyncInventory,
  closeWithoutStock,
  completeDeliveryAndUpdateStock,
  confirmOrderAcceptance,
  createProcessInstance,
  resolveValidationRejection,
  submitPaymentDetails,
  submitRequestAndSearch,
  validateSaleTransaction,
  verifyPhysicalStock,
} from './services/bpmEngine.js';
import { generateId } from './services/formatters.js';
import {
  loadAllState,
  nextProcessCode,
  nextReceiptNumber,
  resetDemoData,
  saveAdjustments,
  saveProcesses,
  saveProducts,
  saveSales,
} from './services/storageService.js';
import { Sidebar } from './components/layout/Sidebar.jsx';
import { Topbar } from './components/layout/Topbar.jsx';
import { BpmWorkflowView } from './components/bpm/BpmWorkflowView.jsx';
import { DashboardView } from './components/dashboard/DashboardView.jsx';
import { InventoryView } from './components/inventory/InventoryView.jsx';
import { SalesHistoryView } from './components/sales/SalesHistoryView.jsx';
import { ReceiptModal } from './components/sales/ReceiptModal.jsx';
import { AuditLogView } from './components/audit/AuditLogView.jsx';

const VALID_VIEWS = ['bpm', 'dashboard', 'inventory', 'sales', 'audit'];

function readHashView() {
  if (typeof window === 'undefined') return 'bpm';
  const raw = window.location.hash.replace('#', '').trim();
  return VALID_VIEWS.includes(raw) ? raw : 'bpm';
}

export function App() {
  const [state, setState] = useState(() => loadAllState());
  const [activeView, setActiveView] = useState(() => readHashView());
  const [activeRole, setActiveRole] = useState('DEMO_ADMIN');
  const [activeProcessId, setActiveProcessId] = useState(() => {
    const initial = loadAllState();
    const inProgress = initial.processes.find((p) => p.status === 'EN_PROCESO');
    return inProgress?.id || initial.processes[0]?.id || null;
  });
  const [receiptSale, setReceiptSale] = useState(null);
  const [bannerMessage, setBannerMessage] = useState(null);

  useEffect(() => {
    const handleHashChange = () => {
      setActiveView(readHashView());
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const navigateTo = (view) => {
    setActiveView(view);
    if (typeof window !== 'undefined') {
      window.location.hash = view;
    }
  };

  const updateProcesses = (nextProcesses) => {
    saveProcesses(nextProcesses);
    setState((prev) => ({ ...prev, processes: nextProcesses }));
  };

  const replaceProcess = (updatedProcess) => {
    const nextProcesses = state.processes.map((p) =>
      p.id === updatedProcess.id ? updatedProcess : p
    );
    updateProcesses(nextProcesses);
  };

  const activeProcess =
    state.processes.find((p) => p.id === activeProcessId) || null;

  const handleStartNewProcess = () => {
    const code = nextProcessCode(state.processes);
    const created = createProcessInstance(code);
    const nextProcesses = [created, ...state.processes];
    updateProcesses(nextProcesses);
    setActiveProcessId(created.id);
    setBannerMessage({
      tone: 'info',
      text: `Nueva solicitud ${created.code} iniciada en el Carril 1 (Personal de ventas).`,
    });
    navigateTo('bpm');
  };

  const handleResetDemo = () => {
    const fresh = resetDemoData();
    setState(fresh);
    setActiveProcessId(fresh.processes[0]?.id || null);
    setReceiptSale(null);
    setBannerMessage({
      tone: 'success',
      text: 'Datos ficticios de demostración restaurados correctamente en LocalStorage.',
    });
  };

  const runSafely = (fn) => {
    try {
      setBannerMessage(null);
      fn();
    } catch (err) {
      setBannerMessage({
        tone: 'danger',
        text: err instanceof Error ? err.message : 'Ocurrió un error al procesar la actividad BPM.',
      });
    }
  };

  const handleSubmitRequest = (payload) =>
    runSafely(() => {
      if (!activeProcess) return;
      const updated = submitRequestAndSearch(activeProcess, state.products, payload);
      replaceProcess(updated);
    });

  const handleVerifyPhysical = (payload) =>
    runSafely(() => {
      if (!activeProcess) return;
      const updated = verifyPhysicalStock(activeProcess, payload);
      replaceProcess(updated);
    });

  const handleAuthorizeAdjustment = (payload) =>
    runSafely(() => {
      if (!activeProcess) return;
      const result = authorizeAndSyncInventory(activeProcess, state.products, payload);
      const nextProcesses = state.processes.map((p) =>
        p.id === result.process.id ? result.process : p
      );
      const nextAdjustments = [result.adjustmentRecord, ...state.adjustments];
      saveProducts(result.products);
      saveProcesses(nextProcesses);
      saveAdjustments(nextAdjustments);
      setState((prev) => ({
        ...prev,
        products: result.products,
        processes: nextProcesses,
        adjustments: nextAdjustments,
      }));
    });

  const handleCloseNoStock = (payload) =>
    runSafely(() => {
      if (!activeProcess) return;
      const updated = closeWithoutStock(activeProcess, payload);
      replaceProcess(updated);
    });

  const handleConfirmAcceptance = (payload) =>
    runSafely(() => {
      if (!activeProcess) return;
      const updated = confirmOrderAcceptance(activeProcess, payload);
      replaceProcess(updated);
    });

  const handleSubmitPayment = (payload) =>
    runSafely(() => {
      if (!activeProcess) return;
      const updated = submitPaymentDetails(activeProcess, payload);
      replaceProcess(updated);
    });

  const handleRunValidation = (options) =>
    runSafely(() => {
      if (!activeProcess) return;
      const result = validateSaleTransaction(
        activeProcess,
        state.products,
        () => nextReceiptNumber(state.sales),
        options
      );
      const nextProcesses = state.processes.map((p) =>
        p.id === result.process.id ? result.process : p
      );
      if (result.saleRecord) {
        const nextSales = [result.saleRecord, ...state.sales];
        saveSales(nextSales);
        saveProcesses(nextProcesses);
        setState((prev) => ({
          ...prev,
          sales: nextSales,
          processes: nextProcesses,
        }));
      } else {
        updateProcesses(nextProcesses);
      }
    });

  const handleResolveRejection = (payload) =>
    runSafely(() => {
      if (!activeProcess) return;
      const updated = resolveValidationRejection(activeProcess, payload);
      replaceProcess(updated);
    });

  const handleCompleteDelivery = () =>
    runSafely(() => {
      if (!activeProcess) return;
      const result = completeDeliveryAndUpdateStock(
        activeProcess,
        state.products,
        state.sales
      );
      const nextProcesses = state.processes.map((p) =>
        p.id === result.process.id ? result.process : p
      );
      saveProducts(result.products);
      saveSales(result.sales);
      saveProcesses(nextProcesses);
      setState((prev) => ({
        ...prev,
        products: result.products,
        sales: result.sales,
        processes: nextProcesses,
      }));
    });

  const handleManualAdjustStock = (productId, newStockCount, authorizedBy, notes) => {
    const product = state.products.find((p) => p.id === productId);
    if (!product) return;
    const prevStock = product.systemStock;
    const nextProducts = state.products.map((p) =>
      p.id === productId ? { ...p, systemStock: newStockCount, physicalStock: newStockCount } : p
    );
    const adj = {
      id: generateId('ADJ'),
      processId: 'MANUAL-INV',
      sku: product.sku,
      productName: product.name,
      previousSystemStock: prevStock,
      newSystemStock: newStockCount,
      difference: newStockCount - prevStock,
      authorizedBy,
      notes,
      timestamp: new Date().toISOString(),
    };
    const nextAdjustments = [adj, ...state.adjustments];
    saveProducts(nextProducts);
    saveAdjustments(nextAdjustments);
    setState((prev) => ({
      ...prev,
      products: nextProducts,
      adjustments: nextAdjustments,
    }));
    setBannerMessage({
      tone: 'success',
      text: `Inventario de ${product.sku} actualizado a ${newStockCount} u. por ${authorizedBy}.`,
    });
  };

  const handleAddProduct = (prodData) => {
    const created = {
      id: generateId('PRD'),
      ...prodData,
      active: true,
    };
    const nextProducts = [created, ...state.products];
    saveProducts(nextProducts);
    setState((prev) => ({ ...prev, products: nextProducts }));
    setBannerMessage({
      tone: 'success',
      text: `Producto ${created.sku} (${created.name}) agregado al catálogo del SIG.`,
    });
  };

  const activeProcessCount = state.processes.filter((p) => p.status === 'EN_PROCESO').length;
  const lowStockCount = state.products.filter((p) => p.systemStock <= p.minStock).length;

  return (
    <div className="app-shell">
      <Sidebar
        activeView={activeView}
        onSelectView={navigateTo}
        activeProcessCount={activeProcessCount}
        lowStockCount={lowStockCount}
        salesCount={state.sales.length}
      />

      <div className="main-area">
        <Topbar
          activeView={activeView}
          activeProcess={activeProcess}
          activeRole={activeRole}
          onChangeRole={setActiveRole}
          onStartNewProcess={handleStartNewProcess}
          onResetDemo={handleResetDemo}
        />

        <main className="page-content">
          {bannerMessage && (
            <div
              className={`alert alert-${bannerMessage.tone}`}
              style={{
                marginBottom: '1rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '1rem',
              }}
            >
              <span>{bannerMessage.text}</span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setBannerMessage(null)}
              >
                Ocultar
              </button>
            </div>
          )}

          {activeView === 'bpm' && (
            <BpmWorkflowView
              processes={state.processes}
              activeProcess={activeProcess}
              activeRole={activeRole}
              onChangeRole={setActiveRole}
              products={state.products}
              sales={state.sales}
              onSelectProcess={setActiveProcessId}
              onStartNewProcess={handleStartNewProcess}
              onSubmitRequest={handleSubmitRequest}
              onVerifyPhysical={handleVerifyPhysical}
              onAuthorizeAdjustment={handleAuthorizeAdjustment}
              onCloseNoStock={handleCloseNoStock}
              onConfirmAcceptance={handleConfirmAcceptance}
              onSubmitPayment={handleSubmitPayment}
              onRunValidation={handleRunValidation}
              onResolveRejection={handleResolveRejection}
              onCompleteDelivery={handleCompleteDelivery}
              onOpenReceipt={setReceiptSale}
            />
          )}

          {activeView === 'dashboard' && (
            <DashboardView
              products={state.products}
              sales={state.sales}
              processes={state.processes}
              adjustments={state.adjustments}
              onNavigate={navigateTo}
              onOpenReceipt={setReceiptSale}
            />
          )}

          {activeView === 'inventory' && (
            <InventoryView
              products={state.products}
              adjustments={state.adjustments}
              activeRole={activeRole}
              onChangeRole={setActiveRole}
              onManualAdjustStock={handleManualAdjustStock}
              onAddProduct={handleAddProduct}
            />
          )}

          {activeView === 'sales' && (
            <SalesHistoryView
              sales={state.sales}
              processes={state.processes}
              onOpenReceipt={setReceiptSale}
              onInspectProcess={(procId) => {
                setActiveProcessId(procId);
                navigateTo('bpm');
              }}
            />
          )}

          {activeView === 'audit' && (
            <AuditLogView
              processes={state.processes}
              onOpenInWorkflow={(procId) => {
                setActiveProcessId(procId);
                navigateTo('bpm');
              }}
            />
          )}
        </main>
      </div>

      <ReceiptModal sale={receiptSale} onClose={() => setReceiptSale(null)} />
    </div>
  );
}

export default App;
