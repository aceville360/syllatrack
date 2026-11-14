import React from 'react';
import { Helmet } from 'react-helmet';
import { Link } from 'react-router-dom';
import { GraduationCap, Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';

const LegalPageShell = ({ title, description, updated, children }) => (
  <>
    <Helmet>
      <title>{title} - SyllaTrack</title>
      <meta name="description" content={description} />
    </Helmet>
    <div className="min-h-screen bg-slate-100 text-slate-800">
      <header className="bg-slate-950 text-white print:bg-white print:text-slate-900">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center print:hidden">
              <GraduationCap className="w-6 h-6 text-white" />
            </div>
            <span className="font-bold text-lg">SyllaTrack</span>
          </Link>
          <div className="flex items-center gap-3 text-sm">
            <Link to="/login" className="text-slate-300 hover:text-white print:hidden">Sign in</Link>
            <Button size="sm" variant="outline" onClick={() => window.print()} className="border-slate-700 bg-transparent text-slate-200 hover:bg-slate-800 print:hidden">
              <Printer className="w-4 h-4 mr-1.5" /> Print
            </Button>
          </div>
        </div>
      </header>
      <main className="max-w-4xl mx-auto px-4 py-8 print:py-0">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 sm:p-10 print:border-0 print:shadow-none">
          <p className="text-xs uppercase tracking-wider text-slate-500">Legal</p>
          <h1 className="text-3xl font-bold text-slate-900 mt-1">{title}</h1>
          <p className="text-sm text-slate-500 mt-2">Last updated: {updated}</p>
          <div className="mt-8 space-y-5 text-sm leading-6 text-slate-700 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-slate-900 [&_h2]:mt-8 [&_h3]:font-semibold [&_h3]:text-slate-900 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1 [&_a]:text-blue-700 [&_a]:underline">
            {children}
          </div>
          <div className="mt-10 pt-6 border-t border-slate-200 text-sm text-slate-500">
            <p>Questions about this document? Contact <a href="mailto:privacy@syllatrack.app">privacy@syllatrack.app</a> or your school administrator.</p>
            <div className="flex flex-wrap gap-4 mt-3">
              <Link to="/privacy" className="text-blue-700 hover:underline">Privacy Policy</Link>
              <Link to="/terms" className="text-blue-700 hover:underline">Terms of Service</Link>
              <Link to="/data-processing" className="text-blue-700 hover:underline">Data Processing</Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  </>
);

export default LegalPageShell;
