// Aggregations for the termly reports/returns page.

export function enrollmentByClass(students = []) {
  const byClass = new Map();

  students.forEach((student) => {
    const key = student.class || 'Unassigned';
    const row = byClass.get(key) || {
      class: key,
      male: 0,
      female: 0,
      unknown: 0,
      total: 0,
    };
    if (student.sex === 'male') row.male += 1;
    else if (student.sex === 'female') row.female += 1;
    else row.unknown += 1;
    row.total += 1;
    byClass.set(key, row);
  });

  return [...byClass.values()].sort((a, b) =>
    a.class.localeCompare(b.class, undefined, { numeric: true })
  );
}

export function totalsForEnrollment(rows = []) {
  return rows.reduce(
    (totals, row) => ({
      male: totals.male + row.male,
      female: totals.female + row.female,
      unknown: totals.unknown + row.unknown,
      total: totals.total + row.total,
    }),
    { male: 0, female: 0, unknown: 0, total: 0 }
  );
}

export function workloadByTeacher(timetable = [], users = []) {
  const usersById = new Map(users.map((user) => [user.id, user]));
  const byTeacher = new Map();

  timetable.forEach((slot) => {
    if (!slot.teacher_id || !slot.subject) return;
    const row = byTeacher.get(slot.teacher_id) || {
      teacherId: slot.teacher_id,
      name: usersById.get(slot.teacher_id)?.name || 'Unknown teacher',
      periods: 0,
      subjects: new Set(),
      classes: new Set(),
    };
    row.periods += Number(slot.periods_per_slot) || 1;
    row.subjects.add(slot.subject);
    row.classes.add(slot.class);
    byTeacher.set(slot.teacher_id, row);
  });

  return [...byTeacher.values()]
    .map((row) => ({
      teacherId: row.teacherId,
      name: row.name,
      periods: row.periods,
      subjects: [...row.subjects].sort(),
      classes: [...row.classes].sort(),
    }))
    .sort((a, b) => b.periods - a.periods);
}

export function assessmentAveragesBySubject(assessments = []) {
  const groups = new Map();

  assessments.forEach((assessment) => {
    const max = Number(assessment.max_score);
    const avg = Number(assessment.avg_score);
    if (!max || !Number.isFinite(avg)) return;

    const key = assessment.subject || 'General';
    const row = groups.get(key) || { subject: key, sum: 0, count: 0, pass: 0, learners: 0 };
    row.sum += (avg / max) * 100;
    row.count += 1;
    row.pass += Number(assessment.pass_count) || 0;
    row.learners += Number(assessment.total_learners) || 0;
    groups.set(key, row);
  });

  return [...groups.values()]
    .map((row) => ({
      subject: row.subject,
      average: Math.round(row.sum / row.count),
      assessments: row.count,
      passRate: row.learners ? Math.round((row.pass / row.learners) * 100) : null,
    }))
    .sort((a, b) => a.subject.localeCompare(b.subject));
}

export function toCsv(headers, rows) {
  const escape = (value) => {
    const text = String(value ?? '');
    // Guard against spreadsheet formula injection from names/notes.
    const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  return [
    headers.map(escape).join(','),
    ...rows.map((row) => row.map(escape).join(',')),
  ].join('\n');
}
