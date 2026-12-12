import useTeamPresence from '../hooks/useTeamPresence';
import MemberPresence from '../components/MemberPresence';
import { useEffect, useState } from 'react';
import { Users, Plus, Search, Shield, Trash2, Pencil, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import './Teams.css';

const API = 'http://localhost:3000/api';
const id = value => value?._id || value?.id || value;

async function request(path, method = 'GET', data) {
  const response = await fetch(API + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${localStorage.getItem('token')}`
    },
    ...(data ? { body: JSON.stringify(data) } : {})
  });

  const result = await response.json();

  if (!response.ok || result.success === false) {
    throw new Error(result.error || result.message || 'Request failed');
  }

  return result;
}

function currentUserId() {
  try {
    const token = localStorage.getItem('token');
    const payload = token.split('.')[1]
      .replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(payload)).id;
  } catch {
    return null;
  }
}

export default function Teams() {
  const [teams, setTeams] = useState([]);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState(null);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('member');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const me = currentUserId();

  async function load() {
    setLoading(true);
    try {
      const result = await request('/teams');
      setTeams(result.teams || []);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  function myRole(team) {
    if (!me) return 'viewer';
    if (String(id(team.owner)) === String(me)) return 'owner';

    return team.members?.find(
      m => String(id(m.user)) === String(me)
    )?.role || 'viewer';
  }

  async function action(fn, message) {
    setBusy(true);
    try {
      await fn();
      await load();
      toast.success(message);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusy(false);
    }
  }

  const active = teams.find(t => id(t) === selected);
  const onlineMembers = useTeamPresence(active ? id(active) : null);
  const filtered = teams.filter(t =>
    `${t.name} ${t.description || ''}`
      .toLowerCase().includes(search.toLowerCase())
  );

  const memberCount = teams.reduce(
    (sum, t) => sum + (t.members?.length || 0) + 1, 0
  );

  return (
    <section className="teams-page">
      <header className="teams-header">
        <div>
          <small>WORKSPACE / COLLABORATION</small>
          <h1>Teams</h1>
          <p>Build better projects together.</p>
        </div>
        <button className="team-primary"
          onClick={() => setForm({ name: '', description: '' })}>
          <Plus size={18}/> Create team
        </button>
      </header>

      <div className="teams-stats">
        <article><Users/><strong>{teams.length}</strong><span>Workspaces</span></article>
        <article><Users/><strong>{memberCount}</strong><span>Team memberships</span></article>
        <article><Shield/><strong>{teams.filter(t => myRole(t) === 'owner').length}</strong><span>Owned teams</span></article>
      </div>

      <div className="teams-toolbar">
        <Search size={19}/>
        <input placeholder="Search workspaces..."
          value={search} onChange={e => setSearch(e.target.value)}/>
        <button onClick={load} aria-label="Refresh teams"><RefreshCw size={18}/></button>
      </div>

      {loading && <p>Loading workspaces...</p>}

      {!loading && !filtered.length && (
        <div className="team-empty">
          <Users size={40}/>
          <h2>No teams found</h2>
          <p>Create a workspace or change your search.</p>
        </div>
      )}

      <div className="teams-grid">
        {filtered.map(team => (
          <article className="team-card" key={id(team)}>
            <div className="team-card-top">
              <div className="team-avatar">{team.name[0].toUpperCase()}</div>
              <span className="team-role">{myRole(team)}</span>
            </div>
            <h2>{team.name}</h2>
            <p>{team.description || 'Team workspace'}</p>
            <div className="team-meta">
              <Users size={17}/> {(team.members?.length || 0) + 1} members
            </div>
            <div className="team-actions">
              <button onClick={() => {
                setSelected(id(team)); setEmail(''); setRole('member');
              }}>View members</button>

              {['owner','admin'].includes(myRole(team)) && (
                <button aria-label="Edit team"
                  onClick={() => setForm({
                    id: id(team), name: team.name,
                    description: team.description || ''
                  })}><Pencil size={16}/></button>
              )}

              {myRole(team) === 'owner' && (
                <button aria-label="Delete team" disabled={busy}
                  onClick={() => {
                    if (confirm('Delete this team?')) {
                      action(() => request(`/teams/${id(team)}`, 'DELETE'), 'Team deleted');
                    }
                  }}><Trash2 size={16}/></button>
              )}
            </div>
          </article>
        ))}
      </div>

      {form && (
        <div className="team-overlay">
          <form className="team-dialog" onSubmit={e => {
            e.preventDefault();
            action(async () => {
              await request(
                form.id ? `/teams/${form.id}` : '/teams',
                form.id ? 'PUT' : 'POST',
                { name: form.name, description: form.description }
              );
              setForm(null);
            }, 'Workspace saved');
          }}>
            <h2>{form.id ? 'Edit team' : 'Create workspace'}</h2>
            <label>Team name</label>
            <input required maxLength={100} value={form.name}
              onChange={e => setForm({...form, name:e.target.value})}/>
            <label>Description</label>
            <textarea maxLength={1000} value={form.description}
              onChange={e => setForm({...form, description:e.target.value})}/>
            <div className="team-actions">
              <button type="button" onClick={() => setForm(null)}>Cancel</button>
              <button className="team-primary" disabled={busy}>Save workspace</button>
            </div>
          </form>
        </div>
      )}

      {active && (
        <div className="team-overlay">
          <div className="team-dialog">
            <h2>{active.name}</h2>
            <p>Workspace members and permissions</p>
        <p style={{fontSize:13,fontWeight:600,color:'#16a34a'}}>
          {Array.isArray(onlineMembers)
            ? `${onlineMembers.length} online`
            : 'Presence unavailable'}
        </p>
        

            <div className="team-member">
              <div>
                <strong>{active.owner?.username || 'Workspace owner'}</strong>
                <small>{active.owner?.email}</small>
<MemberPresence userId={id(active.owner)} online={onlineMembers} />
              </div>
              <span className="team-role">Owner</span>
            </div>

            {active.members?.map(member => (
              <div className="team-member" key={id(member.user)}>
                <div>
                  <strong>{member.user?.username || 'Member'}</strong>
                  <small>{member.user?.email}</small><MemberPresence userId={id(member.user)} online={onlineMembers} />
                </div>

                {myRole(active) === 'owner' ? (
                  <>
                    <select disabled={busy} value={member.role}
                      onChange={e => action(
                        () => request(`/teams/${selected}/members/${id(member.user)}`,
                          'PUT', { role: e.target.value }),
                        'Role updated'
                      )}>
                      <option value="admin">Admin</option>
                      <option value="member">Member</option>
                      <option value="viewer">Viewer</option>
                    </select>
                    <button disabled={busy} aria-label="Remove member"
                      onClick={() => {
                        if (confirm('Remove this member?')) {
                          action(() => request(
                            `/teams/${selected}/members/${id(member.user)}`,
                            'DELETE'
                          ), 'Member removed');
                        }
                      }}><Trash2 size={16}/></button>
                  </>
                ) : <span className="team-role">{member.role}</span>}
              </div>
            ))}

            {['owner','admin'].includes(myRole(active)) && (
              <form className="team-add-member" onSubmit={e => {
                e.preventDefault();
                action(async () => {
                  await request(`/teams/${selected}/members`, 'POST', {email, role});
                  setEmail('');
                }, 'Member added');
              }}>
                <h3>Add registered user</h3>
                <input type="email" required placeholder="Email address"
                  value={email} onChange={e => setEmail(e.target.value)}/>
                <select value={role} onChange={e => setRole(e.target.value)}>
                  <option value="member">Member</option>
                  <option value="viewer">Viewer</option>
                  {myRole(active) === 'owner' && <option value="admin">Admin</option>}
                </select>
                <button className="team-primary" disabled={busy}>Add member</button>
              </form>
            )}

            <button onClick={() => setSelected(null)}>Close</button>
          </div>
        </div>
      )}
    </section>
  );
}
