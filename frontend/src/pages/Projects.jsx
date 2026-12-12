import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'react-hot-toast';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export default function Projects() {
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editProject, setEditProject] = useState(null);
  const [createData, setCreateData] = useState({ name: '', description: '', category: 'General', dueDate: '' });
  const navigate = useNavigate();

  useEffect(() => {
    fetchProjects();
  }, []);

  const fetchProjects = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_BASE}/api/projects`);
      setProjects(res.data.projects);
      const t = await axios.get(`${API_BASE}/api/tasks`); setTasks(t.data.tasks || []);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to load projects');
    } finally {
      setLoading(false);
    }
  };

  const filteredProjects = projects.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.description.toLowerCase().includes(search.toLowerCase())
  );

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post(`${API_BASE}/api/projects`, {...createData,dueDate:createData.dueDate?new Date(createData.dueDate).toISOString():null});
      setProjects((prev) => [...prev, res.data.project]);
      toast.success('Project created successfully');
      setShowModal(false);
      setCreateData({ name: '', description: '', category: 'General', dueDate: '' });
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to create project');
    }
  };

  const handleEdit = async (e) => {
    e.preventDefault();
    if (!editProject) return;
    try {
      const res = await axios.put(`${API_BASE}/api/projects/${editProject._id}`, {
        category: editProject.category || "General", dueDate: editProject.dueDate?new Date(editProject.dueDate).toISOString():null,
        name: editProject.name,
        description: editProject.description,
      });
      setProjects((prev) => prev.map((p) => (p._id === editProject._id ? res.data.project : p)));
      toast.success('Project updated successfully');
      setShowModal(false);
      setEditProject(null);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update project');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this project?')) {
      return;
    }
    try {
      await axios.delete(`${API_BASE}/api/projects/${id}`);
      setProjects((prev) => prev.filter((p) => p._id !== id));
      toast.success('Project deleted successfully');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to delete project');
    }
  };

  return (
    <div className="main-content">
      <header className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Projects</h1>
        <button
          className="btn btn-primary"
          onClick={() => { setShowModal(true); setEditProject(null); }}
        >
          New Project
        </button>
      </header>

      <div className="mb-6">
        <input
          type="text"
          placeholder="Search projects..."
          className="form-input"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1,2,3].map(i => <div key={i} className="skeleton h-24" />)}
        </div>
      ) : filteredProjects.length === 0 ? (
        <div className="empty-state">
          <svg className="w-12 h-12 mx-auto mb-4 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
          </svg>
          <p>No projects found</p>
          <p className="text-sm">Create your first project to get started</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredProjects.map((project) => (
            <div key={project._id} className="card relative group">
              <span className="tf-pill">{project.category || 'General'}</span>
              <h3 className="font-semibold mb-1">{project.name}</h3>
              <p className="text-sm text-slate-600 mb-4">{project.description}</p>
              <p>{project.dueDate ? 'Due '+new Date(project.dueDate).toLocaleDateString() : 'No deadline'}</p>
              {(()=>{const list=tasks.filter(t=>String(t.project?._id||t.project?.id||t.project)===String(project._id));const done=list.filter(t=>t.status==='done').length;const pct=list.length?Math.round(done/list.length*100):0;return <div className="tf-project"><span>{done}/{list.length} completed · {pct}%</span><progress max="100" value={pct}/><span className="tf-pill">{list.length&&done===list.length?'Completed':project.dueDate&&Date.parse(project.dueDate)<Date.now()?'Overdue':'On track'}</span></div>})()}
              <div className="flex gap-2">
                <Link to={`/projects/${project._id}`} className="btn btn-primary btn-sm">
                  View Tasks
                </Link>
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => { setEditProject(project); setShowModal(true); }}
                >
                  Edit
                </button>
                <button
                  className="btn btn-danger btn-sm"
                  onClick={() => handleDelete(project._id)}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="modal-overlay" onClick={() => { setShowModal(false); setEditProject(null); }}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-xl font-bold mb-4">{editProject ? 'Edit Project' : 'New Project'}</h2>
            <form onSubmit={editProject ? handleEdit : handleCreate}>
              <div className="form-group">
                <label htmlFor="proj-name">Name</label>
                <input
                  id="proj-name"
                  type="text"
                  className="form-input"
                  value={editProject ? editProject.name : createData.name}
                  onChange={(e) => {
                    if (editProject) setEditProject({ ...editProject, name: e.target.value });
                    else setCreateData({ ...createData, name: e.target.value });
                  }}
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="proj-desc">Description</label>
                <textarea
                  id="proj-desc"
                  className="form-input"
                  value={editProject ? editProject.description : createData.description}
                  onChange={(e) => {
                    if (editProject) setEditProject({ ...editProject, description: e.target.value });
                    else setCreateData({ ...createData, description: e.target.value });
                  }}
                  rows={3}
                />
              </div>
              <div className="form-group"><label>Category</label><input value={(editProject||createData).category||''} onChange={e=>editProject?setEditProject({...editProject,category:e.target.value}):setCreateData({...createData,category:e.target.value})}/></div>
              <div className="form-group"><label>Deadline</label><input type="date" value={((editProject||createData).dueDate||'').slice(0,10)} onChange={e=>editProject?setEditProject({...editProject,dueDate:e.target.value}):setCreateData({...createData,dueDate:e.target.value})}/></div>
              <div className="flex gap-2 justify-end">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => { setShowModal(false); setEditProject(null); }}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editProject ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}