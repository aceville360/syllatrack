// Pure attendance calculations. Dates are local calendar days in `YYYY-MM-DD`
// form so a register for "today" is unambiguous regardless of timezone.

export const ATTENDANCE_STATUSES = ['present', 'late', 'absent', 'excused'];

export const ATTENDANCE_LABELS = {
  present: 'Present',
  late: 'Late',
  absent: 'Absent',
  excused: 'Excused',
};

export const isAttended = (status) => status === 'present' || status === 'late';

export function formatDateKey(date) {
  const value = date instanceof Date ? date : new Date(date);
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, '0');
  const day = String(value.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseDateKey(key) {
  const [year, month, day] = String(key || '').split('-').map(Number);
  if (!year || !month || !day) return null;
  const date = new Date(year, month - 1, day);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function isSchoolDay(value) {
  const date = typeof value === 'string' ? parseDateKey(value) : value;
  if (!date) return false;
  const day = date.getDay();
  return day >= 1 && day <= 5;
}

// Most recent school days, newest first. If `from` is a weekend the list starts
// on the preceding Friday.
export function lastSchoolDays(count, from = new Date()) {
  const days = [];
  const cursor = new Date(from);
  cursor.setHours(12, 0, 0, 0);

  while (days.length < count) {
    if (isSchoolDay(cursor)) days.push(formatDateKey(cursor));
    cursor.setDate(cursor.getDate() - 1);
  }
  return days;
}

export function addDays(dateKey, amount) {
  const date = parseDateKey(dateKey);
  if (!date) return null;
  date.setDate(date.getDate() + amount);
  return formatDateKey(date);
}

export function summarizeAttendance(records = []) {
  const summary = {
    total: records.length,
    present: 0,
    late: 0,
    absent: 0,
    excused: 0,
    attended: 0,
    rate: null,
  };

  records.forEach((record) => {
    if (record.status in summary) summary[record.status] += 1;
  });

  summary.attended = summary.present + summary.late;
  if (summary.total > 0) {
    summary.rate = Math.round((summary.attended / summary.total) * 100);
  }

  return summary;
}

export function summarizeByStudent(records = []) {
  const grouped = new Map();
  records.forEach((record) => {
    const bucket = grouped.get(record.student_id) || [];
    bucket.push(record);
    grouped.set(record.student_id, bucket);
  });

  const summaries = new Map();
  grouped.forEach((studentRecords, studentId) => {
    summaries.set(studentId, summarizeAttendance(studentRecords));
  });
  return summaries;
}

export function summarizeByDate(records = []) {
  const grouped = new Map();
  records.forEach((record) => {
    const key = String(record.date || '').slice(0, 10);
    if (!key) return;
    const bucket = grouped.get(key) || [];
    bucket.push(record);
    grouped.set(key, bucket);
  });

  const summaries = new Map();
  grouped.forEach((dateRecords, key) => {
    summaries.set(key, summarizeAttendance(dateRecords));
  });
  return summaries;
}

// Learners below the threshold over a meaningful number of recorded days.
export function lowAttendanceStudents(summaryByStudent, { threshold = 80, minDays = 5 } = {}) {
  const flagged = [];
  summaryByStudent.forEach((summary, studentId) => {
    if (summary.total >= minDays && summary.rate !== null && summary.rate < threshold) {
      flagged.push({ studentId, ...summary });
    }
  });
  return flagged.sort((a, b) => a.rate - b.rate);
}
