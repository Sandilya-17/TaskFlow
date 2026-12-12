import { useState } from 'react';
import {
  ChevronDown, ChevronRight, Plus,
  CheckCircle2, Circle, Pencil, Trash2
} from 'lucide-react';
import './Subtasks.css';

export default function Subtasks({
  parent, tasks, canWrite, canManage,
  onCreate, onEdit, onDelete, onStatus
}) {
  const [expanded, setExpanded] = useState(true);
  const id = v => v?._id || v?.id || v;

  const children = tasks.filter(t =>
    t.parentTask &&
    String(id(t.parentTask)) === String(id(parent))
  );

  const completed = children.filter(
    t => t.status === 'done'
  ).length;

  const progress = children.length
    ? Math.round(completed / children.length * 100)
    : 0;

  return (
    <section className="tf-subtasks">
      <div className="tf-subtasks-header">
        <button type="button"
          className="tf-subtasks-toggle"
          onClick={() => setExpanded(v => !v)}
          aria-expanded={expanded}>
          {expanded
            ? <ChevronDown size={17}/>
            : <ChevronRight size={17}/>}
          Subtasks ({children.length})
        </button>

        <span>{completed}/{children.length} completed</span>
      </div>

      {children.length > 0 && (
        <div className="tf-subtasks-progress"
          role="progressbar"
          aria-label="Subtask completion"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}>
          <div style={{width: `${progress}%`}}/>
        </div>
      )}

      {expanded && (
        <div className="tf-subtasks-list">
          {children.map(task => (
            <div className="tf-subtask-row" key={id(task)}>
              <button type="button"
                disabled={!canWrite}
                className="tf-subtask-icon"
                aria-label="Toggle completion"
                onClick={() => onStatus(task,
                  task.status === 'done' ? 'todo' : 'done')}>
                {task.status === 'done'
                  ? <CheckCircle2 size={20} color="#16a34a"/>
                  : <Circle size={20}/>}
              </button>

              <div className="tf-subtask-name">
                <strong>{task.title}</strong>
                <small>{task.priority} priority</small>
              </div>

              <select
                aria-label="Subtask status"
                disabled={!canWrite}
                value={task.status}
                onChange={e => onStatus(task, e.target.value)}>
                <option value="todo">To Do</option>
                <option value="in_progress">In Progress</option>
                <option value="done">Completed</option>
              </select>

              {canWrite && (
                <button type="button"
                  className="tf-subtask-icon"
                  aria-label="Edit subtask"
                  onClick={() => onEdit(task)}>
                  <Pencil size={16}/>
                </button>
              )}

              {canManage && (
                <button type="button"
                  className="tf-subtask-icon"
                  aria-label="Delete subtask"
                  onClick={() => onDelete(task)}>
                  <Trash2 size={16}/>
                </button>
              )}
            </div>
          ))}

          {canWrite && (
            <button type="button"
              className="tf-subtask-add"
              onClick={() => onCreate(id(parent))}>
              <Plus size={17}/> Add subtask
            </button>
          )}
        </div>
      )}
    </section>
  );
}
