import { useState } from 'react';

const dateOnly = value =>
  value ? new Date(value).toISOString().slice(0, 10) : '';

export default function GanttEditor({
  task, onSave, onClose
}) {
  const [start, setStart] = useState(
    dateOnly(task.startDate || task.dueDate)
  );
  const [due, setDue] = useState(
    dateOnly(task.dueDate)
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    setError('');

    if (!start || !due || start > due) {
      setError('Enter a valid date range.');
      return;
    }

    setBusy(true);

    try {
      await onSave(task, {
        startDate: new Date(start).toISOString(),
        dueDate: new Date(due).toISOString()
      });

      onClose();
    } catch (err) {
      setError(
        err.response?.data?.error ||
        err.message ||
        'Unable to save schedule'
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="gantt-editor-overlay">
      <form className="card gantt-editor" onSubmit={submit}>
        <small>SCHEDULE EDITOR</small>
        <h2>{task.title}</h2>

        <label>Start date</label>
        <input type="date" required value={start}
          onChange={e => setStart(e.target.value)}/>

        <label>Due date</label>
        <input type="date" required value={due}
          min={start}
          onChange={e => setDue(e.target.value)}/>

        {error && <p role="alert">{error}</p>}

        <div className="gantt-editor-actions">
          <button type="button"
            className="btn btn-secondary"
            disabled={busy} onClick={onClose}>
            Cancel
          </button>

          <button type="submit"
            className="btn btn-primary"
            disabled={busy}>
            {busy ? 'Saving...' : 'Save schedule'}
          </button>
        </div>
      </form>
    </div>
  );
}
