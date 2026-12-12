import { disconnectRealtime } from '../services/realtime';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'react-hot-toast';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export default function Profile() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    if (window.localStorage.getItem('token')) {
      fetchUser();
    }
  }, []);

  const fetchUser = async () => {
    try {
      const res = await axios.get(`${API_BASE}/api/auth/me`);
      setUser(res.data.user);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to load profile');
      navigate('/login');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await axios.post(`${API_BASE}/api/auth/logout`);
    } catch (err) {
      // logout on client even if server fails
    }
    localStorage.removeItem('token');disconnectRealtime();
    navigate('/login');
    toast.success('Logged out successfully');
  };

  if (loading || !user) {
    return (
      <div className="main-content text-center py-20">
        <p>Loading profile...</p>
      </div>
    );
  }

  return (
    <div className="main-content">
      <header className="mb-6">
        <h1 className="text-2xl font-bold">Profile</h1>
        <button
          className="btn btn-danger"
          onClick={handleLogout}
        >
          Logout
        </button>
      </header>

      <div className="card">
        <h2>Account Information</h2>
        <dl>
          <div className="grid grid-cols-2 gap-4">
            <dt className="font-medium text-slate-600">Username</dt>
            <dd className="text-slate-800">{user.username}</dd>

            <dt className="font-medium text-slate-600">Email</dt>
            <dd className="text-slate-800">{user.email}</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}