import React from 'react';
import { useWeb3 } from './Web3Provider';
import { useNavigate } from 'react-router-dom';

const Login = ({ role, roleName, dashboardPath }) => {
  const { connectWallet } = useWeb3();
  const navigate = useNavigate();

  const handleLogin = async () => {
    console.log('Login button clicked for role:', roleName); // Debug log
    try {
      const userRole = await connectWallet();
      console.log('User role:', userRole); // Debug log
      if (userRole === role) {
        navigate(dashboardPath);
      } else {
        alert(`Not registered as ${roleName}. Please sign up first at /signup/${roleName.toLowerCase()}.`);
      }
    } catch (err) {
      console.error('Login error:', err);
      alert(`Login failed: ${err.message}. Ensure you're on Sepolia and have registered as ${roleName}.`);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center">
      <button
        onClick={handleLogin}
        className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
      >
        Login as {roleName} (Connect Wallet)
      </button>
    </div>
  );
};

export default Login;