import React, { useState, useEffect } from 'react';
import { useWeb3 } from './Web3Provider';
import { ethers } from 'ethers';

const StudentDashboard = () => {
  const { contract, account } = useWeb3();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [parentAddr, setParentAddr] = useState('');
  const [reason, setReason] = useState('');
  const [destination, setDestination] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');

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
      if (!contract || !account) return;
      setLoading(true);
      try {
        const ids = await contract.getRequestsByStudent(account);
        const reqs = await Promise.all(
          ids.map(async id => {
            const req = await contract.getRequest(id);
            return {
              id: req.id.toString(),
              student: req.student,
              reason: req.reason,
              destination: req.destination,
              startTime: new Date(Number(req.startTime) * 1000).toLocaleString(),
              endTime: new Date(Number(req.endTime) * 1000).toLocaleString(),
              approvalFlags: Number(req.approvalFlags),
              status: Number(req.status)
            };
          })
        );
        setRequests(reqs);
      } catch (err) {
        console.error(err);
        alert('Error fetching requests');
      }
      setLoading(false);
    };
    fetchRequests();
  }, [contract, account]);

  const createRequest = async (e) => {
    e.preventDefault();
    try {
      if (!ethers.isAddress(parentAddr)) {
        alert('Invalid parent address');
        return;
      }

      const startDate = new Date(startTime);
      const endDate = new Date(endTime);
      const now = new Date();
      const minStartTime = new Date(now.getTime() + 5 * 60 * 1000); // 5-minute buffer

      if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
        alert('Invalid date format');
        return;
      }
      if (startDate <= minStartTime) {
        alert('Start time must be at least 5 minutes in the future');
        return;
      }
      if (endDate <= startDate) {
        alert('End time must be after start time');
        return;
      }

      setLoading(true);
      const startTs = Math.floor(startDate.getTime() / 1000);
      const endTs = Math.floor(endDate.getTime() / 1000);
      const tx = await contract.createRequest(parentAddr, reason, destination, startTs, endTs);
      await tx.wait();
      alert('Request created');
      const newId = await contract.requestCounter();
      const req = await contract.getRequest(newId);
      setRequests([...requests, {
        id: req.id.toString(),
        student: req.student,
        reason: req.reason,
        destination: req.destination,
        startTime: new Date(Number(req.startTime) * 1000).toLocaleString(),
        endTime: new Date(Number(req.endTime) * 1000).toLocaleString(),
        approvalFlags: Number(req.approvalFlags),
        status: Number(req.status)
      }]);
      setParentAddr('');
      setReason('');
      setDestination('');
      setStartTime('');
      setEndTime('');
    } catch (err) {
      alert(err.message);
    }
    setLoading(false);
  };

  const cancelRequest = async (id) => {
    try {
      setLoading(true);
      const tx = await contract.cancelRequest(id);
      await tx.wait();
      alert('Request cancelled');
      setRequests(requests.map(req => req.id === id ? { ...req, status: 5 } : req));
    } catch (err) {
      alert(err.message);
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      <h2 className="text-2xl font-bold mb-4">Student Dashboard</h2>
      <div className="mb-6">
        <h3 className="text-xl font-semibold mb-2">Create New Request</h3>
        <form onSubmit={createRequest} className="bg-white p-4 rounded shadow">
          <div className="mb-4">
            <label className="block text-sm font-medium">Parent Address</label>
            <input
              type="text"
              value={parentAddr}
              onChange={e => setParentAddr(e.target.value)}
              className="w-full border rounded px-3 py-2"
              placeholder="0x..."
              required
            />
          </div>
          <div className="mb-4">
            <label className="block text-sm font-medium">Reason</label>
            <input
              type="text"
              value={reason}
              onChange={e => setReason(e.target.value)}
              className="w-full border rounded px-3 py-2"
              placeholder="Reason for leave"
              required
            />
          </div>
          <div className="mb-4">
            <label className="block text-sm font-medium">Destination</label>
            <input
              type="text"
              value={destination}
              onChange={e => setDestination(e.target.value)}
              className="w-full border rounded px-3 py-2"
              placeholder="Destination"
              required
            />
          </div>
          <div className="mb-4">
            <label className="block text-sm font-medium">Start Time</label>
            <input
              type="datetime-local"
              value={startTime}
              onChange={e => setStartTime(e.target.value)}
              className="w-full border rounded px-3 py-2"
              min={new Date(new Date().getTime() + 5 * 60 * 1000).toISOString().slice(0, 16)}
              required
            />
          </div>
          <div className="mb-4">
            <label className="block text-sm font-medium">End Time</label>
            <input
              type="datetime-local"
              value={endTime}
              onChange={e => setEndTime(e.target.value)}
              className="w-full border rounded px-3 py-2"
              min={startTime || new Date().toISOString().slice(0, 16)}
              required
            />
          </div>
          <button
            type="submit"
            className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
            disabled={loading}
          >
            Create Request
          </button>
        </form>
      </div>
      <div className="grid gap-4">
        <h3 className="text-xl font-semibold mb-2">My Requests</h3>
        {loading && <p>Loading...</p>}
        {requests.length === 0 && !loading && <p>No requests found.</p>}
        {requests.map(req => (
          <div key={req.id} className="bg-white p-4 rounded shadow">
            <p><strong>Request ID:</strong> {req.id}</p>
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
            {req.status === 0 && (
              <button
                onClick={() => cancelRequest(req.id)}
                className="bg-red-500 text-white px-3 py-1 rounded hover:bg-red-600 mt-2"
                disabled={loading}
              >
                Cancel Request
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default StudentDashboard;