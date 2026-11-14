import React from 'react';
import LegalPageShell from '@/components/LegalPageShell';

const DataProcessingPage = () => (
  <LegalPageShell
    title="Data Processing & Retention"
    description="How SyllaTrack processes school and learner data as a processor."
    updated="14 November 2026"
  >
    <p>
      This page summarises the processing relationship between a school and SyllaTrack. It is a plain-language
      summary; the signed data-processing agreement (DPA) between the school and SyllaTrack controls if there
      is a conflict.
    </p>

    <h2>1. Roles</h2>
    <p>
      <strong>School = controller.</strong> The school decides which learners, staff and parents are enrolled,
      what is recorded and who may access it. <strong>SyllaTrack = processor.</strong> We process data only to
      provide the service and on the school&apos;s documented instructions.
    </p>

    <h2>2. Scope of processing</h2>
    <ul>
      <li><strong>Data subjects:</strong> school staff, learners, parents and guardians.</li>
      <li><strong>Data types:</strong> identity and contact details, class/role, attendance, assessment, mastery, report cards, parent links and communications.</li>
      <li><strong>Purpose:</strong> curriculum tracking, attendance, assessment, reporting, parent communication, school analytics and support.</li>
      <li><strong>Duration:</strong> for the term of the school&apos;s use of SyllaTrack, subject to the retention terms below.</li>
    </ul>

    <h2>3. School instructions</h2>
    <p>
      The school instructs SyllaTrack to host, store, process, back up and transmit data as needed to provide
      the features the school enables. The school is responsible for the lawfulness of the data it uploads,
      for parent-link approvals, and for notices/consents to staff and parents.
    </p>

    <h2>4. Subprocessors</h2>
    <p>Depending on the features a school enables, data may be shared with:</p>
    <ul>
      <li><strong>Hosting and database infrastructure</strong> used to run SyllaTrack;</li>
      <li><strong>SMTP email providers</strong> for verification, password reset and report-card emails;</li>
      <li><strong>Twilio</strong> for optional SMS/WhatsApp delivery;</li>
      <li><strong>OpenAI-compatible AI providers</strong> for the optional curriculum assistant.</li>
    </ul>
    <p>
      Schools should confirm that these providers are acceptable under their own policies. We do not sell
      personal data or use it for advertising.
    </p>

    <h2>5. Security measures</h2>
    <ul>
      <li>school tenancy separation and role-based access;</li>
      <li>hashed passwords, email verification and private report-card tokens;</li>
      <li>HTTPS in production and access-controlled infrastructure;</li>
      <li>audit/error logs and rate limiting;</li>
      <li>backups with restricted access.</li>
    </ul>

    <h2>6. Retention and deletion</h2>
    <ul>
      <li>School data is retained while the school account is active and according to the school&apos;s policy.</li>
      <li>When a school leaves, data is exported/returned if requested and then deleted within the period agreed in the DPA.</li>
      <li>Backups are retained for a limited disaster-recovery window and then overwritten.</li>
      <li>Security logs are retained for a short operational period.</li>
      <li>Individual correction/deletion requests should come through the school; SyllaTrack assists the school.</li>
    </ul>

    <h2>7. Breach notification</h2>
    <p>
      If SyllaTrack becomes aware of a personal-data breach affecting a school, we will notify the school
      without undue delay with the known facts, likely impact and remediation steps. The school is responsible
      for notifying regulators or affected individuals where required.
    </p>

    <h2>8. International transfers</h2>
    <p>
      Email, messaging and AI subprocessors may process data outside Uganda. The school and SyllaTrack should
      document appropriate safeguards and assess the risk before enabling those features.
    </p>

    <h2>9. Contact</h2>
    <p>
      Data protection contact: <a href="mailto:privacy@syllatrack.app">privacy@syllatrack.app</a>. Schools
      should also use their normal support channel for operational issues.
    </p>
  </LegalPageShell>
);

export default DataProcessingPage;
