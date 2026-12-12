import { useState } from 'react';
import {
  Link2, Lock, CheckCircle2,
  Clock, Plus, X
} from 'lucide-react';
import './TaskDependencies.css';

const id = v => String(v?._id || v?.id || v || '');

export function isTaskBlocked(task, tasks) {
  return (task.dependencies || []).some(dep =>
    tasks.find(t => id(t) === id(dep))?.status !== 'done'
  );
}

export default function TaskDependencies({
  task, tasks, canWrite, onChange
}) {
  const [selected, setSelected] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const dependencies = (task.dependencies || []).map(id);
  const blocked = isTaskBlocked(task, tasks);

  const available = tasks.filter(t =>
    id(t) !== id(task) &&
    id(t.project) === id(task.project) &&
    !dependencies.includes(id(t))
  );

  async function save(next) {
    if (!canWrite || busy) return;
    setBusy(true);
    setError('');

    try {
      await onChange(task, next);
      setSelected('');
    } catch (err) {
      setError(
        err.response?.data?.error ||
        err.message ||
        'Unable to update dependencies'
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="tf-dependencies">
      <div className="tf-dependency-heading">
        <strong><Link2 size={17}/> Dependencies</strong>

        {blocked && (
          <span className="tf-blocked">
            <Lock size={13}/> Blocked
          </span>
        )}
      </div>

      {dependencies.length === 0 && (
        <small>No prerequisites required.</small>
      )}

      {dependencies.map(dep => {
        const item = tasks.find(t => id(t) === dep);
        const done = item?.status === 'done';

        return (
          <div className="tf-dependency-row" key={dep}>
            {done
              ? <CheckCircle2 size={18} color="#16a34a"/>
              : <Clock size={18} color="#6366f1"/>}

            <div>
              <strong>{item?.title || 'Unavailable task'}</strong>
              <small>
                {done ? 'Completed' :
                  item?.status === 'in_progress'
                    ? 'In progress' : 'Pending'}
              </small>
            </div>

            {canWrite && (
              <button type="button"
                disabled={busy}
                aria-label="Remove dependency"
                onClick={() => save(
                  dependencies.filter(d => d !== dep)
                )}>
                <X size={16}/>
              </button>
            )}
          </div>
        );
      })}

      {canWrite && (
        <div className="tf-dependency-add">
          <select
            aria-label="Select prerequisite task"
            value={selected}
            disabled={busy}
            onChange={e => setSelected(e.target.value)}>
            <option value="">Select prerequisite...</option>
            {available.map(t => (
              <option key={id(t)} value={id(t)}>
                {t.title}
              </option>
            ))}
          </select>

          <button type="button"
            disabled={!selected || busy}
            onClick={() => save([
              ...dependencies, selected
            ])}>
            <Plus size={17}/> Add
          </button>
        </div>
      )}

      {blocked && (
        <p className="tf-dependency-warning">
          Complete prerequisite tasks first.
        </p>
      )}

      {error && <p role="alert">{error}</p>}
    </section>
  );
}
