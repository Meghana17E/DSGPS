import React from 'react';
import { BrowserRouter as Router, Route, Routes, Navigate, useParams } from 'react-router-dom';
import { Web3Provider, useWeb3 } from './components/Web3Provider'; // Added useWeb3 import
import Signup from './components/Signup';
import Login from './components/Login';
import StudentDashboard from './components/StudentDashboard';
import ParentDashboard from './components/ParentDashboard';
import HODDashboard from './components/HODDashboard';
import WardenDashboard from './components/WardenDashboard';
import WatchmanDashboard from './components/WatchmanDashboard';

const roleConfig = {
  student: { role: 1, roleName: 'Student', dashboardPath: '/student/dashboard' },
  parent: { role: 2, roleName: 'Parent', dashboardPath: '/parent/dashboard' },
  hod: { role: 3, roleName: 'HOD', dashboardPath: '/hod/dashboard' },
  warden: { role: 4, roleName: 'Warden', dashboardPath: '/warden/dashboard' },
  watchman: { role: 5, roleName: 'Watchman', dashboardPath: '/watchman/dashboard' }
};

function App() {
  return (
    <Web3Provider>
      <Router>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route
            path="/signup/:role"
            element={
              <SignupWrapper>
                {({ role, roleName }) => <Signup role={role} roleName={roleName} />}
              </SignupWrapper>
            }
          />
          <Route
            path="/login/:role"
            element={
              <LoginWrapper>
                {({ role, roleName, dashboardPath }) => (
                  <Login role={role} roleName={roleName} dashboardPath={dashboardPath} />
                )}
              </LoginWrapper>
            }
          />
          <Route
            path="/student/dashboard"
            element={<ProtectedRoute role={1}><StudentDashboard /></ProtectedRoute>}
          />
          <Route
            path="/parent/dashboard"
            element={<ProtectedRoute role={2}><ParentDashboard /></ProtectedRoute>}
          />
          <Route
            path="/hod/dashboard"
            element={<ProtectedRoute role={3}><HODDashboard /></ProtectedRoute>}
          />
          <Route
            path="/warden/dashboard"
            element={<ProtectedRoute role={4}><WardenDashboard /></ProtectedRoute>}
          />
          <Route
            path="/watchman/dashboard"
            element={<ProtectedRoute role={5}><WatchmanDashboard /></ProtectedRoute>}
          />
        </Routes>
      </Router>
    </Web3Provider>
  );
}

const ProtectedRoute = ({ role, children }) => {
  const { role: userRole } = useWeb3(); // ESLint error fixed by importing useWeb3
  return userRole === role ? children : <Navigate to="/" />;
};

const SignupWrapper = ({ children }) => {
  const { role } = useParams(); // ESLint error fixed by importing useParams
  const config = roleConfig[role.toLowerCase()];
  if (!config) return <Navigate to="/" />;
  return children(config);
};

const LoginWrapper = ({ children }) => {
  const { role } = useParams(); // ESLint error fixed by importing useParams
  const config = roleConfig[role.toLowerCase()];
  if (!config) return <Navigate to="/" />;
  return children(config);
};

const Home = () => (
  <div className="min-h-screen bg-gray-100 flex flex-col items-center justify-center">
    <h1 className="text-3xl font-bold mb-6">Hostel Leave System</h1>
    <div className="space-x-4">
      {Object.keys(roleConfig).map(role => (
        <a key={role} href={`/login/${role}`} className="text-blue-500 hover:underline">
          {roleConfig[role].roleName}
        </a>
      ))}
    </div>
  </div>
);

export default App;