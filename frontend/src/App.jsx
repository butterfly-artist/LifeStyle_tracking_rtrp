import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import api from './utils/api';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import LogEntry from './pages/LogEntry';
import SleepAnalysis from './pages/SleepAnalysis';
import History from './pages/History';
import Goals from './pages/Goals';
import { Login, Register } from './pages/Auth';
import { GoogleOAuthProvider } from '@react-oauth/google';

const CLIENT_ID = '590302450549-ujlocoqlsogf6jp3vml8c6asaebkuq3u.apps.googleusercontent.com';

const ProtectedRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  if (!token) return <Navigate to="/login" replace />;
  return children;
};

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorInfo: null };
  }
  static getDerivedStateFromError(error) { return { hasError: true }; }
  componentDidCatch(error, errorInfo) { console.error(error, errorInfo); }
  render() {
    if (this.state.hasError) return <div className="text-red-500 p-8">Something went wrong. Refresh the page.</div>;
    return this.props.children;
  }
}

const Layout = ({ user, setUser }) => {
  const navigate = useNavigate();
  const handleLogout = () => {
    localStorage.removeItem('token');
    setUser(null);
    navigate('/login');
  };

  return (
    <div className="flex h-screen overflow-hidden bg-[#f8fafc]">
      <Sidebar user={user} onLogout={handleLogout} />
      <main className="flex-1 overflow-y-auto w-full">
        <div className="p-4 md:p-8 mt-14 md:mt-0">
          <ErrorBoundary>
            <Routes>
              <Route path="/dashboard" element={<Dashboard user={user} />} />
              <Route path="/log" element={<LogEntry user={user} />} />
              <Route path="/sleep" element={<SleepAnalysis />} />
              <Route path="/history" element={<History />} />
              <Route path="/goals" element={<Goals />} />
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </ErrorBoundary>
        </div>
      </main>
    </div>
  );
};

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const verifyToken = async () => {
      const token = localStorage.getItem('token');
      if (token) {
        try {
          const res = await api.get('/auth/me');
          setUser(res.data);
        } catch (e) {
          localStorage.removeItem('token');
        }
      }
      setLoading(false);
    };
    verifyToken();
  }, []);

  if (loading) return <div className="h-screen flex items-center justify-center bg-[#f8fafc]">Loading...</div>;

  return (
    <GoogleOAuthProvider clientId={CLIENT_ID}>
      <Router>
        <Routes>
          <Route path="/login" element={user ? <Navigate to="/dashboard" replace /> : <Login setUser={setUser} />} />
          <Route path="/register" element={user ? <Navigate to="/dashboard" replace /> : <Register setUser={setUser} />} />

          <Route path="/*" element={
            <ProtectedRoute>
              <Layout user={user} setUser={setUser} />
            </ProtectedRoute>
          } />
        </Routes>
      </Router>
    </GoogleOAuthProvider>
  );
}
