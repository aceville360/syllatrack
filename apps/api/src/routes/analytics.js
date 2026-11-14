import { Router } from 'express';
import pocketbaseClient from '../utils/pocketbaseClient.js';
import { verifySessionToken } from '../utils/pocketbaseSession.js';
import logger from '../utils/logger.js';

const analyticsRouter = Router();

const uniqueCount = (rows, key) =>
  new Set(rows.map((row) => row[key]).filter(Boolean)).size;

const dayKey = (value) => String(value || '').slice(0, 10);

analyticsRouter.get('/', async (req, res) => {
  try {
    const staff = await verifySessionToken(req.headers.authorization);
    if (!['director', 'hod'].includes(staff.role)) {
      return res.status(403).json({ error: 'Only directors and HODs can view analytics.' });
    }
    if (!staff.school_id) {
      return res.status(400).json({ error: 'Select a school workspace first.' });
    }

    const days = [7, 30, 90].includes(Number(req.query.days)) ? Number(req.query.days) : 30;
    const start = new Date(Date.now() - (days - 1) * 86400000).toISOString().slice(0, 10) + ' 00:00:00.000Z';
    const schoolId = staff.school_id;
    const filter = (extra = '') =>
      pocketbaseClient.filter(`school_id = {:schoolId}${extra}`, { schoolId });

    const [
      staffRows,
      lessonRows,
      assessmentRows,
      homeworkRows,
      attendanceRows,
      reportCardRows,
      links,
      notificationRows,
      announcementCount,
      studentRows,
      classRows,
    ] = await Promise.all([
      pocketbaseClient.collection('st_users').getFullList({
        filter: filter(),
        fields: 'id,name,role,class,subject,active',
      }),
      pocketbaseClient.collection('st_lesson_logs').getFullList({
        filter: pocketbaseClient.filter('school_id = {:schoolId} && created >= {:start}', { schoolId, start }),
        fields: 'teacher_id,class,subject,date,created',
      }),
      pocketbaseClient.collection('st_assessments').getFullList({
        filter: pocketbaseClient.filter('school_id = {:schoolId} && created >= {:start}', { schoolId, start }),
        fields: 'teacher_id,class,subject,date,created,category',
      }),
      pocketbaseClient.collection('st_homework').getFullList({
        filter: pocketbaseClient.filter('school_id = {:schoolId} && created >= {:start}', { schoolId, start }),
        fields: 'teacher_id,class,subject,given_date,created',
      }),
      pocketbaseClient.collection('st_attendance').getFullList({
        filter: pocketbaseClient.filter('school_id = {:schoolId} && created >= {:start}', { schoolId, start }),
        fields: 'recorded_by,class,date,status,created',
      }),
      pocketbaseClient.collection('st_report_cards').getFullList({
        filter: pocketbaseClient.filter('school_id = {:schoolId} && published = true && published_at >= {:start}', { schoolId, start }),
        fields: 'class,published_at,portal_view_count',
      }),
      pocketbaseClient.collection('st_parent_links').getFullList({
        filter: pocketbaseClient.filter('school_id = {:schoolId} && status = "approved"', { schoolId }),
        fields: 'parent_id,student_id,created',
      }),
      pocketbaseClient.collection('st_parent_notifications').getFullList({
        filter: pocketbaseClient.filter('school_id = {:schoolId} && created >= {:start}', { schoolId, start }),
        fields: 'type,email_status,sms_status,whatsapp_status,read_at,created',
      }),
      pocketbaseClient.collection('st_announcements').getList(1, 1, {
        filter: pocketbaseClient.filter('school_id = {:schoolId} && status = "published" && published_at >= {:start}', { schoolId, start }),
      }),
      pocketbaseClient.collection('st_students').getFullList({
        filter: pocketbaseClient.filter('school_id = {:schoolId} && enrollment_status = "active"', { schoolId }),
        fields: 'id,class',
      }),
      pocketbaseClient.collection('st_classes').getFullList({
        filter: filter(),
        fields: 'name',
      }),
    ]);

    const school = await pocketbaseClient.collection('st_schools').getOne(schoolId);

    const teachers = staffRows.filter(
      (row) => ['teacher', 'hod'].includes(row.role) && row.active !== false
    );
    const teacherIds = new Set();
    for (const row of lessonRows) if (row.teacher_id) teacherIds.add(row.teacher_id);
    for (const row of assessmentRows) if (row.teacher_id) teacherIds.add(row.teacher_id);
    for (const row of homeworkRows) if (row.teacher_id) teacherIds.add(row.teacher_id);
    for (const row of attendanceRows) if (row.recorded_by) teacherIds.add(row.recorded_by);

    const activeTeachers = [...teacherIds].filter((id) => teachers.some((teacher) => teacher.id === id));
    const teacherAdoption = teachers.length
      ? Math.round((activeTeachers.length / teachers.length) * 100)
      : null;

    const classNames = [...new Set([
      ...classRows.map((row) => row.name).filter(Boolean),
      ...lessonRows.map((row) => row.class).filter(Boolean),
      ...assessmentRows.map((row) => row.class).filter(Boolean),
      ...homeworkRows.map((row) => row.class).filter(Boolean),
      ...attendanceRows.map((row) => row.class).filter(Boolean),
    ])].sort();

    const classRowsOut = classNames.map((className) => {
      const lessons = lessonRows.filter((row) => row.class === className);
      const assessments = assessmentRows.filter((row) => row.class === className);
      const homework = homeworkRows.filter((row) => row.class === className);
      const attendance = attendanceRows.filter((row) => row.class === className);
      return {
        class: className,
        lessons: lessons.length,
        assessments: assessments.length,
        homework: homework.length,
        attendanceRecords: attendance.length,
        activeTeachers: uniqueCount(
          [
            ...lessons,
            ...assessments,
            ...homework,
            ...attendance.map((row) => ({ teacher_id: row.recorded_by })),
          ],
          'teacher_id'
        ),
      };
    });

    const trendMap = new Map();
    for (let index = days - 1; index >= 0; index -= 1) {
      const key = new Date(Date.now() - index * 86400000).toISOString().slice(0, 10);
      trendMap.set(key, { date: key, lessons: 0, assessments: 0, homework: 0, attendance: 0, teachers: new Set() });
    }
    const bump = (rows, field, activity) => {
      for (const row of rows) {
        const key = dayKey(row[field]);
        const entry = trendMap.get(key);
        if (!entry) continue;
        entry[activity] += 1;
        if (row.teacher_id) entry.teachers.add(row.teacher_id);
        if (row.recorded_by) entry.teachers.add(row.recorded_by);
      }
    };
    bump(lessonRows, 'created', 'lessons');
    bump(assessmentRows, 'created', 'assessments');
    bump(homeworkRows, 'created', 'homework');
    bump(attendanceRows, 'created', 'attendance');

    const teacherActivity = new Map();
    const addTeacher = (id, field) => {
      if (!id) return;
      const entry = teacherActivity.get(id) || { lessons: 0, assessments: 0, homework: 0, attendance: 0 };
      entry[field] += 1;
      teacherActivity.set(id, entry);
    };
    for (const row of lessonRows) addTeacher(row.teacher_id, 'lessons');
    for (const row of assessmentRows) addTeacher(row.teacher_id, 'assessments');
    for (const row of homeworkRows) addTeacher(row.teacher_id, 'homework');
    for (const row of attendanceRows) addTeacher(row.recorded_by, 'attendance');

    const leaderboard = teachers
      .map((teacher) => {
        const activity = teacherActivity.get(teacher.id) || { lessons: 0, assessments: 0, homework: 0, attendance: 0 };
        return {
          id: teacher.id,
          name: teacher.name,
          role: teacher.role,
          class: teacher.class || '',
          subject: teacher.subject || '',
          ...activity,
          total: activity.lessons + activity.assessments + activity.homework + activity.attendance,
        };
      })
      .sort((a, b) => b.total - a.total)
      .slice(0, 8);

    const countStatus = (field, value) =>
      notificationRows.filter((row) => row[field] === value).length;

    return res.json({
      period: { days, start, end: new Date().toISOString() },
      school: { id: schoolId, name: school.name || '' },
      totals: {
        learners: studentRows.length,
        classes: classNames.length,
        teachers: teachers.length,
      },
      adoption: {
        activeTeachers: activeTeachers.length,
        totalTeachers: teachers.length,
        teacherAdoption,
        lessonCoverage: classNames.length
          ? Math.round((new Set(lessonRows.map((row) => row.class).filter(Boolean)).size / classNames.length) * 100)
          : null,
      },
      activity: {
        lessons: lessonRows.length,
        assessments: assessmentRows.length,
        homework: homeworkRows.length,
        attendanceRecords: attendanceRows.length,
        reportCards: reportCardRows.length,
        announcements: announcementCount.totalItems,
      },
      parents: {
        linkedParents: uniqueCount(links, 'parent_id'),
        linkedLearners: uniqueCount(links, 'student_id'),
        portalLearnerCoverage: studentRows.length
          ? Math.round((uniqueCount(links, 'student_id') / studentRows.length) * 100)
          : null,
        portalViews: reportCardRows.reduce((sum, row) => sum + Number(row.portal_view_count || 0), 0),
        notifications: notificationRows.length,
        unread: notificationRows.filter((row) => !row.read_at).length,
        channels: {
          emailSent: countStatus('email_status', 'sent'),
          emailSkipped: countStatus('email_status', 'skipped'),
          emailFailed: countStatus('email_status', 'failed'),
          smsSent: countStatus('sms_status', 'sent'),
          smsSkipped: countStatus('sms_status', 'skipped'),
          smsFailed: countStatus('sms_status', 'failed'),
          whatsappSent: countStatus('whatsapp_status', 'sent'),
          whatsappSkipped: countStatus('whatsapp_status', 'skipped'),
          whatsappFailed: countStatus('whatsapp_status', 'failed'),
        },
      },
      trend: [...trendMap.values()].map((row) => ({
        date: row.date,
        lessons: row.lessons,
        assessments: row.assessments,
        homework: row.homework,
        attendance: row.attendance,
        teachers: row.teachers.size,
      })),
      classes: classRowsOut,
      leaderboard,
    });
  } catch (error) {
    logger.error('Failed to load analytics:', error);
    return res.status(500).json({ error: 'Could not load analytics.' });
  }
});

export default analyticsRouter;
