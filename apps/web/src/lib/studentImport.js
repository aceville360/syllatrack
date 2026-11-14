// Validation and normalization for the bulk student upload.

export const STUDENT_IMPORT_HEADERS = [
  'Name',
  'Admission No',
  'LIN',
  'Sex',
  'Date of Birth',
  'Admission Date',
  'Guardian',
  'Guardian Email',
  'Phone',
  'Enrollment Status',
];

export const STUDENT_CSV_TEMPLATE = `${STUDENT_IMPORT_HEADERS.join(',')}
Aisha Nakato,P4-021,LIN-0001,Female,2016-05-12,2025-01-15,Mary Nakato,mary@example.com,0700 111 222,active
Brian Okello,P4-022,LIN-0002,Male,2015-11-03,2025-01-15,Peter Okello,peter@example.com,0777 333 444,active`;

const SEX_ALIASES = {
  m: 'male',
  male: 'male',
  boy: 'male',
  f: 'female',
  female: 'female',
  girl: 'female',
};

const STATUS_ALIASES = {
  active: 'active',
  transferred: 'transferred',
  transfer: 'transferred',
  graduated: 'graduated',
  graduate: 'graduated',
  dropped: 'dropped',
  dropout: 'dropped',
  'dropped out': 'dropped',
};

export function normalizeSex(value) {
  if (!value) return '';
  return SEX_ALIASES[String(value).trim().toLowerCase()] || '';
}

export function normalizeEnrollmentStatus(value) {
  if (!value) return 'active';
  return STATUS_ALIASES[String(value).trim().toLowerCase()] || '';
}

// Accepts ISO (YYYY-MM-DD), day-first (DD/MM/YYYY) and month-first
// (MM/DD/YYYY) only when unambiguous; returns YYYY-MM-DD or null.
export function normalizeDate(value) {
  if (!value) return '';
  const text = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return text;
  const match = text.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (!match) return null;
  const first = Number(match[1]);
  const second = Number(match[2]);
  const year = Number(match[3]);
  let day;
  let month;
  if (first > 12 && second <= 12) {
    day = first;
    month = second;
  } else if (second > 12 && first <= 12) {
    month = first;
    day = second;
  } else {
    // Ambiguous: use day-first, which is the common school convention here.
    day = first;
    month = second;
  }
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function validateStudentRows(rows = []) {
  const seenAdmissions = new Set();
  const validated = rows.map((row, index) => {
    const errors = [];
    const name = String(row.name || '').replace(/\s+/g, ' ').trim();
    const admissionNo = String(row.admission_no || '').trim();
    const lin = String(row.lin || '').trim();
    const sex = normalizeSex(row.sex);
    const status = normalizeEnrollmentStatus(row.enrollment_status);
    const dateOfBirth = normalizeDate(row.date_of_birth);
    const admissionDate = normalizeDate(row.admission_date);
    const guardianEmail = String(row.guardian_email || '').trim();

    if (!name) errors.push('Name is required');
    if (row.sex && !sex) errors.push('Sex must be male/female');
    if (!status) errors.push('Enrollment status must be active/transferred/graduated/dropped');
    if (row.date_of_birth && !dateOfBirth) errors.push('Date of birth is invalid');
    if (row.admission_date && !admissionDate) errors.push('Admission date is invalid');
    if (guardianEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(guardianEmail)) {
      errors.push('Guardian email is invalid');
    }

    if (admissionNo) {
      const key = admissionNo.toLowerCase();
      if (seenAdmissions.has(key)) errors.push('Duplicate admission number in this file');
      seenAdmissions.add(key);
    }

    return {
      index,
      valid: errors.length === 0,
      errors,
      row: {
        name,
        admission_no: admissionNo,
        lin,
        sex,
        date_of_birth: dateOfBirth || '',
        admission_date: admissionDate || '',
        enrollment_status: status || 'active',
        guardian_name: String(row.guardian_name || '').trim(),
        guardian_phone: String(row.guardian_phone || '').trim(),
        guardian_email: guardianEmail,
      },
    };
  });

  return {
    rows: validated,
    valid: validated.filter((entry) => entry.valid),
    invalid: validated.filter((entry) => !entry.valid),
  };
}
