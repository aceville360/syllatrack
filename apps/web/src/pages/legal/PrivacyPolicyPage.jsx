import React from 'react';
import LegalPageShell from '@/components/LegalPageShell';

const PrivacyPolicyPage = () => (
  <LegalPageShell
    title="Privacy Policy"
    description="How SyllaTrack handles school, staff, learner and parent data."
    updated="14 November 2026"
  >
    <p>
      SyllaTrack is a curriculum, assessment and reporting platform used by schools. This policy explains
      what we collect, why we collect it, who can see it and how long we keep it. It applies to school
      staff, parents and guardians who use SyllaTrack.
    </p>

    <h2>1. Who is responsible for the data</h2>
    <p>
      Your school is the <strong>data controller</strong>. It decides which learners, staff and parents are
      enrolled and what information is recorded. SyllaTrack is the <strong>data processor</strong>: we host
      and operate the platform on the school&apos;s instructions. This policy is a summary; the school&apos;s
      own privacy notice and data-processing agreement also apply.
    </p>

    <h2>2. Information we collect</h2>
    <ul>
      <li><strong>School and staff accounts:</strong> name, email address, role, subject/class assignment, login and security events.</li>
      <li><strong>Learner records:</strong> name, admission number/LIN, class, sex, date of birth, guardian contact details, enrollment status and form teacher.</li>
      <li><strong>Learning records:</strong> lesson logs, syllabus coverage, attendance, homework, assessments, scores, mastery and report cards.</li>
      <li><strong>Parent portal:</strong> parent name, email, phone, linked learner, notification preferences and messages.</li>
      <li><strong>AI assistant:</strong> prompts, uploaded images and generated responses. Do not enter unnecessary personal data into the assistant.</li>
      <li><strong>Technical data:</strong> IP address, browser/device information, timestamps, error logs and security audit events.</li>
    </ul>

    <h2>3. Why we use it</h2>
    <ul>
      <li>to deliver teaching, coverage, attendance, assessment and reporting services;</li>
      <li>to publish report cards and progress information to authorised parents;</li>
      <li>to send school announcements, verification, password-reset and report-card emails;</li>
      <li>to provide support, secure the service and investigate misuse;</li>
      <li>to produce school-level adoption and usage analytics for school leaders.</li>
    </ul>

    <h2>4. Children&apos;s data</h2>
    <p>
      Learner data is provided by the school and is used for educational purposes. Parents and guardians
      access only learners whose link has been approved by the school. Schools are responsible for
      obtaining any consent required by law and for deciding what learner information is appropriate to
      record.
    </p>

    <h2>5. Who can see it</h2>
    <ul>
      <li>authorised staff at the learner&apos;s school, according to their role;</li>
      <li>a parent or guardian linked to the learner and approved by the school;</li>
      <li>SyllaTrack support staff when needed to operate or support the service;</li>
      <li>service providers that host email, SMS/WhatsApp delivery, AI processing or infrastructure.</li>
    </ul>
    <p>
      We do not sell personal data. We do not use learner data for advertising. Providers receive only the
      information needed for their function and are required to protect it.
    </p>

    <h2>6. International transfers</h2>
    <p>
      Some providers (for example email, messaging and AI services) may process data outside Uganda. Where
      that happens, the school and SyllaTrack should use appropriate safeguards and disclose the providers
      in the school&apos;s data-processing agreement.
    </p>

    <h2>7. Retention</h2>
    <p>
      School data is retained while the school uses SyllaTrack and according to the school&apos;s retention
      policy. When a school closes its account, data is deleted or returned within the period agreed in the
      data-processing agreement. Backup copies are kept for a limited period for disaster recovery.
      Security logs are kept for a short operational period.
    </p>

    <h2>8. Security</h2>
    <p>
      We use role-based access, school tenancy separation, password hashing, email verification, private
      report-card links, HTTPS and audit logging. No system is completely secure; report suspected
      unauthorised access to your school and to <a href="mailto:privacy@syllatrack.app">privacy@syllatrack.app</a>.
    </p>

    <h2>9. Your rights</h2>
    <p>
      Under Uganda&apos;s Data Protection and Privacy Act, 2019, individuals may request access, correction,
      deletion or restriction of their personal data. Parents should contact the school first because the
      school controls the learner record. You may also complain to the Personal Data Protection Office.
    </p>

    <h2>10. Cookies and local storage</h2>
    <p>
      SyllaTrack uses browser storage for sign-in sessions, the selected school and interface preferences.
      It does not use advertising cookies. Clearing browser storage signs you out.
    </p>

    <h2>11. Changes</h2>
    <p>
      We may update this policy as the service or the law changes. The updated date at the top shows the
      current version. Material changes will be communicated to schools.
    </p>
  </LegalPageShell>
);

export default PrivacyPolicyPage;
