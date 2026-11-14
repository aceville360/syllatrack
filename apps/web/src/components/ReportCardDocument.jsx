import React from 'react';
import { gradeForPercent } from '@/lib/reportCards';

const GRADE_TONE = {
  A: 'bg-emerald-100 text-emerald-800',
  B: 'bg-blue-100 text-blue-800',
  C: 'bg-amber-100 text-amber-800',
  D: 'bg-orange-100 text-orange-800',
  E: 'bg-red-100 text-red-800',
};

const ReportCardDocument = ({ card }) => {
  const {
    school,
    student,
    yearName,
    termName,
    subjectRows,
    overall,
    overallGrade,
    subjectOverall,
    progressTotal,
    weighted,
    attendanceSummary,
    homeworkRate,
    masteryPercent,
    topicRows,
    remarks,
    formTeacher,
    nextTermStart,
  } = card;

  return (
                <article className="report-card bg-white text-slate-900 rounded-xl shadow-xl border border-slate-200 overflow-hidden">
                  <header className="px-8 py-6 border-b-2 border-slate-900 flex items-start justify-between gap-6">
                    <div>
                      <h2 className="text-2xl font-black tracking-tight uppercase">
                        {school?.name || 'School'}
                      </h2>
                      <p className="text-sm text-slate-600">
                        {school?.address || school?.district || ''}
                        {school?.phone ? ` · ${school.phone}` : ''}
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        {school?.emis_number ? `EMIS: ${school.emis_number}` : ''}
                        {school?.uneb_centre_number
                          ? `${school?.emis_number ? ' · ' : ''}UNEB Centre: ${school.uneb_centre_number}`
                          : ''}
                        {school?.motto ? ` · ${school.motto}` : ''}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Termly</p>
                      <p className="text-xl font-bold">REPORT CARD</p>
                      <p className="text-sm text-slate-600">{yearName || ''} · {termName}</p>
                    </div>
                  </header>

                  <section className="px-8 py-4 bg-slate-50 border-b border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-slate-500">Learner</p>
                      <p className="font-semibold">{student.name}</p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-slate-500">Class</p>
                      <p className="font-semibold">{student.class}</p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-slate-500">LIN / Admission</p>
                      <p className="font-semibold">{student.lin || student.admission_no || '—'}</p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-slate-500">Sex / DOB</p>
                      <p className="font-semibold capitalize">
                        {student.sex || '—'}
                        {student.date_of_birth
                          ? ` · ${new Date(student.date_of_birth).toLocaleDateString()}`
                          : ''}
                      </p>
                    </div>
                  </section>

                  <section className="px-8 py-5 grid grid-cols-2 sm:grid-cols-4 gap-4">
                    {[
                      { label: 'Final term average', value: overall !== null ? `${overall}%` : '—' },
                      {
                        label: 'Attendance',
                        value: attendanceSummary.rate !== null ? `${attendanceSummary.rate}%` : '—',
                      },
                      {
                        label: 'Homework',
                        value: homeworkRate !== null ? `${homeworkRate}%` : '—',
                      },
                      {
                        label: 'Topic mastery',
                        value: masteryPercent !== null ? `${masteryPercent}%` : '—',
                      },
                    ].map((item) => (
                      <div key={item.label} className="rounded-lg border border-slate-200 px-3 py-2">
                        <p className="text-[10px] uppercase tracking-wider text-slate-500">{item.label}</p>
                        <p className="text-xl font-bold tabular-nums">{item.value}</p>
                      </div>
                    ))}
                  </section>

                  <section className="px-8 pb-5">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700 mb-2">
                      Subject performance
                    </h3>
                    <table className="w-full text-sm border-collapse">
                      <thead>
                        <tr className="border-b border-slate-300 text-left text-[10px] uppercase tracking-wider text-slate-500">
                          <th className="py-1.5">Subject</th>
                          <th className="py-1.5 text-center">Exams</th>
                          <th className="py-1.5 text-right">Average</th>
                          <th className="py-1.5 text-center">Grade</th>
                          <th className="py-1.5 pl-3">Teacher</th>
                        </tr>
                      </thead>
                      <tbody>
                        {subjectRows.map((row) => (
                          <tr key={row.subject} className="border-b border-slate-100">
                            <td className="py-1.5 font-medium">{row.subject}</td>
                            <td className="py-1.5 text-center tabular-nums">{row.assessments || '—'}</td>
                            <td className="py-1.5 text-right tabular-nums">
                              {row.percent !== null ? `${row.percent}%` : '—'}
                            </td>
                            <td className="py-1.5 text-center">
                              <span className={`inline-flex min-w-6 justify-center rounded px-1.5 py-0.5 text-[11px] font-bold ${GRADE_TONE[row.grade] || 'bg-slate-100 text-slate-600'}`}>
                                {row.grade}
                              </span>
                            </td>
                            <td className="py-1.5 pl-3 text-slate-600">{row.teacher || '—'}</td>
                          </tr>
                        ))}
                        <tr className="border-t-2 border-slate-900 font-semibold">
                          <td className="py-2">Overall</td>
                          <td className="py-2 text-center">—</td>
                          <td className="py-2 text-right tabular-nums">
                            {subjectOverall !== null ? `${subjectOverall}%` : '—'}
                          </td>
                          <td className="py-2 text-center">{gradeForPercent(subjectOverall)}</td>
                          <td className="py-2" />
                        </tr>
                      </tbody>
                    </table>
                  </section>

                  {weighted && (
                    <section className="px-8 pb-5">
                      <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700 mb-1">
                        Final term assessment
                      </h3>
                      <p className="text-[11px] text-slate-500 mb-2">
                        The final report grade uses only the beginning-of-term, mid-term and
                        end-of-term exams. Homework and class assignments are shown separately as
                        progress indicators.
                      </p>
                      <table className="w-full text-sm border-collapse">
                        <thead>
                          <tr className="border-b border-slate-300 text-left text-[10px] uppercase tracking-wider text-slate-500">
                            <th className="py-1.5">Exam period</th>
                            <th className="py-1.5 text-right">Score</th>
                            <th className="py-1.5 text-center">Weight</th>
                            <th className="py-1.5 text-right">Contribution</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(weighted.final?.categories || [])
                            .filter((category) => category.weight > 0 || category.percent !== null)
                            .map((category) => (
                              <tr key={category.key} className="border-b border-slate-100">
                                <td className="py-1.5">
                                  {category.label}
                                  <span className="ml-1 text-[11px] text-slate-400">
                                    {category.detail}
                                  </span>
                                </td>
                                <td className="py-1.5 text-right tabular-nums">
                                  {category.percent !== null ? `${category.percent}%` : '—'}
                                </td>
                                <td className="py-1.5 text-center tabular-nums">
                                  {category.normalizedWeight !== null
                                    ? `${category.normalizedWeight}%`
                                    : '—'}
                                </td>
                                <td className="py-1.5 text-right tabular-nums">
                                  {category.weightedPoints !== null
                                    ? category.weightedPoints.toFixed(2)
                                    : '—'}
                                </td>
                              </tr>
                            ))}
                          <tr className="border-t-2 border-slate-900 font-semibold">
                            <td className="py-2">Final report grade</td>
                            <td className="py-2 text-right tabular-nums">
                              {weighted.final?.total !== null && weighted.final?.total !== undefined
                                ? `${weighted.final.total}%`
                                : '—'}
                            </td>
                            <td className="py-2 text-center text-slate-500">100%</td>
                            <td className="py-2 text-right text-[11px] text-slate-500">
                              exams only
                            </td>
                          </tr>
                        </tbody>
                      </table>

                      <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700 mb-1 mt-4">
                        Progress indicators
                      </h3>
                      <p className="text-[11px] text-slate-500 mb-2">
                        Weekly homework and class assignments inform teachers and parents about
                        progress and where to improve; they do not change the final report grade.
                      </p>
                      <table className="w-full text-sm border-collapse">
                        <thead>
                          <tr className="border-b border-slate-300 text-left text-[10px] uppercase tracking-wider text-slate-500">
                            <th className="py-1.5">Component</th>
                            <th className="py-1.5 text-right">Score</th>
                            <th className="py-1.5 text-center">Settings weight</th>
                            <th className="py-1.5 text-right">Detail</th>
                          </tr>
                        </thead>
                        <tbody>
                          {weighted.categories
                            .filter((category) =>
                              ['homework', 'class_assignment', 'other'].includes(category.key)
                            )
                            .map((category) => (
                              <tr key={category.key} className="border-b border-slate-100">
                                <td className="py-1.5">{category.label}</td>
                                <td className="py-1.5 text-right tabular-nums">
                                  {category.percent !== null ? `${category.percent}%` : '—'}
                                </td>
                                <td className="py-1.5 text-center tabular-nums">
                                  {category.weight}%
                                </td>
                                <td className="py-1.5 text-right text-[11px] text-slate-500">
                                  {category.detail}
                                </td>
                              </tr>
                            ))}
                          <tr className="border-t border-slate-300">
                            <td className="py-2 text-slate-600">Overall progress (all work)</td>
                            <td className="py-2 text-right tabular-nums font-semibold">
                              {progressTotal !== null && progressTotal !== undefined
                                ? `${progressTotal}%`
                                : '—'}
                            </td>
                            <td className="py-2" />
                            <td className="py-2" />
                          </tr>
                        </tbody>
                      </table>
                    </section>
                  )}

                  {topicRows.length > 0 && (
                    <section className="px-8 pb-5">
                      <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700 mb-2">
                        Topic mastery
                      </h3>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-1.5 text-sm">
                        {topicRows.map((topic) => (
                          <div key={topic.name} className="flex items-center justify-between gap-2 border-b border-slate-100 py-1">
                            <span className="truncate">{topic.name}</span>
                            <span className="tabular-nums text-slate-600">
                              {topic.percent !== null ? `${topic.percent}%` : '—'} ({topic.grade})
                            </span>
                          </div>
                        ))}
                      </div>
                    </section>
                  )}

                  <section className="px-8 pb-5 grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div>
                      <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700 mb-2">
                        Attendance
                      </h3>
                      <table className="w-full text-sm">
                        <tbody>
                          {[
                            ['Present', attendanceSummary.present],
                            ['Late', attendanceSummary.late],
                            ['Absent', attendanceSummary.absent],
                            ['Excused', attendanceSummary.excused],
                            ['Recorded days', attendanceSummary.total],
                            ['Attendance rate', attendanceSummary.rate !== null ? `${attendanceSummary.rate}%` : '—'],
                          ].map(([label, value]) => (
                            <tr key={label} className="border-b border-slate-100">
                              <td className="py-1 text-slate-600">{label}</td>
                              <td className="py-1 text-right font-medium tabular-nums">{value}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div>
                      <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700 mb-2">
                        Conduct
                      </h3>
                      <p className="text-sm font-medium">{remarks.conduct || '—'}</p>
                      <p className="text-xs text-slate-500 mt-3">
                        Next term begins:{' '}
                        {nextTermStart
                          ? new Date(nextTermStart).toLocaleDateString()
                          : 'To be announced'}
                      </p>
                    </div>
                  </section>

                  <section className="px-8 pb-6 space-y-4">
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-slate-500">Class teacher's comment</p>
                      <p className="text-sm min-h-6 border-b border-dotted border-slate-300 pb-1">
                        {remarks.teacher_comment || '—'}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-slate-500">Head teacher's comment</p>
                      <p className="text-sm min-h-6 border-b border-dotted border-slate-300 pb-1">
                        {remarks.head_comment || '—'}
                      </p>
                    </div>
                  </section>

                  <footer className="px-8 py-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
                    <span>Class teacher: {formTeacher || '—'}</span>
                    <span>Generated {new Date().toLocaleDateString()} · SyllaTrack</span>
                  </footer>
                </article>
  );
};

export default ReportCardDocument;
