const DAY = 86400000;

function shiftDate(value, days) {
  const date = new Date(value);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString();
}

export function startGanttDrag(
  event, task, totalDays, onSave, mode = 'move'
) {
  if (event.button !== 0 || !task.dueDate) return;

  const bar = event.currentTarget.closest('.gantt-bar');
  const track = bar?.closest('.gantt-track');

  if (!bar || !track || totalDays <= 0) return;

  const pixelsPerDay =
    track.getBoundingClientRect().width / totalDays;

  if (!Number.isFinite(pixelsPerDay) || pixelsPerDay <= 0) return;

  event.preventDefault();
  event.stopPropagation();

  const startX = event.clientX;
  const pointerId = event.pointerId;
  const originalWidth = bar.getBoundingClientRect().width;
  const originalStyleWidth = bar.style.width;
  const originalTransform = bar.style.transform;

  const start = task.startDate || task.dueDate;
  const due = task.dueDate;

  const duration = Math.max(
    0,
    Math.floor((new Date(due) - new Date(start)) / DAY)
  );

  let delta = 0;

  bar.classList.add('gantt-dragging');

  function move(e) {
    if (e.pointerId !== pointerId) return;

    delta = Math.round(
      (e.clientX - startX) / pixelsPerDay
    );

    if (mode === 'resize') {
      delta = Math.max(-duration, delta);
      bar.style.width = `${Math.max(
        8, originalWidth + delta * pixelsPerDay
      )}px`;
    } else {
      bar.style.transform =
        `translateX(${delta * pixelsPerDay}px)`;
    }
  }

  function cleanup() {
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', finish);
    window.removeEventListener('pointercancel', cancel);
    window.removeEventListener('blur', cleanup);

    bar.style.width = originalStyleWidth;
    bar.style.transform = originalTransform;
    bar.classList.remove('gantt-dragging');
  }

  function cancel(e) {
    if (e.pointerId === pointerId) cleanup();
  }

  async function finish(e) {
    if (e.pointerId !== pointerId) return;
    cleanup();

    if (!delta) return;

    const dates = {
      startDate: mode === 'resize'
        ? new Date(start).toISOString()
        : shiftDate(start, delta),
      dueDate: shiftDate(due, delta)
    };

    try {
      await onSave(task, dates);
    } catch (error) {
      window.alert(
        error.response?.data?.error ||
        error.message ||
        'Unable to reschedule task'
      );
    }
  }

  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', finish);
  window.addEventListener('pointercancel', cancel);
  window.addEventListener('blur', cleanup);
}
