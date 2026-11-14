import pb from '@/lib/pocketbaseClient';
import { parseCsv } from '@/lib/csv';

// ---------- Roster ----------

export async function loadStudents({ schoolId, classLevel, includeArchived = false, enrollmentStatus } = {}) {
  if (!schoolId) return [];

  const params = { schoolId };
  let filterText = 'school_id = {:schoolId}';
  if (classLevel) {
    filterText += ' && class = {:classLevel}';
    params.classLevel = classLevel;
  }
  if (!includeArchived) {
    filterText += ' && (status = "" || status = "active")';
  }
  if (enrollmentStatus) {
    filterText += ' && enrollment_status = {:enrollmentStatus}';
    params.enrollmentStatus = enrollmentStatus;
  }
  const filter = pb.filter(filterText, params);

  return pb.collection('st_students').getFullList({
    filter,
    sort: 'name',
    $autoCancel: false,
  });
}

const toPbDate = (value) => {
  if (!value) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return `${value} 00:00:00.000Z`;
  return value;
};

export async function createStudent({
  schoolId,
  classLevel,
  name,
  admissionNo,
  guardianName,
  guardianPhone,
  guardianEmail,
  notes,
  lin,
  sex,
  dateOfBirth,
  admissionDate,
  enrollmentStatus,
  exitDate,
  exitReason,
}) {
  return pb.collection('st_students').create(
    {
      school_id: schoolId,
      class: classLevel,
      name,
      admission_no: admissionNo || '',
      lin: lin || '',
      sex: sex || '',
      date_of_birth: toPbDate(dateOfBirth),
      admission_date: toPbDate(admissionDate),
      enrollment_status: enrollmentStatus || 'active',
      exit_date: toPbDate(exitDate),
      exit_reason: exitReason || '',
      guardian_name: guardianName || '',
      guardian_phone: guardianPhone || '',
      guardian_email: guardianEmail || '',
      status: 'active',
      notes: notes || '',
    },
    { $autoCancel: false }
  );
}

export async function updateStudent(id, patch) {
  return pb.collection('st_students').update(id, patch, { $autoCancel: false });
}

export async function archiveStudent(id, archived = true) {
  return pb.collection('st_students').update(id, { status: archived ? 'archived' : 'active' }, {
    $autoCancel: false,
  });
}

// ---------- CSV import ----------

export async function importStudentsCsv({ schoolId, classLevel, csv, rows: suppliedRows }) {
  const rows = Array.isArray(suppliedRows)
    ? suppliedRows
    : parseCsv(csv).filter((row) => row.name);
  if (rows.length === 0) {
    return { created: 0, skipped: 0, failed: 0, total: 0 };
  }

  const existing = await loadStudents({ schoolId, classLevel, includeArchived: true });
  const seenAdmission = new Set(existing.map((student) => student.admission_no).filter(Boolean));
  const seenName = new Set(existing.map((student) => student.name.toLowerCase()));

  const pending = [];
  let skipped = 0;
  for (const row of rows) {
    const admissionKey = row.admission_no;
    const nameKey = row.name.toLowerCase();
    if ((admissionKey && seenAdmission.has(admissionKey)) || (!admissionKey && seenName.has(nameKey))) {
      skipped += 1;
      continue;
    }
    if (admissionKey) seenAdmission.add(admissionKey);
    seenName.add(nameKey);
    pending.push(row);
  }

  const result = { created: 0, skipped, failed: 0, total: rows.length };
  const chunkSize = 6;

  for (let i = 0; i < pending.length; i += chunkSize) {
    const chunk = pending.slice(i, i + chunkSize);
    const settled = await Promise.allSettled(
      chunk.map((row) =>
        createStudent({
          schoolId,
          classLevel,
          name: row.name,
          admissionNo: row.admission_no,
          lin: row.lin,
          sex: row.sex,
          dateOfBirth: row.date_of_birth,
          admissionDate: row.admission_date,
          enrollmentStatus: row.enrollment_status,
          guardianName: row.guardian_name,
          guardianPhone: row.guardian_phone,
        })
      )
    );
    settled.forEach((entry) => {
      if (entry.status === 'fulfilled') result.created += 1;
      else result.failed += 1;
    });
  }

  return result;
}

// ---------- Promotion ----------

// Promotes the selected learners to the next class (or graduates them) and
// records an audit row for each learner. Used at the end of an academic year.
export async function promoteStudents({
  schoolId,
  fromClass,
  toClass,
  studentIds,
  academicYear,
  academicYearId,
  promotedBy,
  graduate = false,
}) {
  const ids = studentIds && studentIds.length > 0 ? studentIds : null;
  const students = ids
    ? await Promise.all(ids.map((id) => pb.collection('st_students').getOne(id, { $autoCancel: false })))
    : (await loadStudents({ schoolId, classLevel: fromClass })).filter(
        (student) => !student.enrollment_status || student.enrollment_status === 'active'
      );

  const today = new Date().toISOString().slice(0, 10);
  const result = { promoted: 0, graduated: 0, failed: 0 };

  for (let i = 0; i < students.length; i += 6) {
    const chunk = students.slice(i, i + 6);
    const settled = await Promise.allSettled(
      chunk.map(async (student) => {
        const patch = graduate
          ? {
              enrollment_status: 'graduated',
              exit_date: `${today} 00:00:00.000Z`,
              exit_reason: `Completed ${fromClass}`,
            }
          : {
              class: toClass,
              enrollment_status: 'active',
              exit_date: '',
              exit_reason: '',
            };

        await pb.collection('st_students').update(student.id, patch, { $autoCancel: false });
        await pb.collection('st_promotions').create(
          {
            school_id: schoolId,
            student_id: student.id,
            from_class: fromClass,
            to_class: graduate ? 'Graduated' : toClass,
            academic_year: academicYear || String(new Date().getFullYear()),
            academic_year_id: academicYearId || '',
            promoted_on: `${today} 00:00:00.000Z`,
            promoted_by: promotedBy || '',
            notes: '',
          },
          { $autoCancel: false }
        );
      })
    );

    settled.forEach((entry) => {
      if (entry.status !== 'fulfilled') {
        result.failed += 1;
        return;
      }
      if (graduate) result.graduated += 1;
      else result.promoted += 1;
    });
  }

  return result;
}

