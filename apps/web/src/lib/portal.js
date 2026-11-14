export function generatePortalToken() {
  if (typeof window !== 'undefined' && window.crypto?.randomUUID) {
    return window.crypto.randomUUID().replace(/-/g, '');
  }
  const bytes = new Uint8Array(24);
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(bytes)
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

export function portalExpiryDate(days) {
  if (!days || days === 'never') return '';
  const date = new Date();
  date.setDate(date.getDate() + Number(days));
  return date.toISOString();
}

// The public snapshot deliberately carries only display data: no guardian
// contact details or internal school fields.
export function sanitizePortalCard(card) {
  if (!card) return null;
  const school = card.school || {};
  const student = card.student || {};
  return {
    yearName: card.yearName || '',
    termName: card.termName || '',
    subjectRows: card.subjectRows || [],
    overall: card.overall ?? null,
    overallGrade: card.overallGrade || '—',
    subjectOverall: card.subjectOverall ?? null,
    weighted: card.weighted || null,
    attendanceSummary: card.attendanceSummary || {},
    homeworkRate: card.homeworkRate ?? null,
    masteryPercent: card.masteryPercent ?? null,
    topicRows: card.topicRows || [],
    remarks: card.remarks || {},
    formTeacher: card.formTeacher || '',
    nextTermStart: card.nextTermStart || null,
    school: {
      name: school.name || '',
      address: school.address || '',
      district: school.district || '',
      phone: school.phone || '',
      emis_number: school.emis_number || '',
      uneb_centre_number: school.uneb_centre_number || '',
      motto: school.motto || '',
    },
    student: {
      id: student.id || '',
      name: student.name || '',
      class: student.class || '',
      admission_no: student.admission_no || '',
      lin: student.lin || '',
      sex: student.sex || '',
      date_of_birth: student.date_of_birth || '',
    },
  };
}
