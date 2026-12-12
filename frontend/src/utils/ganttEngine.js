export const DAY = 86400000;

export const getId = v =>
  String(v?._id || v?.id || v || '');

export function dayValue(value) {
  if (!value) return NaN;
  const d = new Date(value);
  return Date.UTC(
    d.getFullYear(),
    d.getMonth(),
    d.getDate()
  );
}

export function taskProgress(task) {
  if (task.status === 'done') return 100;

  const checklist = task.checklist || [];

  if (checklist.length) {
    return Math.min(99, Math.round(
      checklist.filter(c => c.done).length
      / checklist.length * 100
    ));
  }

  return task.status === 'in_progress' ? 50 : 0;
}

export function taskSchedule(task) {
  const end = dayValue(task.dueDate);
  const explicitStart = dayValue(task.startDate);
  const fallback = dayValue(task.createdAt);

  const start = task.milestone ? end :
    Number.isFinite(explicitStart) ? explicitStart :
    Number.isFinite(fallback) ? Math.min(fallback, end) : end;

  return {
    start,
    end,
    valid: Number.isFinite(start) &&
      Number.isFinite(end) && start <= end,
    duration: task.milestone ? 0 :
      Math.max(1, (end - start) / DAY + 1)
  };
}

export function analyzeSchedule(tasks) {
  const nodes = new Map();
  const conflicts = [];
  const critical = new Set();

  for (const task of tasks) {
    const schedule = taskSchedule(task);

    if (!schedule.valid) {
      if (task.dueDate) {
        conflicts.push({
          task: getId(task),
          message: 'Invalid schedule dates'
        });
      }
      continue;
    }

    nodes.set(getId(task), {
      task,
      ...schedule,
      deps: (task.dependencies || []).map(getId),
      successors: [],
      earlyStart: 0,
      earlyFinish: 0,
      lateStart: 0,
      lateFinish: 0
    });
  }

  const indegree = new Map();
  let incomplete = false;

  for (const [id, node] of nodes) {
    let count = 0;

    for (const dep of node.deps) {
      const previous = nodes.get(dep);

      if (!previous) {
        incomplete = true;
        conflicts.push({
          task: id,
          message: 'Prerequisite has no valid schedule'
        });
        continue;
      }

      previous.successors.push(id);
      count++;

      if (previous.end >= node.start) {
        conflicts.push({
          task: id,
          message: 'Overlaps prerequisite: ' +
            previous.task.title
        });
      }
    }

    indegree.set(id, count);
  }

  const queue = [...nodes.keys()].filter(
    id => indegree.get(id) === 0
  );

  const order = [];

  for (let i = 0; i < queue.length; i++) {
    const id = queue[i];
    const node = nodes.get(id);

    order.push(id);

    node.earlyStart = Math.max(
      0,
      ...node.deps.map(
        dep => nodes.get(dep)?.earlyFinish || 0
      )
    );

    node.earlyFinish =
      node.earlyStart + node.duration;

    for (const next of node.successors) {
      indegree.set(next, indegree.get(next) - 1);

      if (indegree.get(next) === 0) {
        queue.push(next);
      }
    }
  }

  const hasCycle = order.length !== nodes.size;

  if (hasCycle) {
    return {
      critical,
      conflicts,
      hasCycle,
      incomplete,
      duration: null
    };
  }

  const duration = Math.max(
    0,
    ...[...nodes.values()].map(n => n.earlyFinish)
  );

  for (const id of [...order].reverse()) {
    const node = nodes.get(id);

    node.lateFinish = node.successors.length
      ? Math.min(...node.successors.map(
          next => nodes.get(next).lateStart
        ))
      : duration;

    node.lateStart =
      node.lateFinish - node.duration;

    if (!incomplete &&
        Math.abs(node.lateStart - node.earlyStart) < 0.0001) {
      critical.add(id);
    }
  }

  return {
    critical,
    conflicts,
    hasCycle,
    incomplete,
    duration
  };
}
