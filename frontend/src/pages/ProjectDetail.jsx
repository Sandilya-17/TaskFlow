import TaskDependencies from '../components/TaskDependencies';
import Subtasks from '../components/Subtasks.jsx';
import useLiveProjects from '../hooks/useLiveProjects';
import TaskAttachments from '../components/TaskAttachments.jsx';
import { Paperclip } from 'lucide-react';
import TaskDiscussion from '../components/TaskDiscussion.jsx';
import { MessageSquare } from 'lucide-react';
import { workspaceApi } from '../services/workspaceApi';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';

const API_BASE =
  import.meta.env.VITE_API_URL || 'http://localhost:3000';

const emptyForm = {
  parentTask: '',
  title: '',
  description: '',
  status: 'todo',
  priority: 'medium',
  labels: '', checklist: '', estimatedHours: 0, loggedHours: 0,
  assignee: '',
  startDate: '',
  milestone: false,
  dueDate: ''
};

const getId = item => item?._id || item?.id;

export default function ProjectDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [discussion, setDiscussion] = useState(null);
  const [attachments, setAttachments] = useState(null);

  const [team, setTeam] = useState(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [sort, setSort] = useState('recent');
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);

  let me = null;
  try {
    me = JSON.parse(atob(localStorage.getItem('token')
      .split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).id;
  } catch {}

  const userId = value => getId(value) || value;

  const role = !me || !project ? 'viewer' :
    project.team
      ? String(userId(team?.owner)) === String(me)
        ? 'owner'
        : team?.members?.find(m =>
            String(userId(m.user)) === String(me)
          )?.role || 'viewer'
      : String(userId(project.owner)) === String(me)
        ? 'owner' : 'viewer';

  const canWrite = ['owner','admin','member'].includes(role);
  const canManage = ['owner','admin'].includes(role);

  const assignableUsers = team
    ? [team.owner, ...(team.members || []).map(m => m.user)]
        .filter(Boolean)
    : project && !project.team && project.owner
      ? [project.owner] : [];

  const config = () => ({
    headers: {
      Authorization: `Bearer ${localStorage.getItem('token')}`
    }
  });

  const reportError = err =>
    setError(err.response?.data?.error || err.message);

  const fetchData = async (silent = false) => {
    if (!silent) {
      setLoading(true);
      setError('');
    }

    try {
      const [p, t] = await Promise.all([
        axios.get(`${API_BASE}/api/projects/${id}`, config()),
        axios.get(`${API_BASE}/api/tasks`, config())
      ]);

      setProject(p.data.project);
      if (!silent || !p.data.project?.team) setTeam(null);

      if (p.data.project?.team) {
        try {
          const result = await workspaceApi(
            `/teams/${userId(p.data.project.team)}`
          );
          setTeam(result.team);
        } catch (err) {
          reportError(err);
        }
      }

      setTasks((t.data.tasks || []).filter(task =>
        String(getId(task.project) || task.project) === String(id)
      ));
    } catch (err) {
      reportError(err);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useLiveProjects([project?._id || project?.id], () => fetchData(true));

  useEffect(() => {
    fetchData();
  }, [id]);

  const change = e => {
    setForm(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  const openCreate = (parentTask = '') => {
    setEditing(null);
    setForm({ ...emptyForm, parentTask });
    setError('');
    setShowForm(true);
  };

  const openEdit = task => {
    setEditing(getId(task));
    setForm({
      parentTask: userId(task.parentTask) || '',
      labels: (task.labels || []).join(", "), checklist: (task.checklist || []).map(c => c.text).join("\n"), estimatedHours: task.estimatedHours || 0, loggedHours: task.loggedHours || 0,
      assignee: userId(task.assignee) || '',
      title: task.title,
      description: task.description || '',
      status: task.status,
      priority: task.priority,
      startDate: task.startDate
        ? task.startDate.slice(0, 10) : '',
      milestone: !!task.milestone,
      dueDate: task.dueDate
        ? task.dueDate.slice(0, 10)
        : ''
    });
    setError('');
    setShowForm(true);
  };

  const saveTask = async e => {
    e.preventDefault();
    if (!canWrite) return;
    setSaving(true);
    setError('');

    const payload = {
      title: form.title.trim(),
      parentTask: form.parentTask || null,
      description: form.description.trim(),
      status: form.status,
      priority: form.priority,
      project: id, labels: form.labels.split(",").map(s=>s.trim()).filter(Boolean), checklist: form.checklist.split("\n").map(s=>s.trim()).filter(Boolean).map(text=>({text,done: !!tasks.find(t=>getId(t)===editing)?.checklist?.find(c=>c.text===text)?.done})), estimatedHours: Number(form.estimatedHours), loggedHours: Number(form.loggedHours)
    };

    payload.startDate = form.startDate
      ? new Date(form.startDate).toISOString() : null;

    payload.milestone = !!form.milestone;

    if (form.assignee) {
      payload.assignee = form.assignee;
    } else if (editing) {
      payload.assignee = null;
    }

    if (form.dueDate) {
      payload.dueDate =
        new Date(form.dueDate).toISOString();
    }

    if (!form.dueDate && editing) payload.dueDate = null;
    try {
      if (editing) {
        await axios.put(
          `${API_BASE}/api/tasks/${editing}`,
          payload,
          config()
        );
      } else {
        await axios.post(
          `${API_BASE}/api/tasks`,
          payload,
          config()
        );
      }

      setShowForm(false);
      setForm({ ...emptyForm });
      await fetchData(true);
    } catch (err) {
      reportError(err);
    } finally {
      setSaving(false);
    }
  };

  const deleteTask = async task => {
    if (!canManage) return;
    if (!window.confirm(`Delete "${task.title}"?`)) return;

    try {
      await axios.delete(
        `${API_BASE}/api/tasks/${getId(task)}`,
        config()
      );
      await fetchData(true);
    } catch (err) {
      reportError(err);
    }
  };

  const updateStatus = async (task, status) => {
    if (!canWrite) return;
    try {
      await axios.put(
        `${API_BASE}/api/tasks/${getId(task)}`,
        { status },
        config()
      );
      await fetchData(true);
    } catch (err) {
      reportError(err);
    }
  };

  if (loading) {
    return <div className="main-content">Loading...</div>;
  }

  if (!project) {
    return (
      <div className="main-content">
        <p>{error || 'Project not found'}</p>
        <button onClick={() => navigate('/projects')}>
          Back to Projects
        </button>
      </div>
    );
  }

  return (
    <div className="main-content">
      <header style={{ marginBottom: 24 }}>
        <h1>{project.name}</h1>
        <p>{project.description}</p>

        <button
          className="btn"
          onClick={() => navigate('/projects')}
        >
          Back to Projects
        </button>
      </header>

      {error && (
        <div style={{
          background: '#fee2e2',
          color: '#991b1b',
          padding: 12,
          borderRadius: 8,
          marginBottom: 16
        }}>
          {error}
        </div>
      )}

      <section className="card">
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 20
        }}>
          <h2>Tasks ({tasks.length})</h2>
          <button
            className="btn btn-primary"
            disabled={!canWrite}
            onClick={() => openCreate()}
          >
            + Add Task
          </button>
        </div>

        {showForm && canWrite && (
          <form
            onSubmit={saveTask}
            style={{
              display: 'grid',
              gap: 12,
              padding: 20,
              background: '#f8fafc',
              borderRadius: 12,
              marginBottom: 24
            }}
          >
            <h3>{editing ? 'Edit Task' : form.parentTask ? 'Create Subtask' : 'Create Task'}</h3>

            <label>Task title</label>
            <input
              name="title"
              value={form.title}
              onChange={change}
              placeholder="Enter task title"
              required
            />

            <label>Description</label>
            <textarea
              name="description"
              value={form.description}
              onChange={change}
              placeholder="Describe the task"
              rows={3}
            />

            <label>Priority</label>
            <select
              name="priority"
              value={form.priority}
              onChange={change}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>

            <label>Status</label>
            <select
              name="status"
              value={form.status}
              onChange={change}
            >
              <option value="todo">To Do</option>
              <option value="in_progress">In Progress</option>
              <option value="done">Completed</option>
            </select>

            <label>Labels (comma separated)</label><input name="labels" value={form.labels} onChange={change}/>
            <label>Subtasks / checklist (one per line)</label><textarea name="checklist" value={form.checklist} onChange={change}/>
            <label>Estimated hours</label><input type="number" min="0" step="0.25" name="estimatedHours" value={form.estimatedHours} onChange={change}/>
            <label>Logged hours</label><input type="number" min="0" step="0.25" name="loggedHours" value={form.loggedHours} onChange={change}/>
            <label>Assigned to</label>
            <select name="assignee"
              value={form.assignee}
              onChange={change}>
              <option value="">Unassigned</option>
              {assignableUsers.map(user => (
                <option key={userId(user)} value={userId(user)}>
                  {user.username || user.email || 'Project owner'}
                </option>
              ))}
            </select>

            <label>Start date</label>
            <input
              type="date"
              name="startDate"
              value={form.startDate}
              onChange={change}
            />

            <label>
              <input
                type="checkbox"
                checked={form.milestone}
                onChange={e => setForm(prev => ({
                  ...prev,
                  milestone: e.target.checked
                }))}
              />
              Mark as milestone
            </label>

            <label>Due date</label>
            <input
              type="date"
              name="dueDate"
              value={form.dueDate}
              onChange={change}
            />

            <div style={{ display: 'flex', gap: 10 }}>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={saving}
              >
                {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Task'}
              </button>

              <button
                type="button"
                className="btn"
                disabled={saving}
                onClick={() => setShowForm(false)}
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {!tasks.length && (
          <p style={{ padding: 24, textAlign: 'center' }}>
            No tasks yet. Create your first task.
          </p>
        )}

        <div className="tf-filter"><input placeholder="Search tasks or labels" value={search} onChange={e=>setSearch(e.target.value)}/><select value={filter} onChange={e=>setFilter(e.target.value)}>{['all','todo','in_progress','done','high','medium','low'].map(v=><option key={v}>{v}</option>)}</select><select value={sort} onChange={e=>setSort(e.target.value)}><option value="recent">Recent</option><option value="due">Due date</option><option value="title">Title</option></select></div>
        {tasks.filter(t=> !t.parentTask).filter(t=> (filter==='all'||t.status===filter||t.priority===filter) && [t.title,t.description,...(t.labels||[])].join(' ').toLowerCase().includes(search.toLowerCase())).sort((a,b)=>sort==='title'?a.title.localeCompare(b.title):sort==='due'?(Date.parse(a.dueDate)||Infinity)-(Date.parse(b.dueDate)||Infinity):0).map(task => (
          <div
            key={getId(task)}
            className="card"
            style={{ marginBottom: 12, padding: 18 }}
          >
            <h3>{task.milestone ? '◆ ' : ''}{task.title}</h3>
            {task.startDate && (
              <p>Start: {task.startDate.slice(0, 10)}</p>
            )}
    <TaskDependencies
      task={task}
      tasks={tasks}
      canWrite={canWrite}
      onChange={async (currentTask, dependencies) => {
        if (!canWrite) return;

        await axios.put(
          `${API_BASE}/api/tasks/${getId(currentTask)}`,
          { dependencies },
          config()
        );

        await fetchData(true);
      }}
    />

            <p>{task.description}</p>
            <p>Assigned to: <strong>{
              task.assignee?.username ||
              assignableUsers.find(u =>
                String(userId(u)) === String(userId(task.assignee))
              )?.username ||
              (task.assignee ? 'Assigned user' : 'Unassigned')
            }</strong></p>
            <div className="tf-filter">{(task.labels||[]).map((l,i)=><span className="tf-pill" key={i}>{l}</span>)}</div>
            <p>Time: {task.loggedHours||0} / {task.estimatedHours||0} hours</p>

            <Subtasks
              parent={task}
              tasks={tasks}
              canWrite={canWrite}
              canManage={canManage}
              onCreate={parentId => {
                openCreate(parentId);
                window.scrollTo({top: 0, behavior: 'smooth'});
              }}
              onEdit={child => {
                openEdit(child);
                window.scrollTo({top: 0, behavior: 'smooth'});
              }}
              onDelete={deleteTask}
              onStatus={updateStatus}
            />
            {(task.checklist||[]).map((c,i)=><label className="tf-check" key={i}><input type="checkbox" disabled={!canWrite} checked={c.done} onChange={async e=>{try{await axios.put(`${API_BASE}/api/tasks/${getId(task)}`,{checklist:task.checklist.map((v,j)=>({text:v.text,done:j===i?e.target.checked:v.done}))},config());await fetchData(true);}catch(err){reportError(err)}}}/>{c.text}</label>)}
            <button disabled={!canWrite} className="btn btn-secondary" onClick={()=>{openEdit(task);setEditing(null);setForm(prev=>({...prev,title:prev.title+' (copy)'}));}}>Duplicate</button>

            <p>
              Priority: <strong>{task.priority}</strong>
            </p>

            {task.dueDate && (
              <p>
                Due: {new Date(task.dueDate).toLocaleDateString()}
              </p>
            )}

            <div style={{
              display: 'flex',
              gap: 10,
              flexWrap: 'wrap',
              marginTop: 12
            }}>
              <select
                disabled={!canWrite}
                value={task.status}
                onChange={e =>
                  updateStatus(task, e.target.value)
                }
              >
                <option value="todo">To Do</option>
                <option value="in_progress">In Progress</option>
                <option value="done">Completed</option>
              </select>

              <button
                className="btn"
                disabled={!canWrite}
                onClick={() => openEdit(task)}
              >
                Edit
              </button>

              <button
                className="btn"
                style={{ background: '#ef4444', color: 'white' }}
                disabled={!canManage}
                onClick={() => deleteTask(task)}
              >
                Delete
              </button>

              <button className="btn" onClick={() =>
                setDiscussion(prev =>
                  prev === getId(task) ? null : getId(task)
                )}>
                <MessageSquare size={16}/>
                {discussion === getId(task)
                  ? 'Hide discussion' : 'Discussion'}
              </button>
            </div>

            
            <button className="btn"
              onClick={() => setAttachments(prev =>
                prev === getId(task) ? null : getId(task)
              )}>
              <Paperclip size={16}/>
              {attachments === getId(task)
                ? 'Hide attachments' : 'Attachments'}
            </button>

            {attachments === getId(task) && (
              <TaskAttachments
                key={getId(task)}
                taskId={getId(task)}
                canWrite={canWrite}
                canManage={canManage}
              />
            )}

            {discussion === getId(task) && (
              <TaskDiscussion
                key={getId(task)}
                taskId={getId(task)}
                canWrite={canWrite}
                canManage={canManage}
              />
            )}
          </div>
        ))}
      </section>
    </div>
  );
}
