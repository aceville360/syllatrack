import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useAuth } from '@/contexts/AuthContext';
import pb from '@/lib/pocketbaseClient';
import {
  DEFAULT_TOTAL_WEEKS,
  TERMS,
  termWeekCount,
  weekOfTerm,
} from '@/lib/curriculum';

const AcademicContext = createContext(null);

const STORAGE_PREFIX = 'syllatrack_academic';
const FALLBACK_TERMS = TERMS.map((name, index) => ({
  name,
  termNumber: index + 1,
  startDate: null,
  endDate: null,
  record: null,
}));

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

export const useAcademic = () => {
  const context = useContext(AcademicContext);
  if (!context) {
    throw new Error('useAcademic must be used within AcademicProvider');
  }
  return context;
};

// Resolves the term/week pair the rest of the app measures progress against.
// Preference order: the user's saved choice, the term that contains today, then
// Term 1 Week 1. Week count comes from the school's academic calendar when it
// has dates, otherwise the default 13-week term.
export const AcademicProvider = ({ children }) => {
  const { schoolId, isAuthenticated } = useAuth();
  const [calendar, setCalendar] = useState([]);
  const [academicYears, setAcademicYears] = useState([]);
  const [calendarLoading, setCalendarLoading] = useState(false);
  const [calendarReady, setCalendarReady] = useState(false);
  const [termName, setTermName] = useState('Term 1');
  const [week, setWeekState] = useState(1);
  const hydratedKey = useRef(null);

  const storageKey = `${STORAGE_PREFIX}:${schoolId || 'anonymous'}`;

  const loadCalendar = useCallback(async () => {
    if (!schoolId) {
      setCalendar([]);
      setCalendarReady(false);
      return;
    }

    setCalendarLoading(true);
    setCalendarReady(false);
    try {
      const [yearRecords, records] = await Promise.all([
        pb.collection('st_academic_years').getFullList({
          filter: pb.filter('school_id = {:schoolId}', { schoolId }),
          sort: '-start_date',
          $autoCancel: false,
        }),
        pb.collection('st_academic_calendar').getFullList({
          filter: pb.filter('school_id = {:schoolId}', { schoolId }),
          sort: 'term_number',
          $autoCancel: false,
        }),
      ]);

      setAcademicYears(yearRecords);
      const current =
        yearRecords.find((year) => year.is_current) ||
        yearRecords[0] ||
        null;

      // Terms created before academic years existed remain visible.
      const scoped = current
        ? records.filter(
            (record) =>
              !record.academic_year_id || record.academic_year_id === current.id
          )
        : records;

      setCalendar(
        scoped.map((record) => ({
          id: record.id,
          name: record.term_name || `Term ${record.term_number}`,
          termNumber: Number(record.term_number) || 0,
          startDate: record.start_date || null,
          endDate: record.end_date || null,
          holidays: Array.isArray(record.holidays) ? record.holidays : [],
          record,
        }))
      );
    } catch (error) {
      console.error('Failed to load academic calendar:', error);
      setCalendar([]);
      setAcademicYears([]);
    } finally {
      setCalendarLoading(false);
      setCalendarReady(true);
    }
  }, [schoolId]);

  useEffect(() => {
    loadCalendar();
  }, [loadCalendar]);

  const academicYear = useMemo(
    () => academicYears.find((year) => year.is_current) || academicYears[0] || null,
    [academicYears]
  );

  const terms = useMemo(() => {
    if (calendar.length === 0) return FALLBACK_TERMS;
    return [...calendar].sort((a, b) => a.termNumber - b.termNumber);
  }, [calendar]);

  const selectedTerm = useMemo(
    () => terms.find((term) => term.name === termName) || terms[0],
    [terms, termName]
  );

  const totalWeeks = useMemo(
    () => termWeekCount(selectedTerm?.startDate, selectedTerm?.endDate, DEFAULT_TOTAL_WEEKS),
    [selectedTerm]
  );

  // Hydrate the selection for a school, once its calendar is known.
  useEffect(() => {
    if (!isAuthenticated || !schoolId || !calendarReady) {
      if (!isAuthenticated) hydratedKey.current = null;
      return;
    }

    const key = `${storageKey}:${calendar.map((term) => term.id).join(',')}`;
    if (hydratedKey.current === key) return;
    hydratedKey.current = key;

    let saved = null;
    try {
      saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
    } catch {
      saved = null;
    }

    const savedTerm = terms.find((term) => term.name === saved?.term);
    const activeTerm = terms.find(
      (term) => weekOfTerm(term.startDate, term.endDate) !== null
    );

    const nextTerm = savedTerm || activeTerm || terms[0];
    const detectedWeek = nextTerm
      ? weekOfTerm(nextTerm.startDate, nextTerm.endDate)
      : null;
    const nextWeeks = termWeekCount(
      nextTerm?.startDate,
      nextTerm?.endDate,
      DEFAULT_TOTAL_WEEKS
    );

    setTermName(nextTerm?.name || 'Term 1');
    setWeekState(
      clamp(Number(saved?.week) || detectedWeek || 1, 1, nextWeeks)
    );
  }, [isAuthenticated, schoolId, calendar, terms, storageKey, calendarReady]);

  // Persist the current selection so a reload keeps the user where they were.
  useEffect(() => {
    if (!isAuthenticated || !schoolId || hydratedKey.current === null) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify({ term: termName, week }));
    } catch {
      // Storage can be unavailable (private mode); the app still works.
    }
  }, [isAuthenticated, schoolId, storageKey, termName, week]);

  const setTerm = useCallback(
    (nextTermName) => {
      const nextTerm = terms.find((term) => term.name === nextTermName);
      const nextWeeks = termWeekCount(
        nextTerm?.startDate,
        nextTerm?.endDate,
        DEFAULT_TOTAL_WEEKS
      );
      const detectedWeek = nextTerm
        ? weekOfTerm(nextTerm.startDate, nextTerm.endDate)
        : null;

      setTermName(nextTermName);
      setWeekState(clamp(detectedWeek || 1, 1, nextWeeks));
    },
    [terms]
  );

  const setWeek = useCallback(
    (nextWeek) => {
      setWeekState(clamp(Number(nextWeek) || 1, 1, totalWeeks));
    },
    [totalWeeks]
  );

  const value = useMemo(
    () => ({
      term: selectedTerm?.name || 'Term 1',
      academicYear,
      academicYears,
      week,
      totalWeeks,
      expectedCoverage: Math.round((week / totalWeeks) * 100),
      terms,
      termRecord: selectedTerm,
      startDate: selectedTerm?.startDate || null,
      endDate: selectedTerm?.endDate || null,
      calendar,
      calendarLoading,
      hasCalendar: calendar.length > 0,
      setTerm,
      setWeek,
      refreshCalendar: loadCalendar,
    }),
    [
      selectedTerm,
      week,
      totalWeeks,
      terms,
      academicYear,
      academicYears,
      calendar,
      calendarLoading,
      setTerm,
      setWeek,
      loadCalendar,
    ]
  );

  return (
    <AcademicContext.Provider value={value}>{children}</AcademicContext.Provider>
  );
};

export default AcademicContext;
