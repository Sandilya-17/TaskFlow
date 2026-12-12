import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import './Calendar.css';

const API = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export default function Calendar() {
  const [month, setMonth] = useState(new Date());
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function load() {
    setLoading(true);
    setError('');
    try {
      const config = {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`
        }
      };

      const [t, p] = await Promise.all([
        axios.get(`${API}/api/tasks`, config),
        axios.get(`${API}/api/projects`, config)
      ]);

      setTasks(t.data.tasks || []);
      setProjects(p.data.projects || []);
    } catch (err) {
      setError('Unable to load calendar');
      toast.error('Unable to load calendar');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  const year = month.getFullYear();
  const m = month.getMonth();
  const first = new Date(year, m, 1).getDay();
  const total = new Date(year, m + 1, 0).getDate();
  const today = new Date();

  const projectId = task =>
    task.project?._id || task.project?.id || task.project;

  const visible = tasks.filter(task =>
    !filter || String(projectId(task)) === filter
  );

  function move(amount) {
    setMonth(new Date(year, m + amount, 1));
  }

  function tasksForDay(day) {
    return visible.filter(task => {
      if (!task.dueDate) return false;
      const date = new Date(task.dueDate);
      return date.getFullYear() === year &&
        date.getMonth() === m &&
        date.getDate() === day;
    });
  }

  return (
    <div className="main-content tf-calendar">
      <header className="calendar-header">
        <div>
          <small>WORKSPACE / PLANNING</small>
          <h1>Calendar</h1>
          <p>Plan deadlines and track upcoming work.</p>
        </div>
        <button className="btn btn-primary" onClick={load}>
          Refresh
        </button>
      </header>

      <div className="calendar-toolbar">
        <button onClick={() => move(-1)}>‹</button>
        <h2>{month.toLocaleDateString('en-US', {
          month: 'long', year: 'numeric'
        })}</h2>
        <button onClick={() => move(1)}>›</button>
        <button onClick={() => setMonth(new Date())}>
          Today
        </button>

        <select value={filter}
          onChange={e => setFilter(e.target.value)}>
          <option value="">All projects</option>
          {projects.map(p => (
            <option key={p._id || p.id}
              value={p._id || p.id}>{p.name}</option>
          ))}
        </select>
      </div>

      {loading ? <p>Loading calendar...</p> :
       error ? <p>{error}</p> : (
        <div className="calendar-scroll">
          <div className="calendar-grid">
            {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d =>
              <div className="calendar-weekday" key={d}>{d}</div>
            )}

            {Array.from({length: Math.ceil((first + total)/7)*7},
              (_, i) => {
                const day = i - first + 1;
                if (day < 1 || day > total)
                  return <div key={i} className="calendar-blank"/>;

                const isToday = today.getDate() === day &&
                  today.getMonth() === m &&
                  today.getFullYear() === year;

                return (
                  <div key={i}
                    className={`calendar-day ${isToday ? 'calendar-today' : ''}`}>
                    <strong>{day}</strong>
                    {tasksForDay(day).map(task => (
                      <Link key={task._id || task.id}
                        to={`/projects/${projectId(task)}`}
                        className={`calendar-task cal-${task.priority}`}
                        title={task.title}>
                        {task.status === 'done' ? '✓ ' :
                          new Date(task.dueDate) < today ? '⚠ ' : ''}
                        {task.title}
                      </Link>
                    ))}
                  </div>
                );
            })}
          </div>
        </div>
      )}

      <div className="calendar-legend">
        <span>🔴 High priority</span>
        <span>🟠 Medium priority</span>
        <span>🟢 Low priority</span>
        <span>⚠ Overdue</span>
        <span>✓ Completed</span>
      </div>
    </div>
  );
}
