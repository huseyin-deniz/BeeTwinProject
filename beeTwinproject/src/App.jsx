import React, { useEffect } from 'react';
import {
  Routes,
  Route,
  useLocation
} from 'react-router-dom';

import './css/style.css';
import './charts/ChartjsConfig';

// Import pages
import Dashboard from './pages/Dashboard';
import WelcomingPage from './pages/WelcomingPage';
import UserProfile from './pages/UserProfile';
import AdminPanel from './pages/AdminPanel';
import ResetPasswordPage from './pages/ResetPasswordPage';
import HiveManagement from './pages/HiveManagement';
import ApiaryList from './pages/ApiaryList';
import ApiaryDetail from './pages/ApiaryDetail';

// Import the new unified management page
import UnifiedApiaryManagement from './pages/UnifiedApiaryManagement';

// Import configuration pages
import ApiaryManagement from './pages/configuration/ApiaryManagement';
import HiveManagementConfig from './pages/configuration/HiveManagement';
import SensorSettings from './pages/configuration/SensorSettings';

// Import maintenance pages
import HiveInspection from './pages/maintenance/HiveInspection';

// Import auth components
import { AuthProvider } from './contexts/AuthContext';
import AdminRoute from './components/AdminRoute';
import BeekeeperRoute from './components/BeekeeperRoute';

function App() {
  const location = useLocation();

  useEffect(() => {
    document.querySelector('html').style.scrollBehavior = 'auto'
    window.scroll({ top: 0 })
    document.querySelector('html').style.scrollBehavior = ''
  }, [location.pathname]);

  return (
    <AuthProvider>
      <Routes>
        <Route exact path="/" element={<WelcomingPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />

        {/* Beekeeper ve Admin için korumalı route'lar */}
        <Route path="/dashboard" element={
          <BeekeeperRoute>
            <Dashboard />
          </BeekeeperRoute>
        } />

        {/* 🎯 NEW: Unified Apiary Management - Tek sayfa tüm işlemler */}
        <Route path="/management" element={
          <BeekeeperRoute>
            <UnifiedApiaryManagement />
          </BeekeeperRoute>
        } />

        <Route path="/apiaries" element={
          <BeekeeperRoute>
            <ApiaryList />
          </BeekeeperRoute>
        } />
        <Route path="/apiaries/:apiaryId/detail" element={
          <BeekeeperRoute>
            <ApiaryDetail />
          </BeekeeperRoute>
        } />
        <Route path="/apiaries/:apiaryId/hives" element={
          <BeekeeperRoute>
            <HiveManagement />
          </BeekeeperRoute>
        } />
        <Route path="/hive-management" element={
          <BeekeeperRoute>
            <HiveManagement />
          </BeekeeperRoute>
        } />
        <Route path="/hive-management/:apiaryId" element={
          <BeekeeperRoute>
            <HiveManagement />
          </BeekeeperRoute>
        } />
        <Route path="/profile" element={
          <BeekeeperRoute>
            <UserProfile />
          </BeekeeperRoute>
        } />
        <Route path="/hives" element={
          <BeekeeperRoute>
            <HiveManagement />
          </BeekeeperRoute>
        } />

        {/* Configuration Routes */}
        <Route path="/configuration/apiaries" element={
          <BeekeeperRoute>
            <ApiaryManagement />
          </BeekeeperRoute>
        } />
        <Route path="/configuration/hives" element={
          <BeekeeperRoute>
            <HiveManagementConfig />
          </BeekeeperRoute>
        } />
        <Route path="/configuration/sensors" element={
          <BeekeeperRoute>
            <SensorSettings />
          </BeekeeperRoute>
        } />

        {/* Bakım & Muayene */}
        <Route path="/maintenance/inspection" element={
          <BeekeeperRoute>
            <HiveInspection />
          </BeekeeperRoute>
        } />

        {/* Sadece Admin için */}
        <Route path="/admin-panel" element={
          <AdminRoute>
            <AdminPanel />
          </AdminRoute>
        } />
      </Routes>
    </AuthProvider>
  );
}

export default App;