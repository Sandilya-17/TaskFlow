import { useEffect, useState } from 'react';
import axios from 'axios';
import {
  PieChart, Pie, Cell, BarChart, Bar,
  XAxis, YAxis, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import './Analytics.css';

const API = import.meta.env.VITE_API_URL || 'http://localhost:3000';
const COLORS = ['#94a3b8', '#6366f1', '#16a34a'];

export default function Analytics() {
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [selected, setSelected] = useState('');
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
      const [p, t] = await Promise.all([
        axios.get(`${API}/api/projects`, config),
        axios.get(`${API}/api/tasks`, config)
      ]);
      setProjects(p.data.projects || []);
      setTasks(t.data.tasks || []);
    } catch (err) {
      setError(err.response?.data?.error || 'Unable to load reports');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  const projectId = t => String(t.project?._id || t.project?.id || t.project);

  const filtered = tasks.filter(t =>
    !selected || projectId(t) === selected
  );

  const total = filtered.length;
  const completed = filtered.filter(t => t.status === 'done').length;
  const overdue = filtered.filter(t =>
    t.dueDate && new Date(t.dueDate) < new Date() && t.status !== 'done'
  ).length;

  const estimated = filtered.reduce((s,t) => s + Number(t.estimatedHours || 0), 0);
  const logged = filtered.reduce((s,t) => s + Number(t.loggedHours || 0), 0);
  const rate = total ? Math.round(completed / total * 100) : 0;

  const distribution = [
    { name: 'To Do', value: filtered.filter(t => t.status === 'todo').length },
    { name: 'In Progress', value: filtered.filter(t => t.status === 'in_progress').length },
    { name: 'Completed', value: completed }
  ];

  const priorities = ['low','medium','high'].map(p => ({
    name: p.toUpperCase(),
    Tasks: filtered.filter(t => t.priority === p).length
  }));

  const performance = projects
    .filter(p => !selected || String(p._id || p.id) === selected)
    .map(p => {
      const list = filtered.filter(t => projectId(t) === String(p._id || p.id));
      return {
        name: p.name,
        Total: list.length,
        Completed: list.filter(t => t.status === 'done').length
      };
    });

  function exportCSV() {
    const escape = v => {
      let s = String(v ?? '');
      if (/^[\s]*[=+\-@]/.test(s)) s = "'" + s;
      return '"' + s.replace(/"/g, '""') + '"';
    };

    const rows = [
      ['Task','Project','Status','Priority','Due Date','Estimated Hours','Logged Hours'],
      ...filtered.map(t => [
        t.title,
        t.project?.name || projects.find(p => String(p._id || p.id) === projectId(t))?.name || '',
        t.status,
        t.priority,
        t.dueDate || '',
        t.estimatedHours || 0,
        t.loggedHours || 0
      ])
    ];

    const blob = new Blob(
      [rows.map(r => r.map(escape).join(',')).join('\n')],
      { type: 'text/csv;charset=utf-8;' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'TaskFlow-Report.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <div className="main-content tf-analytics">
      <small>WORKSPACE / ANALYTICS</small>
      <h1>Analytics & Reports</h1>
      <p>Monitor project performance and task completion.</p>

      <div className="analytics-toolbar">
        <select value={selected} onChange={e => setSelected(e.target.value)}>
          <option value="">All Projects</option>
          {projects.map(p => (
            <option key={p._id || p.id} value={p._id || p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <button className="btn" onClick={load}>Refresh</button>
        <button className="btn btn-primary" onClick={exportCSV} disabled={loading || !!error}>
          Export CSV
        </button>
      </div>

      {loading ? <p>Loading analytics...</p> : error ? <p>{error}</p> : <>
        <div className="analytics-kpis">
          {[
            ['Total Tasks', total],
            ['Completion Rate', rate + '%'],
            ['Completed', completed],
            ['Overdue', overdue],
            ['Estimated Hours', estimated + 'h'],
            ['Logged Hours', logged + 'h']
          ].map(([label,value]) => (
            <div className="card analytics-kpi" key={label}>
              <span>{label}</span>
              <strong>{value}</strong>
            </div>
          ))}
        </div>

        <div className="analytics-grid">
          <section className="card">
            <h2>Task Distribution</h2>
            {total ? (
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie data={distribution} dataKey="value" nameKey="name"
                    innerRadius={65} outerRadius={95} paddingAngle={3}>
                    {distribution.map((d,i) => <Cell key={d.name} fill={COLORS[i]}/>)}
                  </Pie>
                  <Tooltip/>
                  <Legend/>
                </PieChart>
              </ResponsiveContainer>
            ) : <p>No task data available.</p>}
          </section>

          <section className="card">
            <h2>Priority Distribution</h2>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={priorities}>
                <XAxis dataKey="name"/>
                <YAxis allowDecimals={false}/>
                <Tooltip/>
                <Bar dataKey="Tasks" radius={[8,8,0,0]}>
                  {priorities.map((p,i) =>
                    <Cell key={p.name} fill={['#3b82f6','#f59e0b','#ef4444'][i]}/>
                  )}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </section>

          <section className="card">
            <h2>Project Performance</h2>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={performance}>
                <XAxis dataKey="name" tick={{fontSize:11}}/>
                <YAxis allowDecimals={false}/>
                <Tooltip/>
                <Legend/>
                <Bar dataKey="Total" fill="#6366f1"/>
                <Bar dataKey="Completed" fill="#16a34a"/>
              </BarChart>
            </ResponsiveContainer>
          </section>

          <section className="card">
            <h2>Time Tracking</h2>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={[
                {name:'Estimated', Hours:estimated},
                {name:'Logged', Hours:logged}
              ]}>
                <XAxis dataKey="name"/>
                <YAxis/>
                <Tooltip/>
                <Bar dataKey="Hours" fill="#6366f1" radius={[8,8,0,0]}/>
              </BarChart>
            </ResponsiveContainer>
          </section>
        </div>
      </>}
    </div>
  );
}
