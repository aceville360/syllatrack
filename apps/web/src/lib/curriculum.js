import pb from '@/lib/pocketbaseClient';
import { curriculumData, getTopics as getBundledTopics } from '@/lib/curriculumData';
import {
  DEFAULT_TOTAL_WEEKS,
  countSubtopics,
  coverageForTopics,
  parseSubtopics,
  recordBelongsToTopic,
  serializeSubtopics,
  termWeekCount,
  toDate,
  topicKeyAliases,
  weekOfTerm,
} from '@/lib/pacing';

export {
  DEFAULT_TOTAL_WEEKS,
  countSubtopics,
  coverageForTopics,
  parseSubtopics,
  recordBelongsToTopic,
  serializeSubtopics,
  termWeekCount,
  toDate,
  topicKeyAliases,
  weekOfTerm,
};

// The bundled Uganda NCDC P4-P7 syllabus ships with the app so a brand-new
// school can use the product before it has imported anything into its own
// database. st_topics is the canonical store once a school imports (or edits)
// the curriculum.
export const BUNDLED_SOURCE = 'uganda_ncdc_p4_p7';

export const CLASS_LEVELS = Object.keys(curriculumData);
export const SUBJECTS = Object.keys(curriculumData[CLASS_LEVELS[0]] || {});
export const TERMS = ['Term 1', 'Term 2', 'Term 3'];

function fromRecord(record) {
  return {
    id: record.id,
    name: record.topic_name,
    topic_name: record.topic_name,
    theme: record.theme || 'General',
    periods: Number(record.periods) || 0,
    subtopics: parseSubtopics(record.subtopics),
    order_index: Number(record.order_index) || 0,
    source: record.source || 'custom',
    curriculum_key: record.curriculum_key || null,
    school_id: record.school_id,
    class: record.class,
    subject: record.subject,
    term: record.term,
  };
}

function fromBundled(topic, orderIndex) {
  return {
    id: topic.id,
    name: topic.name,
    topic_name: topic.name,
    theme: topic.theme || 'General',
    periods: topic.periods || 0,
    subtopics: [...(topic.subtopics || [])],
    order_index: orderIndex,
    source: BUNDLED_SOURCE,
    curriculum_key: topic.id,
    school_id: null,
  };
}

export function bundledTopics(classLevel, subject, term) {
  return getBundledTopics(classLevel, subject, term).map(fromBundled);
}

export async function loadTopics({ schoolId, classLevel, subject, term }) {
  if (schoolId) {
    try {
      const records = await pb.collection('st_topics').getFullList({
        filter: pb.filter(
          'school_id = {:schoolId} && class = {:classLevel} && subject = {:subject} && term = {:term}',
          { schoolId, classLevel, subject, term }
        ),
        sort: 'order_index,created',
        $autoCancel: false,
      });

      if (records.length > 0) {
        return { topics: records.map(fromRecord), source: 'database' };
      }
    } catch (error) {
      console.error('Failed to load topics from PocketBase, using bundled syllabus:', error);
    }
  }

  return { topics: bundledTopics(classLevel, subject, term), source: 'bundled' };
}

// Loads every topic for one school/term in a single query, grouped by
// `class::subject`. Used by the alerting engine, which walks all classes.
export async function loadTopicIndex({ schoolId, term }) {
  const index = new Map();
  let source = 'bundled';

  if (schoolId) {
    try {
      const records = await pb.collection('st_topics').getFullList({
        filter: pb.filter('school_id = {:schoolId} && term = {:term}', { schoolId, term }),
        sort: 'order_index,created',
        $autoCancel: false,
      });

      if (records.length > 0) {
        source = 'database';
        records.map(fromRecord).forEach((topic) => {
          const key = `${topic.class ?? ''}::${topic.subject ?? ''}`;
          const bucket = index.get(key) || [];
          bucket.push(topic);
          index.set(key, bucket);
        });
      }
    } catch (error) {
      console.error('Failed to load topic index, using bundled syllabus:', error);
    }
  }

  if (index.size === 0) {
    CLASS_LEVELS.forEach((classLevel) => {
      SUBJECTS.forEach((subject) => {
        const topics = bundledTopics(classLevel, subject, term);
        if (topics.length > 0) {
          index.set(`${classLevel}::${subject}`, topics);
        }
      });
    });
  }

  return {
    index,
    source,
    get: (classLevel, subject) => index.get(`${classLevel}::${subject}`) || [],
  };
}

// Copies the bundled syllabus into st_topics for one school. Existing topics
// are skipped by (class, subject, term, name), so the import is idempotent and
// safe to re-run after the bundle changes.
export async function importBundledCurriculum({ schoolId, onProgress } = {}) {
  if (!schoolId) throw new Error('A school is required to import the curriculum.');

  const existing = await pb.collection('st_topics').getFullList({
    filter: pb.filter('school_id = {:schoolId}', { schoolId }),
    fields: 'id,class,subject,term,topic_name',
    $autoCancel: false,
  });
  const seen = new Set(existing.map((r) => [r.class, r.subject, r.term, r.topic_name].join('\u0000')));

  const rows = [];
  CLASS_LEVELS.forEach((classLevel) => {
    SUBJECTS.forEach((subject) => {
      TERMS.forEach((term) => {
        getBundledTopics(classLevel, subject, term).forEach((topic, index) => {
          const key = [classLevel, subject, term, topic.name].join('\u0000');
          if (seen.has(key)) return;
          seen.add(key);
          rows.push({
            school_id: schoolId,
            class: classLevel,
            subject,
            term,
            topic_name: topic.name,
            subtopics: serializeSubtopics(topic.subtopics),
            theme: topic.theme || 'General',
            periods: topic.periods || 0,
            order_index: index,
            source: BUNDLED_SOURCE,
            curriculum_key: topic.id,
          });
        });
      });
    });
  });

  const result = { created: 0, skipped: existing.length, failed: 0, total: rows.length };
  const chunkSize = 8;

  for (let i = 0; i < rows.length; i += chunkSize) {
    const chunk = rows.slice(i, i + chunkSize);
    const settled = await Promise.allSettled(
      chunk.map((row) => pb.collection('st_topics').create(row, { $autoCancel: false }))
    );
    settled.forEach((entry) => {
      if (entry.status === 'fulfilled') result.created += 1;
      else result.failed += 1;
    });
    onProgress?.({ done: Math.min(i + chunkSize, rows.length), total: rows.length });
  }

  return result;
}
