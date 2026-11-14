// Pure curriculum-pacing helpers. Kept free of PocketBase and app imports so the
// math can be unit-tested (and reused) without a browser or a database.

export const DEFAULT_TOTAL_WEEKS = 13;

export function parseSubtopics(value) {
  if (Array.isArray(value)) return value;
  if (!value) return [];
  const text = String(value).trim();
  if (text.startsWith('[')) {
    try {
      const parsed = JSON.parse(text);
      if (Array.isArray(parsed)) return parsed.map(String).filter(Boolean);
    } catch {
      // Fall through to the legacy comma-separated format.
    }
  }
  return text.split(',').map((entry) => entry.trim()).filter(Boolean);
}

export function serializeSubtopics(subtopics) {
  return JSON.stringify(subtopics || []);
}

export function countSubtopics(topics) {
  return topics.reduce((sum, topic) => sum + (topic.subtopics?.length || 0), 0);
}

export function coverageForTopics(topics, logs) {
  const total = countSubtopics(topics);
  if (total === 0) return 0;
  const covered = new Set(logs.map((log) => log.subtopic).filter(Boolean)).size;
  return Math.round((covered / total) * 100);
}

// A topic row may be the bundled topic (id = syllabus id) or the school's
// imported copy (id = PocketBase id, curriculum_key = syllabus id). Logs written
// before an import still reference the syllabus id, so match on both.
export function topicKeyAliases(topic) {
  return [topic?.id, topic?.curriculum_key].filter(Boolean);
}

export function recordBelongsToTopic(record, topic) {
  const aliases = topicKeyAliases(topic);
  return aliases.includes(record?.topic_id);
}

export function toDate(value) {
  if (!value) return null;
  const normalized = typeof value === 'string' ? value.replace(' ', 'T') : value;
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function termWeekCount(startDate, endDate, fallback = DEFAULT_TOTAL_WEEKS) {
  if (!startDate || !endDate) return fallback;
  const start = toDate(startDate);
  const end = toDate(endDate);
  if (!start || !end || end <= start) return fallback;
  return Math.min(Math.max(Math.ceil((end - start) / (7 * 24 * 60 * 60 * 1000)), 1), 20);
}

export function weekOfTerm(startDate, endDate, now = new Date()) {
  const start = toDate(startDate);
  const end = toDate(endDate);
  if (!start || !end) return null;
  if (now < start || now > end) return null;
  return Math.floor((now - start) / (7 * 24 * 60 * 60 * 1000)) + 1;
}
