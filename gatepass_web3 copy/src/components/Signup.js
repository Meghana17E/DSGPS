import React from 'react';
import { useWeb3 } from './Web3Provider';

const Signup = ({ role, roleName }) => {
  const { connectWallet, contract } = useWeb3();

  const handleSignup = async () => {
    try {
      // Ensure wallet is connected
      await connectWallet();
      // Check if contract is initialized
      if (!contract) {
        throw new Error('Contract not initialized. Please ensure MetaMask is connected to Sepolia.');
      }
      const tx = await contract.registerRole(role);
      await tx.wait();
      alert(`Registered as ${roleName}`);
    } catch (err) {
      console.error('Signup error:', err);
      alert(`Signup failed: ${err.message}. Ensure MetaMask is installed, connected to Sepolia, and has test ETH.`);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center">
      <button
        onClick={handleSignup}
        className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
      >
        Signup as {roleName}
      </button>
    </div>
  );
};

export default Signup;