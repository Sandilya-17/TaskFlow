import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search, Folder, CheckSquare, Users, X
} from 'lucide-react';
import { workspaceApi } from '../services/workspaceApi';
import './GlobalSearch.css';

const getId = value => value?._id || value?.id || value;

export default function GlobalSearch() {
  const navigate = useNavigate();
  const input = useRef(null);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [active, setActive] = useState(0);

  useEffect(() => {
    function keyboard(e) {
      if ((e.metaKey || e.ctrlKey) &&
          e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (localStorage.getItem('token')) {
          setOpen(value => !value);
        }
      }

      if (e.key === 'Escape') setOpen(false);
    }

    function show() {
      if (localStorage.getItem('token')) setOpen(true);
    }

    window.addEventListener('keydown', keyboard);
    window.addEventListener('tf-search', show);

    return () => {
      window.removeEventListener('keydown', keyboard);
      window.removeEventListener('tf-search', show);
    };
  }, []);

  useEffect(() => {
    if (!open) return;

    let cancelled = false;
    setQuery('');
    setItems([]);
    setError('');
    setLoading(true);
    input.current?.focus();

    async function load() {
      try {
        const [projects, tasks, teams] = await Promise.all([
          workspaceApi('/projects'),
          workspaceApi('/tasks'),
          workspaceApi('/teams')
        ]);

        if (cancelled) return;

        setItems([
          ...(projects.projects || []).map(p => ({
            id: getId(p),
            title: p.name,
            description: p.description,
            type: 'Project',
            icon: Folder,
            path: `/projects/${getId(p)}`
          })),
          ...(tasks.tasks || []).filter(t => t.project).map(t => ({
            id: getId(t),
            title: t.title,
            description: `${t.description || ''} ${(t.labels || []).join(' ')}`,
            type: 'Task',
            icon: CheckSquare,
            path: `/projects/${getId(t.project)}`
          })),
          ...(teams.teams || []).map(t => ({
            id: getId(t),
            title: t.name,
            description: t.description,
            type: 'Team',
            icon: Users,
            path: '/teams'
          }))
        ]);
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => { cancelled = true; };
  }, [open]);

  const results = items.filter(item =>
    `${item.title} ${item.description || ''} ${item.type}`
      .toLowerCase()
      .includes(query.trim().toLowerCase())
  ).slice(0, 20);

  useEffect(() => { setActive(0); }, [query]);

  function select(item) {
    if (!item) return;
    setOpen(false);
    navigate(item.path);
  }

  if (!open) return null;

  return (
    <div className="gs-overlay" onClick={() => setOpen(false)}>
      <section className="gs-dialog"
        role="dialog" aria-modal="true"
        aria-label="Global search"
        onClick={e => e.stopPropagation()}>

        <div className="gs-input">
          <Search size={24}/>
          <input
            ref={input}
            value={query}
            placeholder="Search projects, tasks and teams..."
            onChange={e => setQuery(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActive(i => Math.min(
                  i + 1, Math.max(0, results.length - 1)
                ));
              }

              if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActive(i => Math.max(0, i - 1));
              }

              if (e.key === 'Enter') {
                e.preventDefault();
                select(results[active]);
              }
            }}
          />

          <button aria-label="Close search"
            onClick={() => setOpen(false)}>
            <X size={20}/>
          </button>
        </div>

        <div className="gs-results">
          <small>WORKSPACE RESULTS</small>

          {loading && <p>Searching workspace...</p>}
          {error && <p role="alert">{error}</p>}

          {!loading && !error && !results.length &&
            <p>No matching results.</p>}

          {results.map((item, index) => {
            const Icon = item.icon;

            return (
              <button
                key={`${item.type}-${item.id}`}
                className={`gs-result ${index === active ? 'active' : ''}`}
                onMouseEnter={() => setActive(index)}
                onClick={() => select(item)}>
                <div className="gs-icon"><Icon size={20}/></div>

                <div className="gs-text">
                  <strong>{item.title}</strong>
                  <small>{item.description || item.type}</small>
                </div>

                <span>{item.type}</span>
              </button>
            );
          })}
        </div>

        <footer className="gs-footer">
          <span>↑ ↓ Navigate</span>
          <span>↵ Open</span>
          <span>Esc Close</span>
        </footer>
      </section>
    </div>
  );
}
