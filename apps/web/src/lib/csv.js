// CSV parsing for the roster importer. Kept dependency-free so it can be
// unit-tested outside the browser.

const HEADER_ALIASES = {
  name: ['name', 'student', 'student name', 'full name', 'learner'],
  admission_no: ['admission', 'admission no', 'admission number', 'adm', 'adm no', 'admission_no'],
  guardian_name: ['guardian', 'guardian name', 'parent', 'parent name'],
  guardian_phone: ['phone', 'guardian phone', 'parent phone', 'contact', 'telephone'],
  guardian_email: ['guardian email', 'parent email', 'email'],
  lin: ['lin', 'learner id', 'learner id (lin)', 'learner number'],
  sex: ['sex', 'gender'],
  date_of_birth: ['date of birth', 'dob', 'birth date'],
  admission_date: ['admission date', 'date admitted', 'admitted'],
  enrollment_status: ['enrollment status', 'enrolment status', 'status'],
};

function detectDelimiter(line) {
  return line.includes('\t') ? '\t' : ',';
}

export function parseCsv(text) {
  const lines = String(text || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.length === 0) return [];

  const delimiter = detectDelimiter(lines[0]);

  const parseLine = (line) => {
    const fields = [];
    let current = '';
    let quoted = false;
    for (let i = 0; i < line.length; i += 1) {
      const char = line[i];
      if (quoted) {
        if (char === '"' && line[i + 1] === '"') {
          current += '"';
          i += 1;
        } else if (char === '"') {
          quoted = false;
        } else {
          current += char;
        }
      } else if (char === '"') {
        quoted = true;
      } else if (char === delimiter) {
        fields.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
    fields.push(current.trim());
    return fields;
  };

  const rows = lines.map(parseLine);
  const header = rows[0].map((cell) => cell.toLowerCase().trim());
  const hasHeader = Object.values(HEADER_ALIASES).some((aliases) =>
    aliases.some((alias) => header.includes(alias))
  );

  const columnIndex = (aliases, fallback) => {
    const index = header.findIndex((cell) => aliases.includes(cell));
    return index >= 0 ? index : fallback;
  };

  const indexes = hasHeader
    ? {
        name: columnIndex(HEADER_ALIASES.name, 0),
        admission_no: columnIndex(HEADER_ALIASES.admission_no, 1),
        guardian_name: columnIndex(HEADER_ALIASES.guardian_name, 2),
        guardian_phone: columnIndex(HEADER_ALIASES.guardian_phone, 3),
        guardian_email: columnIndex(HEADER_ALIASES.guardian_email, -1),
        lin: columnIndex(HEADER_ALIASES.lin, -1),
        sex: columnIndex(HEADER_ALIASES.sex, -1),
        date_of_birth: columnIndex(HEADER_ALIASES.date_of_birth, -1),
        admission_date: columnIndex(HEADER_ALIASES.admission_date, -1),
        enrollment_status: columnIndex(HEADER_ALIASES.enrollment_status, -1),
      }
    : {
        name: 0,
        admission_no: 1,
        guardian_name: 2,
        guardian_phone: 3,
        guardian_email: -1,
        lin: -1,
        sex: -1,
        date_of_birth: -1,
        admission_date: -1,
        enrollment_status: -1,
      };

  return rows
    .slice(hasHeader ? 1 : 0)
    .map((row) => ({
      name: (row[indexes.name] || '').replace(/\s+/g, ' ').trim(),
      admission_no: (row[indexes.admission_no] || '').trim(),
      guardian_name: (row[indexes.guardian_name] || '').trim(),
      guardian_phone: (row[indexes.guardian_phone] || '').trim(),
      guardian_email: indexes.guardian_email >= 0 ? (row[indexes.guardian_email] || '').trim() : '',
      lin: indexes.lin >= 0 ? (row[indexes.lin] || '').trim() : '',
      sex: indexes.sex >= 0 ? (row[indexes.sex] || '').trim() : '',
      date_of_birth: indexes.date_of_birth >= 0 ? (row[indexes.date_of_birth] || '').trim() : '',
      admission_date: indexes.admission_date >= 0 ? (row[indexes.admission_date] || '').trim() : '',
      enrollment_status:
        indexes.enrollment_status >= 0 ? (row[indexes.enrollment_status] || '').trim() : '',
    }));
}