// ---------- Assessment results ----------

export async function loadAssessmentResults({ schoolId, assessmentIds } = {}) {
  if (!schoolId) return [];
  const ids = (assessmentIds || []).filter(Boolean);
  const filter = ids.length
    ? `school_id = "${schoolId}" && (${ids.map((id) => `assessment_id = "${id}"`).join(' || ')})`
    : pb.filter('school_id = {:schoolId}', { schoolId });

  return pb.collection('st_assessment_results').getFullList({
    filter,
    $autoCancel: false,
  });
}

export async function loadStudentResults({ schoolId, studentId }) {
  if (!schoolId || !studentId) return [];
  return pb.collection('st_assessment_results').getFullList({
    filter: pb.filter('school_id = {:schoolId} && student_id = {:studentId}', { schoolId, studentId }),
    $autoCancel: false,
  });
}

export async function loadSchoolResults(schoolId) {
  if (!schoolId) return [];
  return pb.collection('st_assessment_results').getFullList({
    filter: pb.filter('school_id = {:schoolId}', { schoolId }),
    $autoCancel: false,
  });
}

// Upserts one score per learner. A blank score removes that learner's row.
export async function saveAssessmentResults({ schoolId, assessmentId, rows }) {
  const existing = await loadAssessmentResults({ schoolId, assessmentIds: [assessmentId] });
  const byStudent = new Map(existing.map((result) => [result.student_id, result]));
  let created = 0;
  let updated = 0;
  let removed = 0;

  for (const row of rows) {
    const raw = row.score === '' || row.score === null || row.score === undefined ? null : Number(row.score);
    const current = byStudent.get(row.student_id);

    if (raw === null || !Number.isFinite(raw)) {
      if (current) {
        await pb.collection('st_assessment_results').delete(current.id, { $autoCancel: false });
        removed += 1;
      }
      continue;
    }

    const payload = { score: raw, remarks: row.remarks || '' };
    if (current) {
      await pb.collection('st_assessment_results').update(current.id, payload, { $autoCancel: false });
      updated += 1;
    } else {
      await pb.collection('st_assessment_results').create(
        { school_id: schoolId, assessment_id: assessmentId, student_id: row.student_id, ...payload },
        { $autoCancel: false }
      );
      created += 1;
    }
  }

  return { created, updated, removed };
}

// ---------- Homework submissions ----------

export async function loadHomeworkSubmissions({ schoolId, homeworkIds } = {}) {
  if (!schoolId) return [];
  const ids = (homeworkIds || []).filter(Boolean);
  const filter = ids.length
    ? `school_id = "${schoolId}" && (${ids.map((id) => `homework_id = "${id}"`).join(' || ')})`
    : pb.filter('school_id = {:schoolId}', { schoolId });

  return pb.collection('st_homework_submissions').getFullList({ filter, $autoCancel: false });
}

export async function loadStudentSubmissions({ schoolId, studentId }) {
  if (!schoolId || !studentId) return [];
  return pb.collection('st_homework_submissions').getFullList({
    filter: pb.filter('school_id = {:schoolId} && student_id = {:studentId}', { schoolId, studentId }),
    $autoCancel: false,
  });
}

export async function loadSchoolSubmissions(schoolId) {
  if (!schoolId) return [];
  return pb.collection('st_homework_submissions').getFullList({
    filter: pb.filter('school_id = {:schoolId}', { schoolId }),
    $autoCancel: false,
  });
}

export async function saveHomeworkSubmissions({ schoolId, homeworkId, rows }) {
  const existing = await loadHomeworkSubmissions({ schoolId, homeworkIds: [homeworkId] });
  const byStudent = new Map(existing.map((submission) => [submission.student_id, submission]));
  const totals = { created: 0, updated: 0, removed: 0 };

  for (const row of rows) {
    const current = byStudent.get(row.student_id);
    const hasData = row.submitted || row.marked || row.score !== '' || row.remarks;

    if (!hasData) {
      if (current) {
        await pb.collection('st_homework_submissions').delete(current.id, { $autoCancel: false });
        totals.removed += 1;
      }
      continue;
    }

    const payload = {
      submitted: Boolean(row.submitted),
      marked: Boolean(row.marked),
      score: row.score === '' || row.score === null ? null : Number(row.score),
      remarks: row.remarks || '',
    };

    if (current) {
      await pb.collection('st_homework_submissions').update(current.id, payload, { $autoCancel: false });
      totals.updated += 1;
    } else {
      await pb.collection('st_homework_submissions').create(
        { school_id: schoolId, homework_id: homeworkId, student_id: row.student_id, ...payload },
        { $autoCancel: false }
      );
      totals.created += 1;
    }
  }

  return totals;
}
