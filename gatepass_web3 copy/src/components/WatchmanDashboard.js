import React, { useState, useEffect } from 'react';
import { useWeb3 } from './Web3Provider';

const WatchmanDashboard = () => {
  const { contract } = useWeb3();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [notifications, setNotifications] = useState([]);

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
    const fetchApprovedRequests = async () => {
      if (!contract) return;
      setLoading(true);
      try {
        const ids = await contract.getApprovedRequests();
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
        alert('Error fetching approved requests');
      }
      setLoading(false);
    };
    fetchApprovedRequests();
  }, [contract]);

  useEffect(() => {
    if (!contract) return;
    const handleNotification = async (id) => {
      const req = await contract.getRequest(id);
      setNotifications(prev => [
        ...prev,
        {
          id: id.toString(),
          student: req.student,
          time: new Date().toLocaleString()
        }
      ]);
      const updatedReq = {
        id: req.id.toString(),
        student: req.student,
        reason: req.reason,
        destination: req.destination,
        startTime: new Date(Number(req.startTime) * 1000).toLocaleString(),
        endTime: new Date(Number(req.endTime) * 1000).toLocaleString(),
        approvalFlags: Number(req.approvalFlags),
        status: Number(req.status)
      };
      setRequests(prev => [...prev, updatedReq]);
    };
    contract.on('NotificationToWatchman', handleNotification);
    return () => contract.removeAllListeners();
  }, [contract]);

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      <h2 className="text-2xl font-bold mb-4">Watchman Dashboard</h2>
      {loading && <p>Loading...</p>}
      <div className="mb-6">
        <h3 className="text-xl font-semibold mb-2">Notifications</h3>
        {notifications.length === 0 && <p>No new notifications.</p>}
        {notifications.map((notif, index) => (
          <div key={index} className="bg-yellow-100 p-3 rounded mb-2">
            <p><strong>Request ID:</strong> {notif.id}</p>
            <p><strong>Student:</strong> {notif.student}</p>
            <p><strong>Time:</strong> {notif.time}</p>
          </div>
        ))}
      </div>
      <div className="grid gap-4">
        <h3 className="text-xl font-semibold mb-2">Approved Requests</h3>
        {requests.length === 0 && !loading && <p>No approved requests.</p>}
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
          </div>
        ))}
      </div>
    </div>
  );
};

export default WatchmanDashboard;