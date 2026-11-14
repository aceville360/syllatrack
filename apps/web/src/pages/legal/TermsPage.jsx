import React from 'react';
import LegalPageShell from '@/components/LegalPageShell';

const TermsPage = () => (
  <LegalPageShell
    title="Terms of Service"
    description="Terms for schools, staff and parents using SyllaTrack."
    updated="14 November 2026"
  >
    <p>
      These terms govern use of SyllaTrack. By creating a school account, signing in as staff or using the
      parent portal, you agree to them. If you use SyllaTrack for a school, you confirm that you are
      authorised to accept these terms for that school.
    </p>

    <h2>1. The service</h2>
    <p>
      SyllaTrack helps schools record curriculum coverage, attendance, assessments, learner progress and
      report cards, and communicate with parents. Features may change as the service develops. The current
      service does not charge schools a subscription.
    </p>

    <h2>2. School responsibilities</h2>
    <ul>
      <li>provide accurate school, staff and learner information;</li>
      <li>obtain any consent or authority required to record learner and parent data;</li>
      <li>approve parent links only for the correct learner;</li>
      <li>keep staff accounts and passwords secure and deactivate staff who leave;</li>
      <li>use report cards, assessments and AI output with professional judgement.</li>
    </ul>

    <h2>3. Accounts and security</h2>
    <p>
      You must not share your password, bypass access controls, scrape other schools&apos; data or attempt
      to disrupt the service. Notify your school administrator immediately if you suspect unauthorised
      access.
    </p>

    <h2>4. Parent portal</h2>
    <p>
      A parent or guardian may request a link to a learner. The school decides whether to approve it.
      Access may be revoked if the link is no longer appropriate. Report cards and learner information are
      private to the learner&apos;s family and must not be forwarded publicly.
    </p>

    <h2>5. AI assistant</h2>
    <p>
      AI output is a drafting aid, not professional advice. It may be incomplete or wrong. Teachers must
      review generated homework, questions, answers and feedback before using them. Do not enter
      unnecessary personal or sensitive information into prompts or images.
    </p>

    <h2>6. Intellectual property</h2>
    <p>
      Schools retain ownership of their school data. SyllaTrack retains ownership of the platform,
      software and documentation. Curriculum content supplied by a school or a third party remains subject
      to that party&apos;s rights.
    </p>

    <h2>7. Availability and support</h2>
    <p>
      We aim to keep the service available, but maintenance, connectivity and third-party providers may
      cause interruptions. Report problems to your school administrator or
      <a href="mailto:support@syllatrack.app"> support@syllatrack.app</a>.
    </p>

    <h2>8. Suspension and termination</h2>
    <p>
      A school may stop using the service at any time. We may suspend an account that is used unlawfully,
      poses a security risk or breaches these terms. Data return and deletion are handled under the
      data-processing terms.
    </p>

    <h2>9. Disclaimers and liability</h2>
    <p>
      The service is provided on an &quot;as available&quot; basis. To the extent permitted by law,
      SyllaTrack is not liable for indirect loss, loss of profit or decisions made solely from AI output.
      Nothing in these terms limits rights that cannot be limited under Ugandan law.
    </p>

    <h2>10. Governing law</h2>
    <p>
      These terms are governed by the laws of Uganda. Disputes should first be raised with the school and
      SyllaTrack support.
    </p>
  </LegalPageShell>
);

export default TermsPage;
