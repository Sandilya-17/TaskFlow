import { beginGanttDrag } from '../utils/ganttDrag';
import GanttEditor from '../components/GanttEditor';
import { isTaskBlocked } from '../components/TaskDependencies';
import { useEffect, useState } from 'react';
import axios from 'axios';
import './Gantt.css';
import {
  analyzeSchedule, taskProgress,
  taskSchedule, dayValue
} from '../utils/ganttEngine';

const API = import.meta.env.VITE_API_URL || 'http://localhost:3000';
const DAY = 86400000;

export default function Gantt() {
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [selected, setSelected] = useState('');
  const [zoom, setZoom] = useState('week');
  const [showCritical, setShowCritical] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editingTask, setEditingTask] = useState(null);

  function dragTask(event, task, mode = 'move') {
    const schedule = taskSchedule(task);
    if (!schedule.valid || !canEdit(task) || (task.milestone && mode !== 'move')) return;
    beginGanttDrag(event, {canEdit:true, range, start:schedule.start, end:schedule.end, milestone:task.milestone, mode,
      onSave: dates => saveSchedule(task, dates), onError: message => setError(message)});
  }
  function canEdit(task) {
    const id = String(
      task.project?._id || task.project?.id || task.project
    );
    const project = projects.find(p =>
      String(p._id || p.id) === id
    );
    return ['owner', 'admin', 'member'].includes(
      project?.role || project?.myRole
    );
  }

  async function saveSchedule(task, dates) {
    if (!canEdit(task)) {
      throw new Error('You do not have editing permission.');
    }

    await axios.put(
      `${API}/api/tasks/${task._id || task.id}`,
      dates,
      {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`
        }
      }
    );

    await load();
  }

  async function load() {
    setLoading(true);
    setError('');
    try {
      const config = {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`
        }
      };
      const [p, t] = await Promise.all([
        axios.get(`${API}/api/projects`, config),
        axios.get(`${API}/api/tasks`, config)
      ]);
      setProjects(p.data.projects || []);
      setTasks(t.data.tasks || []);
    } catch (err) {
      setError(err.response?.data?.error || 'Unable to load timeline');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  const filtered = tasks.filter(t =>
    !selected || String(t.project?._id || t.project?.id || t.project) === selected
  );

  const dated = filtered.filter(t =>
    taskSchedule(t).valid
  );

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const analysis = analyzeSchedule(filtered);
  const todayValue = dayValue(today);
  const zoomDays = {day: 1, week: 7, month: 30}[zoom];

  const startOf = t => taskSchedule(t).start;

  const start = Math.min(todayValue, ...dated.map(startOf));
  const end = Math.max(
    todayValue + 14 * DAY,
    ...dated.map(t => taskSchedule(t).end + DAY)
  );
  const range = end - start;
  const todayPosition = (todayValue - start) / range * 100;
  const chartWidth = Math.max(
    680,
    Math.min(16000, 216 + range / DAY / zoomDays * 90)
  );

  const getId = t => String(t?._id || t?.id || t);

  const positions = new Map(dated.map((t, i) => {
    const left = (startOf(t) - start) / range * 100;
    const width = Math.max(1,
      (taskSchedule(t).end - startOf(t) + DAY)
      / range * 100
    );
    return [getId(t), {
      x: left,
      end: Math.min(100, left + width),
      y: i * 76 + 38,
      task: t
    }];
  }));

  const arrows = dated.flatMap(t =>
    (t.dependencies || []).map(dep => {
      const from = positions.get(getId(dep));
      const to = positions.get(getId(t));

      if (!from || !to) return null;

      return {
        from, to,
        key: `${getId(dep)}-${getId(t)}`,
        completed: from.task.status === 'done'
      };
    }).filter(Boolean)
  );


  return (
    <div className="main-content tf-gantt">
      {editingTask && (
        <GanttEditor
          key={editingTask._id || editingTask.id}
          task={editingTask}
          onSave={saveSchedule}
          onClose={() => setEditingTask(null)}
        />
      )}
      <small>WORKSPACE / TIMELINE</small>
      <h1>Project Timeline</h1>
      <p>Visualize task schedules and project deadlines.</p>

      <div className="gantt-toolbar">
        <select value={selected} onChange={e => setSelected(e.target.value)}>
          <option value="">All Projects</option>
          {projects.map(p => (
            <option key={p._id || p.id} value={p._id || p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <div className="gantt-zoom">
          {['day','week','month'].map(mode => (
            <button key={mode}
              className={zoom === mode ? 'active' : ''}
              onClick={() => setZoom(mode)}>
              {mode}
            </button>
          ))}
        </div>

        <button className="btn btn-secondary"
          onClick={() => setShowCritical(v => !v)}>
          {showCritical ? 'Hide' : 'Show'} critical path
        </button>

        <button className="btn btn-primary" onClick={load}>Refresh</button>
      </div>

      <div className="gantt-stats">
        <div className="card">Total tasks<strong>{filtered.length}</strong></div>
        <div className="card">Scheduled<strong>{dated.length}</strong></div>
        <div className="card">Completed<strong>{filtered.filter(t => t.status === 'done').length}</strong></div>
        <div className="card">Overdue<strong>{dated.filter(t => t.status !== 'done' && new Date(t.dueDate) < today).length}</strong></div>
      </div>

      <div className="gantt-stats">
        <div className="card">Critical tasks
          <strong>{analysis.critical.size}</strong>
        </div>
        <div className="card">Estimated CPM duration
          <strong>{analysis.incomplete || analysis.hasCycle
            ? '—' : analysis.duration + 'd'}</strong>
        </div>
        <div className="card">Milestones
          <strong>{filtered.filter(t => t.milestone).length}</strong>
        </div>
        <div className="card">Schedule conflicts
          <strong>{analysis.conflicts.length}</strong>
        </div>
      </div>

      {(analysis.conflicts.length > 0 || analysis.hasCycle) && (
        <section className="gantt-conflicts">
          <strong>Schedule warnings</strong>
          {analysis.hasCycle && <p>Circular dependency detected.</p>}
          {analysis.conflicts.map((c,i) => (
            <p key={i}>
              {filtered.find(t => getId(t) === c.task)?.title}: {c.message}
            </p>
          ))}
        </section>
      )}

      <section className="card gantt-board">
        <h2>Task schedule</h2>
        {loading ? <p>Loading timeline...</p> : error ? <p>{error}</p> : (
          <>
            <div style={{minWidth: chartWidth}}>
            <div className="gantt-row">
              <strong>Task name</strong>
              <div className="gantt-dates">
                {[0, 0.25, 0.5, 0.75, 1].map(n => (
                  <span key={n}>{new Date(start + range * n).toLocaleDateString('en-IN', {day:'numeric', month:'short'})}</span>
                ))}
              </div>
            </div>

            <div className="gantt-dependency-rows">
              <div className="gantt-today-layer">
                <div className="gantt-today"
                  style={{left: `${todayPosition}%`}}>
                  <span>Today</span>
                </div>
              </div>
            {dated.map(t => {
              const left = (startOf(t) - start) / range * 100;
              const width = Math.max(1, (taskSchedule(t).end - startOf(t) + DAY) / range * 100);
              return (
                <div className="gantt-row" key={t._id || t.id}>
                  <div className="gantt-task">
                    <strong title={t.title}>{t.milestone ? '◆ ' : ''}{t.title}</strong>
    {isTaskBlocked(t, tasks) && (
      <span className="gantt-blocked-label">Blocked</span>
    )}
                    <small>{t.project?.name || ''}</small>
                    {canEdit(t) && (
                      <button
                        type="button"
                        className="gantt-edit-button"
                        onClick={() => setEditingTask(t)}>
                        Edit schedule
                      </button>
                    )}
                  </div>
                  <div className="gantt-track"
                    style={{backgroundSize:
                      `${zoomDays * DAY / range * 100}% 100%`}}>
                    <div className={`gantt-bar ${t.status === 'done' ? 'done' : isTaskBlocked(t, tasks) ? 'blocked' : t.priority}`}
                      style={{
                        left:`${left}%`,
                        width:t.milestone ? '16px' :
                          `${Math.min(width,100-left)}%`,
                        outline: showCritical &&
                          analysis.critical.has(getId(t))
                          ? '2px solid #f59e0b' : undefined,
                        outlineOffset: '-2px',
                        transform: t.milestone ? 'rotate(45deg)' : undefined
                      }}
                      onPointerDown={e => dragTask(e,t)} data-editable={canEdit(t)}
                      title={`${t.title} — ${t.status}`}>
                      {canEdit(t) && !t.milestone && <><span className="gantt-resize gantt-resize-start" onPointerDown={e=>dragTask(e,t,'start')} title="Resize start"/><span className="gantt-resize gantt-resize-end" onPointerDown={e=>dragTask(e,t,'end')} title="Resize end"/></>}
                      <div className="gantt-progress"
                        style={{width: `${taskProgress(t)}%`}}/>
                      <span className="gantt-bar-text">
                        {t.milestone ? '◆' : `${taskProgress(t)}%`}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
            {dated.length > 0 && (
              <svg
                className="gantt-dependency-overlay"
                viewBox={`0 0 1000 ${dated.length * 76}`}
                preserveAspectRatio="none"
              >
                <defs>
                  {['pending', 'complete'].map(type => (
                    <marker key={type}
                      id={`gantt-arrow-${type}`}
                      markerWidth="6"
                      markerHeight="6"
                      refX="5"
                      refY="3"
                      orient="auto">
                      <path d="M0 0 L6 3 L0 6 Z"
                        fill={type === 'complete' ? '#16a34a' : '#dc2626'}/>
                    </marker>
                  ))}
                </defs>

                {arrows.map(({from, to, key, completed}) => {
                  const x1 = from.end * 10;
                  const x2 = to.x * 10;
                  const mid = x2 > x1 + 20
                    ? (x1 + x2) / 2
                    : Math.min(990, Math.max(x1, x2) + 15);

                  return (
                    <path key={key}
                      d={`M ${x1} ${from.y} H ${mid} V ${to.y} H ${x2}`}
                      fill="none"
                      stroke={completed ? '#16a34a' : '#dc2626'}
                      strokeWidth="1.8"
                      vectorEffect="non-scaling-stroke"
                      markerEnd={`url(#gantt-arrow-${completed ? 'complete' : 'pending'})`}
                    />
                  );
                })}
              </svg>
            )}
            </div>
            </div>
            {!dated.length && <p>No scheduled tasks. Add a task with a due date.</p>}
            {filtered.length > dated.length && <p>{filtered.length - dated.length} tasks without deadlines.</p>}
          </>
        )}
      </section>

      <div className="gantt-legend">
        <span>🔴 High priority</span>
        <span>🟣 Medium priority</span>
        <span>🔵 Low priority</span>
        <span>🟢 Completed</span>
       <span>🔒 Blocked</span>
       <span>↳ Task dependency</span>
      </div>
    </div>
  );
}
