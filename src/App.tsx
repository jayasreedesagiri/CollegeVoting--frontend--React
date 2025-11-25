import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import SinglePageLogin from './components/SinglePageLogin';
import Register from './components/Register';
import ProfessionalStudentDashboard from './components/ProfessionalStudentDashboard';
import ProfessionalAdminDashboard from './components/ProfessionalAdminDashboard';
import AppWrapper from './components/AppWrapper';
import ElectionDetails from './components/ElectionDetails';
import CandidateRegistration from './components/CandidateRegistration';
import Results from './components/Results';
import CreateElection from './components/CreateElection';
import EditElection from './components/EditElection';
import type { UserDto } from './types/index';
import { UserRole } from './types/index';
import './App.css';

// Utility functions outside component to prevent recreation
const normalizeUserRole = (userData: any): UserDto => {
  if (typeof userData.role === 'string') {
    userData.role = userData.role === 'Admin' ? UserRole.Admin : UserRole.Student;
  }
  return userData;
};

const clearAuthData = () => {
  localStorage.removeItem('user');
  localStorage.removeItem('token');
};

function App() {
  const [user, setUser] = useState<UserDto | null>(null);
  const [loading, setLoading] = useState(true);
  const initRef = useRef(false);

  // Initialize user from localStorage only once
  useEffect(() => {
    if (initRef.current) return;
    initRef.current = true;

    const savedUser = localStorage.getItem('user');
    if (savedUser) {
      try {
        const userData = normalizeUserRole(JSON.parse(savedUser));
        setUser(userData);
      } catch (error) {
        clearAuthData();
      }
    }
    setLoading(false);
  }, []);

  const handleLogin = useCallback((userData: UserDto) => {
    const normalizedUser = normalizeUserRole({ ...userData });
    setUser(normalizedUser);
    localStorage.setItem('user', JSON.stringify(normalizedUser));
  }, []);

  const handleLogout = useCallback(() => {
    clearAuthData();
    setUser(null);
  }, []);

  const handleElectionCreated = useCallback(() => {
    // Placeholder for election creation callback
  }, []);

  const handleRegister = useCallback(() => {
    // Placeholder for register callback
  }, []);

  const handleBackToLogin = useCallback(() => {
    // Placeholder for back to login callback
  }, []);

  const LoadingComponent = useMemo(() => (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="loading-spinner w-8 h-8"></div>
    </div>
  ), []);

  if (loading) {
    return LoadingComponent;
  }

  return (
    <Router>
      <div className="App">
        <AppWrapper user={user}>
          <Routes>
          <Route 
            path="/login" 
            element={!user ? <SinglePageLogin onLogin={handleLogin} /> : <Navigate to="/" />} 
          />
          <Route 
            path="/register" 
            element={!user ? <Register onRegister={handleRegister} onBackToLogin={handleBackToLogin} /> : <Navigate to="/" />} 
          />
          <Route 
            path="/" 
            element={user ? (
              user.role === UserRole.Admin ? 
                <ProfessionalAdminDashboard user={user} onLogout={handleLogout} /> : 
                <ProfessionalStudentDashboard user={user} onLogout={handleLogout} />
            ) : <Navigate to="/login" />} 
          />
          <Route 
            path="/election/:id" 
            element={user ? <ElectionDetails user={user} onLogout={handleLogout} /> : <Navigate to="/login" />} 
          />
          <Route 
            path="/results/:electionId" 
            element={user ? <Results user={user} onLogout={handleLogout} /> : <Navigate to="/login" />} 
          />
          <Route 
            path="/register-candidate/:id" 
            element={user ? <CandidateRegistration user={user} onLogout={handleLogout} /> : <Navigate to="/login" />} 
          />
          <Route 
            path="/candidate-register/:id" 
            element={user ? <CandidateRegistration user={user} onLogout={handleLogout} /> : <Navigate to="/login" />} 
          />
          <Route 
            path="/create-election" 
            element={user && user.role === UserRole.Admin ? <CreateElection onElectionCreated={handleElectionCreated} /> : <Navigate to="/login" />} 
          />
          <Route 
            path="/edit-election/:id" 
            element={user && user.role === UserRole.Admin ? <EditElection user={user} onLogout={handleLogout} /> : <Navigate to="/login" />} 
          />
          </Routes>
        </AppWrapper>
      </div>
    </Router>
  );
}

export default App;