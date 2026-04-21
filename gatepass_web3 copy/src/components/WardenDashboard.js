import React, { useState, useEffect } from 'react';
import { useWeb3 } from './Web3Provider';

const WardenDashboard = () => {
  const { contract } = useWeb3();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(false);

  const statusMap = {
    0: 'Pending',
    1: 'Approved by Parent',
    2: 'Approved by HOD',
    3: 'Approved by Warden',
    4: 'Fully Approved',
    5: 'Rejected',
    6: 'Expired'
  };

  useEffect(() => {
    const fetchRequests = async () => {
      if (!contract) return;
      setLoading(true);
      try {
        const totalRequests = Number(await contract.requestCounter());
        const reqs = [];
        for (let i = 1; i <= totalRequests; i++) {
          const req = await contract.getRequest(i);
          if (Number(req.status) === 2) {
            reqs.push({
              id: req.id.toString(),
              student: req.student,
              reason: req.reason,
              destination: req.destination,
              startTime: new Date(Number(req.startTime) * 1000).toLocaleString(),
              endTime: new Date(Number(req.endTime) * 1000).toLocaleString(),
              approvalFlags: Number(req.approvalFlags),
              status: Number(req.status)
            });
          }
        }
        setRequests(reqs);
      } catch (err) {
        console.error(err);
        alert('Error fetching requests');
      }
      setLoading(false);
    };
    fetchRequests();
  }, [contract]);

  const approveRequest = async (id) => {
    try {
      setLoading(true);
      const tx = await contract.approveAsWarden(id);
      await tx.wait();
      alert('Request approved');
      setRequests(requests.map(req => 
        req.id === id ? { ...req, status: 3, approvalFlags: req.approvalFlags | 4 } : req
      ));
    } catch (err) {
      alert(err.message);
    }
    setLoading(false);
  };

  const rejectRequest = async (id) => {
    try {
      setLoading(true);
      const tx = await contract.rejectAsWarden(id);
      await tx.wait();
      alert('Request rejected');
      setRequests(requests.filter(req => req.id !== id));
    } catch (err) {
      alert(err.message);
    }
    setLoading(false);
  };

  const finalizeRequest = async (id) => {
    try {
      setLoading(true);
      const tx = await contract.finalizeApproval(id);
      await tx.wait();
      alert('Request finalized');
      setRequests(requests.filter(req => req.id !== id));
    } catch (err) {
      alert(err.message);
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      <h2 className="text-2xl font-bold mb-4">Warden Dashboard</h2>
      {loading && <p>Loading...</p>}
      <div className="grid gap-4">
        {requests.length === 0 && !loading && <p>No requests pending Warden approval.</p>}
        {requests.map(req => (
          <div key={req.id} className="bg-white p-4 rounded shadow">
            <p><strong>Request ID:</strong> {req.id}</p>
            <p><strong>Student:</strong> {req.student}</p>
            <p><strong>Reason:</strong> {req.reason}</p>
            <p><strong>Destination:</strong> {req.destination}</p>
            <p><strong>Start Time:</strong> {req.startTime}</p>
            <p><strong>End Time:</strong> {req.endTime}</p>
            <p><strong>Status:</strong> {statusMap[req.status]}</p>
            <p><strong>Approvals:</strong> 
              {req.approvalFlags & 1 ? 'Parent ✓' : 'Parent ✗'}, 
              {req.approvalFlags & 2 ? 'HOD ✓' : 'HOD ✗'}, 
              {req.approvalFlags & 4 ? 'Warden ✓' : 'Warden ✗'}
            </p>
            <div className="mt-2 space-x-2">
              <button
                onClick={() => approveRequest(req.id)}
                className="bg-green-500 text-white px-3 py-1 rounded hover:bg-green-600"
                disabled={loading}
              >
                Approve
              </button>
              <button
                onClick={() => rejectRequest(req.id)}
                className="bg-red-500 text-white px-3 py-1 rounded hover:bg-red-600"
                disabled={loading}
              >
                Reject
              </button>
              {(req.approvalFlags & 4) === 4 && req.status === 3 && (
                <button
                  onClick={() => finalizeRequest(req.id)}
                  className="bg-blue-500 text-white px-3 py-1 rounded hover:bg-blue-600"
                  disabled={loading}
                >
                  Finalize
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default WardenDashboard;