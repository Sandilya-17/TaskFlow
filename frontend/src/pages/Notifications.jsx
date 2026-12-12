import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell, CheckCheck, Trash2, Clock,
  Users, MessageSquare, UserPlus, RefreshCw
} from 'lucide-react';
import toast from 'react-hot-toast';
import { workspaceApi } from '../services/workspaceApi';
import './WorkspaceUpdates.css';

const icons = {
  assignment: UserPlus,
  mention: MessageSquare,
  comment: MessageSquare,
  deadline: Clock,
  team: Users,
  system: Bell
};

export default function Notifications() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function load() {
    try {
      const result = await workspaceApi('/notifications');
      setItems(result.notifications || []);
      setUnread(result.unread || 0);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    const timer = setInterval(load, 15000);

    window.addEventListener('tf-notifications', load);

    return () => {
      clearInterval(timer);
      window.removeEventListener('tf-notifications', load);
    };
  }, []);

  async function action(path, method) {
    try {
      await workspaceApi(path, method);
      await load();
      window.dispatchEvent(new Event('tf-notifications'));
      return true;
    } catch (err) {
      toast.error(err.message);
      return false;
    }
  }

  const filtered = items.filter(item =>
    filter === 'all' || !item.read
  );

  return (
    <section className="wu-page">
      <header className="wu-header">
        <div>
          <small>WORKSPACE / UPDATES</small>
          <h1>Notifications</h1>
          <p>Stay connected with your workspace.</p>
        </div>
        <button onClick={() =>
          action('/notifications/read-all', 'PUT')}>
          <CheckCheck size={18}/> Mark all as read
        </button>
      </header>

      <div className="wu-stats">
        <article><Bell/><strong>{unread}</strong><span>Unread notifications</span></article>
        <article><CheckCheck/><strong>{items.length}</strong><span>Recent notifications</span></article>
      </div>

      <div className="wu-toolbar">
        <button className={filter === 'all' ? 'active' : ''}
          onClick={() => setFilter('all')}>All</button>
        <button className={filter === 'unread' ? 'active' : ''}
          onClick={() => setFilter('unread')}>Unread ({unread})</button>
        <button onClick={load} aria-label="Refresh"><RefreshCw size={17}/></button>
      </div>

      {loading && <p>Loading notifications...</p>}
      {error && <p role="alert">{error}</p>}

      <div className="wu-list">
        {!loading && !error && !filtered.length && (
          <div className="wu-empty">
            <Bell size={42}/>
            <h2>You're all caught up</h2>
            <p>New workspace updates will appear here.</p>
          </div>
        )}

        {filtered.map(item => {
          const Icon = icons[item.type] || Bell;

          return (
            <article key={item._id}
              className={`wu-item ${!item.read ? 'unread' : ''}`}>
              <div className="wu-icon"><Icon size={22}/></div>

              <div className="wu-content">
                <strong>{item.title}</strong>
                <p>{item.message}</p>
                <small>{new Date(item.createdAt).toLocaleString()}</small>
                {item.link?.startsWith('/') &&
                 !item.link.startsWith('//') && (
                  <button onClick={async () => {
                    if (item.read || await action(
                      `/notifications/${item._id}/read`, 'PUT'
                    )) navigate(item.link);
                  }}>View details</button>
                )}
              </div>

              {!item.read && (
                <button aria-label="Mark as read"
                  onClick={() => action(
                    `/notifications/${item._id}/read`, 'PUT'
                  )}><CheckCheck size={18}/></button>
              )}

              <button aria-label="Delete notification"
                onClick={() => action(
                  `/notifications/${item._id}`, 'DELETE'
                )}><Trash2 size={17}/></button>
            </article>
          );
        })}
      </div>
    </section>
  );
}
