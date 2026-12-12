import { useEffect, useState } from 'react';
import { Repeat, Play, Pause, Trash2, Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import { workspaceApi } from '../services/workspaceApi';
import './WorkspaceUpdates.css';
import './Automation.css';

const initial = {
  title: '',
  project: '',
  frequency: 'weekly',
  interval: 1,
  nextRun: '',
  priority: 'medium'
};

export default function Automation() {
  const [schedules, setSchedules] = useState([]);
  const [projects, setProjects] = useState([]);
  const [form, setForm] = useState(initial);
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function load() {
    try {
      const [a, p] = await Promise.all([
        workspaceApi('/recurring'),
        workspaceApi('/projects')
      ]);

      setSchedules(a.schedules || []);
      setProjects(p.projects || []);
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    load();
    const timer = setInterval(load, 30000);
    return () => clearInterval(timer);
  }, []);

  function change(e) {
    setForm(old => ({
      ...old,
      [e.target.name]: e.target.value
    }));
  }

  async function create(e) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);

    try {
      await workspaceApi('/recurring', 'POST', {
        project: form.project,
        template: {
          title: form.title,
          priority: form.priority
        },
        frequency: form.frequency,
        interval: Number(form.interval),
        nextRun: new Date(form.nextRun).toISOString()
      });

      toast.success('Automation created');
      setForm(initial);
      setShow(false);
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function action(item, type) {
    if (type === 'delete' &&
        !confirm('Delete this recurring schedule?')) return;

    setBusy(true);

    try {
      await workspaceApi(
        type === 'delete'
          ? `/recurring/${item._id}`
          : `/recurring/${item._id}/${type}`,
        type === 'delete' ? 'DELETE' : 'PUT'
      );

      toast.success('Automation updated');
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="wu-page">
      <header className="wu-header">
        <div>
          <small>WORKSPACE / AUTOMATION</small>
          <h1>Workflow automation</h1>
          <p>Automate repetitive work and recurring tasks.</p>
        </div>
        <button className="auto-primary"
          onClick={() => setShow(!show)}>
          <Plus size={18}/> New automation
        </button>
      </header>

      {error && <p role="alert">{error}</p>}

      <div className="wu-stats auto-stats">
        <article>
          <Repeat/>
          <strong>{schedules.length}</strong>
          <span>Total schedules</span>
        </article>
        <article>
          <Play/>
          <strong>{schedules.filter(s => s.active).length}</strong>
          <span>Active schedules</span>
        </article>
        <article>
          <Repeat/>
          <strong>{schedules.reduce(
            (sum,s) => sum + (s.generatedCount || 0), 0
          )}</strong>
          <span>Generated tasks</span>
        </article>
      </div>

      {show && (
        <form className="auto-form" onSubmit={create}>
          <h2>Create recurring task</h2>

          <label>Task name</label>
          <input required name="title"
            maxLength={200}
            value={form.title} onChange={change}/>

          <label>Project</label>
          <select required name="project"
            value={form.project} onChange={change}>
            <option value="">Select project</option>
            {projects.map(p => (
              <option key={p._id || p.id}
                value={p._id || p.id}>{p.name}</option>
            ))}
          </select>

          <label>Frequency</label>
          <select name="frequency"
            value={form.frequency} onChange={change}>
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
          </select>

          <label>Repeat interval</label>
          <input required type="number" min="1" max="365"
            name="interval"
            value={form.interval} onChange={change}/>

          <label>First occurrence</label>
          <input required type="datetime-local"
            name="nextRun"
            value={form.nextRun} onChange={change}/>

          <label>Priority</label>
          <select name="priority"
            value={form.priority} onChange={change}>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>

          <button disabled={busy} className="auto-primary">
            Create automation
          </button>
        </form>
      )}

      <div className="wu-list">
        {!schedules.length && !error && (
          <div className="wu-empty">
            <Repeat size={42}/>
            <h2>No automations yet</h2>
            <p>Create your first recurring task.</p>
          </div>
        )}

        {schedules.map(item => (
          <article className="wu-item" key={item._id}>
            <div className="wu-icon"><Repeat/></div>
            <div className="wu-content">
              <strong>{item.template.title}</strong>
              <p>{item.frequency} · Interval {item.interval}</p>
              <small>Next: {
                new Date(item.nextRun).toLocaleString()
              }</small>
              <p>Generated: {item.generatedCount || 0}</p>
            </div>

            <span className="wu-tag">
              {item.active ? 'Active' : 'Paused'}
            </span>

            <button disabled={busy}
              onClick={() => action(
                item, item.active ? 'pause' : 'resume'
              )}>
              {item.active ? <Pause size={17}/> : <Play size={17}/>}
              {item.active ? 'Pause' : 'Resume'}
            </button>

            <button disabled={busy}
              aria-label="Delete automation"
              onClick={() => action(item, 'delete')}>
              <Trash2 size={17}/>
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}
