import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import SupportChatWidget from './components/SupportChatWidget';
import Home from './pages/Home';
import Services from './pages/Services';
import Packages from './pages/Packages';
import { About, Contact, Privacy, Terms } from './pages/InfoPages';
import Book from './pages/Book';
import TrackBooking from './pages/TrackBooking';
import VerifyReport from './pages/VerifyReport';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Dashboard from './pages/Dashboard';
import InspectorDashboard from './pages/InspectorDashboard';
import AdminDashboard from './pages/AdminDashboard';

function ProtectedRoute({ allowedRoles, redirectTo = '/login', children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-300 text-sm">
        Verifying secure session...
      </div>
    );
  }
  if (!user) return <Navigate to={redirectTo} replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    if (user.role === 'Admin') return <Navigate to="/admin" replace />;
    if (user.role === 'Inspector') return <Navigate to="/inspector" replace />;
    return <Navigate to="/dashboard" replace />;
  }
  return children;
}

function ClientShell({ children }) {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
      <SupportChatWidget />
    </div>
  );
}

function AppRoutes() {
  const { user } = useAuth();
  const redirectHomeForRole = () => {
    if (user?.role === 'Admin') return '/admin';
    if (user?.role === 'Inspector') return '/inspector';
    return '/dashboard';
  };

  return (
    <Routes>
      {/* Dedicated Standalone Admin Panel (Only Admin Can Access) */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={['Admin']} redirectTo="/admin/login">
            <AdminDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/login"
        element={user?.role === 'Admin' ? <Navigate to="/admin" replace /> : <Login adminOnly />}
      />

      {/* Client Website & Portals */}
      <Route path="/" element={<ClientShell><Home /></ClientShell>} />
      <Route path="/services" element={<ClientShell><Services /></ClientShell>} />
      <Route path="/packages" element={<ClientShell><Packages /></ClientShell>} />
      <Route path="/about" element={<ClientShell><About /></ClientShell>} />
      <Route path="/contact" element={<ClientShell><Contact /></ClientShell>} />
      <Route path="/privacy" element={<ClientShell><Privacy /></ClientShell>} />
      <Route path="/terms" element={<ClientShell><Terms /></ClientShell>} />
      <Route path="/book" element={<ClientShell><Book /></ClientShell>} />
      <Route path="/track" element={<ClientShell><TrackBooking /></ClientShell>} />
      <Route path="/verify" element={<ClientShell><VerifyReport /></ClientShell>} />
      <Route path="/verify/:code" element={<ClientShell><VerifyReport /></ClientShell>} />
      <Route path="/login" element={<ClientShell>{user ? <Navigate to={redirectHomeForRole()} replace /> : <Login />}</ClientShell>} />
      <Route path="/signup" element={<ClientShell>{user ? <Navigate to={redirectHomeForRole()} replace /> : <Signup />}</ClientShell>} />

      <Route
        path="/dashboard"
        element={
          <ClientShell>
            <ProtectedRoute allowedRoles={['Customer', 'Admin']}>
              <Dashboard />
            </ProtectedRoute>
          </ClientShell>
        }
      />
      <Route
        path="/inspector"
        element={
          <ClientShell>
            <ProtectedRoute allowedRoles={['Inspector', 'Admin']}>
              <InspectorDashboard />
            </ProtectedRoute>
          </ClientShell>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <AppRoutes />
      </Router>
    </AuthProvider>
  );
}

export default App;
