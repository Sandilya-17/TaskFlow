import useLiveDiscussion from '../hooks/useLiveDiscussion';
import { useEffect, useState } from 'react';
import {
  MessageSquare, Send, Pencil, Trash2, RefreshCw
} from 'lucide-react';
import toast from 'react-hot-toast';
import { workspaceApi } from '../services/workspaceApi';
import './TaskDiscussion.css';

function currentUserId() {
  try {
    const payload = localStorage.getItem('token')
      .split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(payload)).id;
  } catch {
    return null;
  }
}

export default function TaskDiscussion({
  taskId, canWrite = false, canManage = false
}) {
  const [comments, setComments] = useState([]);
  const [content, setContent] = useState('');
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const me = currentUserId();
  const path = `/tasks/${taskId}/comments`;

  async function load() {
    try {
      const result = await workspaceApi(path);
      setComments(result.comments || []);
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    if (!taskId) return;
    setContent('');
    setEditing(null);
    load();
    const timer = setInterval(load, 15000);
    return () => clearInterval(timer);
  }, [taskId]);

  const { typing, sendTyping } =
    useLiveDiscussion(taskId, load);

  async function submit(e) {
    e.preventDefault();
    if (!content.trim() || busy) return;

    setBusy(true);

    try {
      await workspaceApi(
        editing ? `${path}/${editing}` : path,
        editing ? 'PUT' : 'POST',
        { content: content.trim() }
      );

      toast.success(editing ? 'Comment updated' : 'Comment posted');
      setContent('');
      setEditing(null);
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(id) {
    if (!confirm('Delete this comment?')) return;

    try {
      await workspaceApi(`${path}/${id}`, 'DELETE');
      await load();
      toast.success('Comment deleted');
    } catch (err) {
      toast.error(err.message);
    }
  }

  function renderContent(value) {
    return value.split(/(@[a-zA-Z0-9_.-]+)/g)
      .map((part, index) =>
        part.startsWith('@')
          ? <span className="td-mention" key={index}>{part}</span>
          : part
      );
  }

  return (
    <section className="td-panel">
      <header className="td-header">
        <MessageSquare size={21}/>
        <h3>Discussion ({comments.length})</h3>
        <button onClick={load} aria-label="Refresh comments">
          <RefreshCw size={17}/>
        </button>
      </header>

      {error && <p role="alert">{error}</p>}
        {typing && (
          <div className="td-typing" role="status">
            <span></span><span></span><span></span>
            Someone is typing...
          </div>
        )}


      {canWrite && (
        <form onSubmit={submit} className="td-form">
          <textarea
            required
            maxLength={5000}
            placeholder="Write a comment... Use @username to mention someone."
            value={content}
            onChange={e => {
              setContent(e.target.value);
              if (e.target.value.trim()) sendTyping();
            }}
          />

          <div className="td-actions">
            <small>{content.length}/5000</small>

            {editing && (
              <button type="button" onClick={() => {
                setEditing(null);
                setContent('');
              }}>Cancel</button>
            )}

            <button className="td-primary"
              disabled={busy || !content.trim()}>
              <Send size={16}/>
              {editing ? 'Save changes' : 'Post comment'}
            </button>
          </div>
        </form>
      )}

      {!comments.length && !error && (
        <div className="td-empty">
          <MessageSquare size={32}/>
          <p>No comments yet.</p>
        </div>
      )}

      {comments.map(comment => {
        const own = String(comment.author?._id) === String(me);
        const name = comment.author?.username || 'User';

        return (
          <article className="td-comment" key={comment._id}>
            <div className="td-avatar">
              {name.charAt(0).toUpperCase()}
            </div>

            <div className="td-content">
              <strong>{name}</strong>
              <small>
                {new Date(comment.createdAt).toLocaleString()}
                {comment.edited ? ' · Edited' : ''}
              </small>

              <p>{renderContent(comment.content)}</p>

              <div className="td-actions">
                {canWrite && own && (
                  <button onClick={() => {
                    setEditing(comment._id);
                    setContent(comment.content);
                  }}><Pencil size={14}/> Edit</button>
                )}

                {canWrite && (own || canManage) && (
                  <button onClick={() => remove(comment._id)}>
                    <Trash2 size={14}/> Delete
                  </button>
                )}
              </div>
            </div>
          </article>
        );
      })}
    </section>
  );
}
