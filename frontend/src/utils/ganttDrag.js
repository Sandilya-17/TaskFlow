const DAY = 86400000;
function localDate(value) {
  const d = new Date(value);
  return new Date(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate(),12).toISOString();
}

export function beginGanttDrag(event, options) {
  if (event.button !== 0 || !options.canEdit) return;

  const bar = event.currentTarget.closest('.gantt-bar');
  const track = bar?.closest('.gantt-track');

  if (!bar || !track) return;

  const trackWidth = track.getBoundingClientRect().width;
  if (!trackWidth || options.range <= 0) return;

  const startX = event.clientX;
  const pointerId = event.pointerId;
  const target = event.currentTarget;
  const mode = options.mode || 'move';

  const start = options.start;
  const end = options.end;

  if (!Number.isFinite(start) || !Number.isFinite(end)) return;

  event.preventDefault();
  event.stopPropagation();

  const originalLeft = bar.style.left;
  const originalWidth = bar.style.width;

  let delta = 0;
  let nextStart = start;
  let nextEnd = end;

  target.setPointerCapture(pointerId);
  bar.classList.add('gantt-dragging');

  function move(e) {
    if (e.pointerId !== pointerId) return;

    delta = Math.round(
      (e.clientX - startX) /
      trackWidth * options.range / DAY
    );

    nextStart = start;
    nextEnd = end;

    if (mode === 'move') {
      nextStart += delta * DAY;
      nextEnd += delta * DAY;
    } else if (mode === 'start') {
      nextStart = Math.min(end, start + delta * DAY);
    } else if (mode === 'end') {
      nextEnd = Math.max(start, end + delta * DAY);
    }

    bar.style.left =
      `calc(${originalLeft} + ${(nextStart-start)/options.range*100}%)`;

    if (!options.milestone) {
      bar.style.width =
        `${(nextEnd-nextStart+DAY)/options.range*100}%`;
    }
  }

  function cleanup() {
    target.removeEventListener('pointermove', move);
    target.removeEventListener('pointerup', finish);
    target.removeEventListener('pointercancel', cancel);
    target.removeEventListener('lostpointercapture', cancel);

    bar.classList.remove('gantt-dragging');
    bar.style.left = originalLeft;
    bar.style.width = originalWidth;

    if (target.hasPointerCapture(pointerId)) {
      target.releasePointerCapture(pointerId);
    }
  }

  function cancel() {
    cleanup();
  }

  async function finish(e) {
    if (e.pointerId !== pointerId) return;

    cleanup();

    if (nextStart === start && nextEnd === end) return;

    try {
      await options.onSave({
        startDate: localDate(nextStart),
        dueDate: localDate(nextEnd)
      });
    } catch (error) {
      options.onError?.(
        error.response?.data?.error ||
        error.message ||
        'Unable to update schedule'
      );
    }
  }

  target.addEventListener('pointermove', move);
  target.addEventListener('pointerup', finish);
  target.addEventListener('pointercancel', cancel);
  target.addEventListener('lostpointercapture', cancel);
}
