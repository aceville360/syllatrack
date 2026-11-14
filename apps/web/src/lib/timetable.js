// Pure timetable helpers. Records are st_timetable rows: { class, subject,
// day_of_week, time_slot, periods_per_slot }.

export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

export function parseSlot(slot) {
  const match = String(slot || '').match(/^(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})$/);
  if (!match) return null;
  return { start: match[1], end: match[2] };
}

export function sortSlots(slots) {
  return [...slots].sort((a, b) => {
    const left = parseSlot(a)?.start || a;
    const right = parseSlot(b)?.start || b;
    return left.localeCompare(right, undefined, { numeric: true });
  });
}

export function cellKey(day, slot) {
  return `${day}\u0000${slot}`;
}

export function buildMatrix(records) {
  const slots = sortSlots([...new Set(records.map((record) => record.time_slot).filter(Boolean))]);
  const cells = new Map();
  records.forEach((record) => {
    if (!record.time_slot || !record.day_of_week) return;
    cells.set(cellKey(record.day_of_week, record.time_slot), record);
  });
  return { slots, days: DAYS, cells };
}

export function subjectLoad(records) {
  const load = new Map();
  records.forEach((record) => {
    if (!record.subject) return;
    const periods = Number(record.periods_per_slot) || 1;
    load.set(record.subject, (load.get(record.subject) || 0) + periods);
  });
  return load;
}

export function scheduledSlotsFor(records, classLevel, subject) {
  return records.filter(
    (record) => record.class === classLevel && record.subject === subject
  ).length;
}
