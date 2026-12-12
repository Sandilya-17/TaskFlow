export const idOf = v => String(v?._id || v?.id || v || '');
export function summarize(tasks, now = Date.now()) {
  const groups = new Map();
  for (const t of tasks) {
    const id = idOf(t.assignee);
    const g = groups.get(id) || {id, name:t.assignee?.username || t.assignee?.email || (id ? 'Assigned user' : 'Unassigned'), total:0, open:0, overdue:0, estimated:0, logged:0, remaining:0};
    const est = Number(t.estimatedHours)||0, logged = Number(t.loggedHours)||0;
    g.total++; g.estimated+=est; g.logged+=logged;
    if(t.status !== 'done') { g.open++; g.remaining+=Math.max(0,est-logged); if(t.dueDate && Date.parse(t.dueDate)<now) g.overdue++; }
    groups.set(id,g);
  }
  return [...groups.values()].sort((a,b)=>b.remaining-a.remaining || a.name.localeCompare(b.name));
}
export function csvCell(value) {
  let s=String(value??''); if (/^[\s]*[=+@-]|^[\t\r\n]/.test(s)) s="'"+s;
  return '"'+s.replace(/"/g,'""')+'"';
}
