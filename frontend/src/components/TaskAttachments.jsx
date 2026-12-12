import { useEffect, useRef, useState } from 'react';
import {
  Paperclip, UploadCloud, Download,
  Trash2, FileText, RefreshCw
} from 'lucide-react';
import toast from 'react-hot-toast';
import { workspaceApi } from '../services/workspaceApi';
import './TaskAttachments.css';

const BASE = (import.meta.env.VITE_API_URL ||
  'http://localhost:3000').replace(/\/+$/, '');

const API = BASE.endsWith('/api') ? BASE : BASE + '/api';

const auth = () => ({
  Authorization: `Bearer ${localStorage.getItem('token')}`
});

function currentUserId() {
  try {
    return JSON.parse(atob(localStorage.getItem('token')
      .split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).id;
  } catch {
    return null;
  }
}

export default function TaskAttachments({
  taskId, canWrite = false, canManage = false
}) {
  const [files, setFiles] = useState([]);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState('');
  const input = useRef(null);

  const path = `/tasks/${taskId}/attachments`;

  async function load() {
    try {
      const result = await workspaceApi(path);
      setFiles(result.attachments || []);
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    load();
  }, [taskId]);

  async function upload(file) {
    if (!file || !canWrite || busy) return;

    if (file.size > 10 * 1024 * 1024) {
      return toast.error('Maximum file size is 10 MB');
    }

    setBusy(true);

    try {
      const form = new FormData();
      form.append('file', file);

      const response = await fetch(API + path, {
        method: 'POST',
        headers: auth(),
        body: form
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || result.message || 'Upload failed');
      }

      toast.success('File uploaded');
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  }

  async function download(file) {
    try {
      const response = await fetch(
        `${API}${path}/${file._id}/download`,
        { headers: auth() }
      );

      if (!response.ok) {
        throw new Error('Download failed');
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');

      link.href = url;
      link.download = file.originalName;
      document.body.appendChild(link);
      link.click();
      link.remove();

      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function remove(file) {
    if (!confirm(`Delete ${file.originalName}?`)) return;

    try {
      await workspaceApi(`${path}/${file._id}`, 'DELETE');
      toast.success('Attachment deleted');
      await load();
    } catch (err) {
      toast.error(err.message);
    }
  }

  function formatSize(bytes) {
    return bytes >= 1048576
      ? `${(bytes / 1048576).toFixed(2)} MB`
      : `${(bytes / 1024).toFixed(1)} KB`;
  }

  return (
    <section className="ta-panel">
      <header className="ta-header">
        <Paperclip size={21}/>
        <h3>Attachments ({files.length})</h3>
        <button onClick={load} aria-label="Refresh attachments">
          <RefreshCw size={17}/>
        </button>
      </header>

      {error && <p role="alert">{error}</p>}

      {canWrite && (
        <div
          className={`ta-drop ${dragging ? 'dragging' : ''}`}
          onDragOver={e => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={e => {
            e.preventDefault();
            setDragging(false);
            upload(e.dataTransfer.files[0]);
          }}
        >
          <UploadCloud size={38}/>
          <strong>{busy ? 'Uploading file...' : 'Drag and drop a file'}</strong>
          <span>PDF, images, documents and spreadsheets</span>

          <input
            ref={input}
            type="file"
            hidden
            accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.csv,.docx,.xlsx,.pptx"
            onChange={e => upload(e.target.files[0])}
          />

          <button className="ta-primary"
            disabled={busy}
            onClick={() => input.current?.click()}>
            Choose file
          </button>

          <small>Maximum 10 MB per file</small>
        </div>
      )}

      {!files.length && !error && (
        <p className="ta-empty">No attachments yet.</p>
      )}

      {files.map(file => {
        const uploader = file.uploadedBy?._id || file.uploadedBy;
        const me = currentUserId();
        const own = me && String(uploader) === String(me);

        return (
          <article className="ta-file" key={file._id}>
            <div className="ta-icon">
              <FileText size={24}/>
            </div>

            <div className="ta-info">
              <strong>{file.originalName}</strong>
              <small>
                {formatSize(file.size)} ·
                {' '}{file.uploadedBy?.username || 'User'}
              </small>
              <small>
                {new Date(file.createdAt).toLocaleString()}
              </small>
            </div>

            <button aria-label="Download file"
              onClick={() => download(file)}>
              <Download size={18}/>
            </button>

            {(canManage || (canWrite && own)) && (
              <button aria-label="Delete file"
                onClick={() => remove(file)}>
                <Trash2 size={18}/>
              </button>
            )}
          </article>
        );
      })}
    </section>
  );
}
