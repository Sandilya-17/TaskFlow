import { useEffect, useState } from 'react';
import { socket, connectRealtime } from '../services/realtime';
import {
  History, Folder, CheckSquare, Users,
  MessageSquare, RefreshCw
} from 'lucide-react';
import { workspaceApi } from '../services/workspaceApi';
import './WorkspaceUpdates.css';

const icons = {
  project: Folder,
  task: CheckSquare,
  team: Users,
  comment: MessageSquare
};

export default function Activity() {
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [filter, setFilter] = useState('all');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      const result = await workspaceApi(
        `/activity?page=${page}&limit=20`
      );
      setItems(result.activities || []);
      setPages(result.pagination?.pages || 1);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();

    function refreshActivity() {
      if (page === 1) load();
      else setPage(1);
    }

    socket.on('activity:new', refreshActivity);
    socket.on('connect', refreshActivity);

    connectRealtime();

    return () => {
      socket.off('activity:new', refreshActivity);
      socket.off('connect', refreshActivity);
    };
  }, [page]);

  const filtered = items.filter(item =>
    filter === 'all' || item.entityType === filter
  );

  return (
    <section className="wu-page">
      <header className="wu-header">
        <div>
          <small>WORKSPACE / HISTORY</small>
          <h1>Activity history</h1>
          <p>Track your recent workspace actions.</p>
        </div>
        <button onClick={load}><RefreshCw size={18}/> Refresh</button>
      </header>

      <div className="wu-toolbar">
        <select value={filter}
          onChange={e => setFilter(e.target.value)}>
          <option value="all">All activities</option>
          <option value="project">Projects</option>
          <option value="task">Tasks</option>
          <option value="team">Teams</option>
          <option value="comment">Comments</option>
        </select>
      </div>

      {loading && <p>Loading activity...</p>}
      {error && <p role="alert">{error}</p>}

      <div className="wu-list">
        {!loading && !error && !filtered.length && (
          <div className="wu-empty">
            <History size={42}/>
            <h2>No activity found</h2>
            <p>Your recorded actions will appear here.</p>
          </div>
        )}

        {filtered.map(item => {
          const Icon = icons[item.entityType] || History;

          return (
            <article className="wu-item" key={item._id}>
              <div className="wu-icon"><Icon size={22}/></div>
              <div className="wu-content">
                <strong>{item.description}</strong>
                <p>{item.actor?.username || 'You'} · {item.entityType}</p>
                <small>{new Date(item.createdAt).toLocaleString()}</small>
              </div>
              <span className="wu-tag">{item.action}</span>
            </article>
          );
        })}
      </div>

      <div className="wu-toolbar">
        <button disabled={page <= 1 || loading}
          onClick={() => setPage(p => p - 1)}>Previous</button>
        <span>Page {page} of {pages}</span>
        <button disabled={page >= pages || loading}
          onClick={() => setPage(p => p + 1)}>Next</button>
      </div>
    </section>
  );
}
