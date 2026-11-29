import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { useTheme } from '../context/ThemeContext';
import {
  invalidateTransactionRelatedQueries,
  usePendingCount,
} from '../hooks/queries/useTransactionQueries';

import Sidebar from './Sidebar';
import Topbar from './Topbar';
import ImportModal from './ImportModal';
import InitialBalanceModal from './InitialBalanceModal';
import { ErrorBoundary } from './ErrorBoundary';
import { pageTitle } from '../navigation';

const DashboardPage = lazy(() => import('../pages/DashboardPage'));
const PendingPage = lazy(() => import('../pages/PendingPage'));
const HistoryPage = lazy(() => import('../pages/HistoryPage'));
const CategoriesPage = lazy(() => import('../pages/CategoriesPage'));
const SettingsPage = lazy(() => import('../pages/SettingsPage'));
const HelpPage = lazy(() => import('../pages/HelpPage'));

function PageFallback() {
  return (
    <div className="loading-page" role="status" aria-live="polite">
      <span className="spinner" /> Carregando...
    </div>
  );
}

export default function AppContent() {
  const location = useLocation();
  const qc = useQueryClient();
  const [showImport, setShowImport] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const { data: pendingCount = 0 } = usePendingCount();

  const title = pageTitle(location.pathname);
  const closeSidebar = useCallback(() => setIsSidebarOpen(false), []);

  useEffect(() => {
    document.title = title === 'FinanceTracker' ? title : `${title} · FinanceTracker`;
  }, [title]);

  const handleImportSuccess = () => {
    void invalidateTransactionRelatedQueries(qc);
  };

  return (
    <div className="app-layout">
      <Sidebar
        pendingCount={pendingCount}
        isOpen={isSidebarOpen}
        onClose={closeSidebar}
      />

      <div className="main-content">
        <Topbar
          title={title}
          onImportClick={() => setShowImport(true)}
          theme={theme}
          toggleTheme={toggleTheme}
          onMenuClick={() => setIsSidebarOpen(true)}
        />

        <main className="page-content">
          {/* Per-page boundary: a crash on one page doesn't take down the layout,
              and navigating elsewhere (new key) recovers from it. */}
          <ErrorBoundary key={location.pathname} variant="page">
          <Suspense fallback={<PageFallback />}>
            <Routes>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/pending" element={<PendingPage />} />
              <Route path="/history" element={<HistoryPage />} />
              <Route path="/categories" element={<CategoriesPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/help" element={<HelpPage />} />
            </Routes>
          </Suspense>
          </ErrorBoundary>
        </main>
      </div>

      {showImport && (
        <ImportModal onClose={() => setShowImport(false)} onSuccess={handleImportSuccess} />
      )}

      <InitialBalanceModal />
    </div>
  );
}
