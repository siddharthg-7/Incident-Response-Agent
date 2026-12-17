import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from './layouts/Layout';
import { LoadingScreen } from './components/common';

const DashboardPage = lazy(() =>
  import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const IncidentsPage = lazy(() =>
  import('./pages/IncidentsPage').then((m) => ({ default: m.IncidentsPage }))
);
const IncidentDetailPage = lazy(() =>
  import('./pages/IncidentDetailPage').then((m) => ({ default: m.IncidentDetailPage }))
);
const MemoryPage = lazy(() =>
  import('./pages/MemoryPage').then((m) => ({ default: m.MemoryPage }))
);
const LearningPage = lazy(() =>
  import('./pages/LearningPage').then((m) => ({ default: m.LearningPage }))
);
const ProjectDashboardPage = lazy(() =>
  import('./pages/ProjectDashboardPage').then((m) => ({ default: m.ProjectDashboardPage }))
);
const AuditTrailPage = lazy(() =>
  import('./pages/AuditTrailPage').then((m) => ({ default: m.AuditTrailPage }))
);

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <Suspense
        fallback={
          <LoadingScreen
            fullScreen
            message="Loading Sentinel workspace"
            subtitle="Preparing incident queue, project dashboards, and Hindsight memory banks"
          />
        }
      >
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="incidents" element={<IncidentsPage />} />
            <Route path="incidents/:id" element={<IncidentDetailPage />} />
            <Route path="memory" element={<MemoryPage />} />
            <Route path="learning" element={<LearningPage />} />
            <Route path="audit" element={<AuditTrailPage />} />
            <Route path="projects/:projectId" element={<ProjectDashboardPage />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
};

export default App;
