import { useLayoutEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { DogProvider, useDogs } from './context/DogContext';
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';
import Navbar from './components/Navbar';
import DogsList from './pages/DogsList';
import DogRegistration from './pages/DogRegistration';
import Trends from './pages/Trends';
import LocationTracker from './pages/LocationTracker';
import ChatWidget from './components/ChatWidget';
import AdminLayout from './layouts/AdminLayout';
import AdminRegister from './pages/admin/AdminRegister';
import AdminDashboard from './pages/admin/AdminDashboard';
import UserManagement from './pages/admin/UserManagement';
import DeviceManagement from './pages/admin/DeviceManagement';
import AlertLogs from './pages/admin/AlertLogs';
import AuditLogs from './pages/admin/AuditLogs';
import VetManagement from './pages/admin/VetManagement';
import PartnerIntegrations from './pages/admin/PartnerIntegrations';
import AIGovernance from './pages/admin/AIGovernance';
import RealTimeAnalytics from './pages/admin/RealTimeAnalytics';
import LostPetOps from './pages/admin/LostPetOps';
import ReliabilityCompliance from './pages/admin/ReliabilityCompliance';
import PetCare from './pages/PetCare';
import TeleVet from './pages/TeleVet';
import AiHealth from './pages/AiHealth';

function AppContent() {
  const { token, isAdmin, login, logout } = useAuth();
  const { dogs, selectedDogId, setSelectedDogId, fetchDogs } = useDogs();
  const navigate = useNavigate();
  const location = useLocation();

  const isAdminPath = location.pathname.startsWith('/admin');

  useLayoutEffect(() => {
    if (token) {
      if (isAdmin) {
        if (!isAdminPath && location.pathname === '/login') {
          navigate('/admin/dashboard', { replace: true });
        }
      } else {
        if (isAdminPath) {
          navigate('/dashboard', { replace: true });
        } else if (location.pathname === '/login') {
          navigate('/dashboard', { replace: true });
        }
      }
      fetchDogs();
    }
  }, [token, location.pathname, isAdmin, isAdminPath]);

  if (!token) {
    return <Login onLogin={login} />;
  }

  if (isAdmin && !isAdminPath) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  if (!isAdmin && isAdminPath) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="App">
      <Toaster position="top-right" toastOptions={{ className: 'premium-toast' }} />

      {!isAdminPath && (
        <>
          <Navbar onLogout={logout} />
          <ChatWidget selectedDogId={selectedDogId} />
        </>
      )}

      <Routes>
        {/* User Routes */}
        <Route path="/dashboard" element={<Dashboard dogs={dogs} selectedDogId={selectedDogId} onDogChange={setSelectedDogId} />} />
        <Route path="/dogs" element={<DogsList onUpdate={fetchDogs} />} />
        <Route path="/register" element={<DogRegistration onSuccess={fetchDogs} />} />
        <Route path="/trends/:dogId" element={<Trends />} />
        <Route path="/location/:dogId" element={<LocationTracker />} />
        <Route path="/pet-care" element={<PetCare dogs={dogs} selectedDogId={selectedDogId} onDogChange={setSelectedDogId} />} />
        <Route path="/tele-vet" element={<TeleVet dogs={dogs} selectedDogId={selectedDogId} onDogChange={setSelectedDogId} />} />
        <Route path="/ai-health" element={<AiHealth dogs={dogs} selectedDogId={selectedDogId} onDogChange={setSelectedDogId} />} />

        {/* Admin Routes */}
        <Route path="/admin/register" element={<AdminRegister />} />
        <Route path="/admin" element={<AdminLayout onLogout={logout} />}>
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="users" element={<UserManagement />} />
          <Route path="devices" element={<DeviceManagement />} />
          <Route path="alerts" element={<AlertLogs />} />
          <Route path="logs" element={<AuditLogs />} />
          <Route path="vets" element={<VetManagement />} />
          <Route path="partners" element={<PartnerIntegrations />} />
          <Route path="ai-governance" element={<AIGovernance />} />
          <Route path="analytics" element={<RealTimeAnalytics />} />
          <Route path="lost-pet-ops" element={<LostPetOps />} />
          <Route path="reliability" element={<ReliabilityCompliance />} />
        </Route>

        <Route path="/" element={<Navigate to={isAdminPath ? "/admin/dashboard" : "/dashboard"} replace />} />
        <Route path="*" element={<Navigate to={isAdminPath ? "/admin/dashboard" : "/dashboard"} replace />} />
      </Routes>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <DogProvider>
          <AppContent />
        </DogProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
