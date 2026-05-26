import { useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth, ProtectedRoute } from './context/AuthContext';

// Layout
import Sidebar from './components/layout/Sidebar';
import Navbar from './components/layout/Navbar';

// Pages
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Reports from './pages/Reports';
import ReportDetails from './pages/ReportDetails';
import Analytics from './pages/Analytics';
import Workers from './pages/Workers';
import Complaints from './pages/Complaints';
import Settings from './pages/Settings';
import SubmitReport from './pages/SubmitReport';
import FieldWorker from './pages/FieldWorker';
import LiveMap from './pages/LiveMap';
import RoadHealth from './pages/RoadHealth';
import RiskZones from './pages/RiskZones';

export default function App() {
  const { isAuthenticated, user } = useAuth();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const toggleSidebar = () => {
    setSidebarCollapsed(!sidebarCollapsed);
  };

  if (!isAuthenticated) {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  // Redirect if worker lands on admin dashboard, or vice versa
  const getHomeRedirect = () => {
    if (user?.role === 'WORKER') {
      return <Navigate to="/field-worker" replace />;
    }
    return <Navigate to="/dashboard" replace />;
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#141B13' }}>
      {/* Sidebar */}
      <Sidebar collapsed={sidebarCollapsed} onToggle={toggleSidebar} />

      {/* Main Content Area */}
      <div
        style={{
          flex: 1,
          marginLeft: sidebarCollapsed ? '70px' : '260px',
          paddingTop: '64px', // height of navbar
          transition: 'margin-left 0.3s ease-in-out',
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Top Navbar */}
        <Navbar sidebarCollapsed={sidebarCollapsed} />

        {/* Page Body Router */}
        <div style={{ flex: 1, position: 'relative' }}>
          <Routes>
            {/* Dashboard Redirect */}
            <Route path="/" element={getHomeRedirect()} />
            
            {/* Admin/Citizen Views */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  {user?.role === 'WORKER' ? <Navigate to="/field-worker" replace /> : <Dashboard />}
                </ProtectedRoute>
              }
            />
            <Route
              path="/live-map"
              element={
                <ProtectedRoute>
                  <LiveMap />
                </ProtectedRoute>
              }
            />
            <Route
              path="/road-health"
              element={
                <ProtectedRoute>
                  <RoadHealth />
                </ProtectedRoute>
              }
            />
            <Route
              path="/risk-zones"
              element={
                <ProtectedRoute>
                  <RiskZones />
                </ProtectedRoute>
              }
            />
            <Route
              path="/reports"
              element={
                <ProtectedRoute>
                  <Reports />
                </ProtectedRoute>
              }
            />
            <Route
              path="/reports/:id"
              element={
                <ProtectedRoute>
                  <ReportDetails />
                </ProtectedRoute>
              }
            />
            <Route
              path="/analytics"
              element={
                <ProtectedRoute>
                  <Analytics />
                </ProtectedRoute>
              }
            />
            <Route
              path="/workers"
              element={
                <ProtectedRoute>
                  <Workers />
                </ProtectedRoute>
              }
            />
            <Route
              path="/complaints"
              element={
                <ProtectedRoute>
                  <Complaints />
                </ProtectedRoute>
              }
            />
            <Route
              path="/settings"
              element={
                <ProtectedRoute>
                  <Settings />
                </ProtectedRoute>
              }
            />
            <Route
              path="/submit-report"
              element={
                <ProtectedRoute>
                  <SubmitReport />
                </ProtectedRoute>
              }
            />

            {/* Worker Views */}
            <Route
              path="/field-worker"
              element={
                <ProtectedRoute>
                  {user?.role === 'WORKER' ? <FieldWorker /> : <Navigate to="/dashboard" replace />}
                </ProtectedRoute>
              }
            />

            {/* Catch-all Redirect */}
            <Route path="*" element={getHomeRedirect()} />
          </Routes>
        </div>
      </div>
    </div>
  );
}
