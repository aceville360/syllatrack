import pb from '@/lib/pocketbaseClient';
import { formatDateKey } from '@/lib/attendanceStats';

const dayStart = (dateKey) => `${dateKey} 00:00:00.000Z`;
const dayEnd = (dateKey) => `${dateKey} 23:59:59.999Z`;

export async function loadAttendanceForDate({ schoolId, classLevel, date }) {
  if (!schoolId || !classLevel || !date) return [];

  return pb.collection('st_attendance').getFullList({
    filter: pb.filter(
      'school_id = {:schoolId} && class = {:classLevel} && date >= {:from} && date <= {:to}',
      { schoolId, classLevel, from: dayStart(date), to: dayEnd(date) }
    ),
    $autoCancel: false,
  });
}

export async function loadAttendanceRange({ schoolId, fromDate, toDate, classLevel } = {}) {
  if (!schoolId || !fromDate) return [];

  const params = {
    schoolId,
    from: dayStart(fromDate),
    to: dayEnd(toDate || formatDateKey(new Date())),
  };
  let filterText =
    'school_id = {:schoolId} && date >= {:from} && date <= {:to}';
  if (classLevel) {
    filterText += ' && class = {:classLevel}';
    params.classLevel = classLevel;
  }

  return pb.collection('st_attendance').getFullList({
    filter: pb.filter(filterText, params),
    sort: 'date,student_id',
    $autoCancel: false,
  });
}

export async function loadStudentAttendance({ schoolId, studentId, limit } = {}) {
  if (!schoolId || !studentId) return [];

  const records = await pb.collection('st_attendance').getFullList({
    filter: pb.filter('school_id = {:schoolId} && student_id = {:studentId}', {
      schoolId,
      studentId,
    }),
    sort: '-date',
    $autoCancel: false,
  });

  return typeof limit === 'number' ? records.slice(0, limit) : records;
}

// Upserts one status per learner for the given class and date.
export async function saveAttendanceRegister({ schoolId, classLevel, date, rows, recordedBy }) {
  const existing = await loadAttendanceForDate({ schoolId, classLevel, date });
  const byStudent = new Map(existing.map((record) => [record.student_id, record]));

  const totals = { created: 0, updated: 0, skipped: 0 };
  const chunkSize = 8;

  for (let i = 0; i < rows.length; i += chunkSize) {
    const chunk = rows.slice(i, i + chunkSize);
    const settled = await Promise.allSettled(
      chunk.map(async (row) => {
        const current = byStudent.get(row.student_id);
        const payload = {
          status: row.status,
          notes: row.notes || '',
          recorded_by: recordedBy || '',
        };

        if (current) {
          if (current.status === payload.status && (current.notes || '') === payload.notes) {
            return 'skipped';
          }
          await pb.collection('st_attendance').update(current.id, payload, { $autoCancel: false });
          return 'updated';
        }

        await pb.collection('st_attendance').create(
          {
            school_id: schoolId,
            class: classLevel,
            date: dayStart(date),
            student_id: row.student_id,
            ...payload,
          },
          { $autoCancel: false }
        );
        return 'created';
      })
    );

    settled.forEach((entry) => {
      if (entry.status === 'fulfilled') totals[entry.value] += 1;
    });
  }

  return totals;
}
