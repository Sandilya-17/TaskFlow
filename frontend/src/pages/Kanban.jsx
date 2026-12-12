import { isTaskBlocked } from '../components/TaskDependencies';
import useLiveProjects from '../hooks/useLiveProjects';
import { useEffect, useState } from 'react';
import axios from 'axios';
import { toast } from 'react-hot-toast';

const API_BASE =
  import.meta.env.VITE_API_URL || 'http://localhost:3000';

const columns = [
  { id: 'todo', label: 'To Do', color: '#64748b' },
  { id: 'in_progress', label: 'In Progress', color: '#6366f1' },
  { id: 'done', label: 'Completed', color: '#16a34a' },
];

const priorities = {
  high: '#dc2626',
  medium: '#d97706',
  low: '#2563eb',
};

const getId = value =>
  typeof value === 'object'
    ? value?._id || value?.id
    : value;

export default function Kanban() {
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [selectedProject, setSelectedProject] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [draggingId, setDraggingId] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadBoard = async () => {
    setLoading(true);
    setError('');

    try {
      const [p, t] = await Promise.all([
        axios.get(`${API_BASE}/api/projects`),
        axios.get(`${API_BASE}/api/tasks`)
      ]);

      setProjects(p.data.projects || []);
      setTasks(t.data.tasks || []);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load board');
    } finally {
      setLoading(false);
    }
  };

  useLiveProjects(projects.map(p => p._id || p.id), loadBoard);

  useEffect(() => {
    loadBoard();
  }, []);

  const visibleTasks = tasks.filter(task =>
    !selectedProject ||
    String(getId(task.project)) === selectedProject
  );

  const moveTask = async (taskId, status) => {
    const task = tasks.find(t => getId(t) === taskId);

    if (!task || task.status === status || saving) return;

    setSaving(true);

    try {
      await axios.put(
        `${API_BASE}/api/tasks/${taskId}`,
        { status }
      );

      setTasks(prev =>
        prev.map(t =>
          getId(t) === taskId ? { ...t, status } : t
        )
      );

      toast.success('Task updated successfully');
    } catch (err) {
      toast.error(
        err.response?.data?.error || 'Failed to move task'
      );
    } finally {
      setSaving(false);
      setDraggingId(null);
    }
  };

  if (loading) {
    return <div className="main-content">Loading board...</div>;
  }

  if (error) {
    return (
      <div className="main-content">
        <p>{error}</p>
        <button className="btn" onClick={loadBoard}>
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="main-content">
      <h1 style={{ marginBottom: 8 }}>Kanban Board</h1>

      <p style={{ color: '#64748b', marginBottom: 24 }}>
        Organize, track and manage your tasks.
      </p>

      <div style={{
        display: 'flex',
        gap: 12,
        flexWrap: 'wrap',
        marginBottom: 24
      }}>
        <select
          className="form-input"
          style={{ maxWidth: 300 }}
          value={selectedProject}
          onChange={e => setSelectedProject(e.target.value)}
        >
          <option value="">All Projects</option>

          {projects.map(p => (
            <option key={getId(p)} value={getId(p)}>
              {p.name}
            </option>
          ))}
        </select>

        <button className="btn" onClick={loadBoard}
          disabled={saving}>
          Refresh
        </button>
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))',
        gap: 18,
        alignItems: 'start'
      }}>
        {columns.map(column => {
          const items = visibleTasks.filter(
            task => task.status === column.id
          );

          return (
            <section
              key={column.id}
              onDragOver={e => e.preventDefault()}
              onDrop={e => {
                e.preventDefault();
                const id = e.dataTransfer.getData('text/plain');
                moveTask(id, column.id);
                setDraggingId(null);
              }}
              style={{
                background: '#f1f5f9',
                borderRadius: 14,
                padding: 16,
                minHeight: 400,
                borderTop: `4px solid ${column.color}`
              }}
            >
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 18
              }}>
                <h3 style={{ margin: 0 }}>
                  {column.label}
                </h3>

                <span style={{
                  background: column.color,
                  color: 'white',
                  padding: '4px 10px',
                  borderRadius: 20
                }}>
                  {items.length}
                </span>
              </div>

              {items.length === 0 && (
                <p style={{
                  textAlign: 'center',
                  color: '#94a3b8',
                  padding: 24
                }}>
                  No tasks. Drop tasks here.
                </p>
              )}

              {items.map(task => (
                <article
                  key={getId(task)}
                  draggable={!saving}
                  onDragStart={e => {
                    e.dataTransfer.setData(
                      'text/plain', getId(task)
                    );
                    e.dataTransfer.effectAllowed = 'move';
                    setDraggingId(getId(task));
                  }}
                  onDragEnd={() => setDraggingId(null)}
                  style={{
                    background: 'white',
                    borderRadius: 10,
                    padding: 16,
                    marginBottom: 12,
                    boxShadow: '0 2px 8px #0000000d',
                    cursor: 'grab',
                    opacity: draggingId === getId(task) ? 0.5 : 1
                  }}
                >
                  <h4 style={{ margin: '0 0 8px' }}>
                    {task.title}
    {isTaskBlocked(task, tasks) && (
      <span style={{
        display: 'inline-flex',
        background: '#fee2e2',
        color: '#b91c1c',
        borderRadius: 20,
        padding: '3px 8px',
        fontSize: 11,
        fontWeight: 700,
        marginLeft: 8
      }}>
        Blocked
      </span>
    )}
                  </h4>

                  <p style={{
                    color: '#64748b',
                    fontSize: 13,
                    marginBottom: 12
                  }}>
                    {task.description || 'No description'}
                  </p>

                  <span style={{
                    color: priorities[task.priority] || '#64748b',
                    fontWeight: 600,
                    fontSize: 12,
                    textTransform: 'uppercase'
                  }}>
                    {task.priority} priority
                  </span>

                  {task.dueDate && (
                    <p style={{ fontSize: 12, marginTop: 8 }}>
                      Due: {new Date(task.dueDate).toLocaleDateString()}
                    </p>
                  )}

                  <p style={{
                    color: '#64748b',
                    fontSize: 12,
                    marginTop: 8
                  }}>
                    {task.project?.name ||
                      projects.find(p =>
                        getId(p) === getId(task.project)
                      )?.name || 'Project'}
                  </p>

                  <select
                    className="form-input"
                    style={{ marginTop: 12, width: '100%' }}
                    value={task.status}
                    disabled={saving}
                    onChange={e =>
                      moveTask(getId(task), e.target.value)
                    }
                  >
                    {columns.map(c => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </article>
              ))}
            </section>
          );
        })}
      </div>
    </div>
  );
}
