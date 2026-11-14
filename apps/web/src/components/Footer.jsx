import React from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Link } from 'react-router-dom';

const Footer = () => {
  const { currentSchool } = useAuth();
  const year = new Date().getFullYear();

  if (!currentSchool) {
    return (
      <footer className="bg-[#0a0a0a] border-t border-slate-900 px-6 py-8 mt-auto">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-slate-500">
          <span>© {year} SyllaTrack Platform. All rights reserved.</span>
          <div className="flex items-center gap-6">
            <Link to="/" className="hover:text-slate-300 transition-colors">Home</Link>
            <Link to="/privacy" className="hover:text-slate-300 transition-colors">Privacy</Link>
            <Link to="/terms" className="hover:text-slate-300 transition-colors">Terms</Link>
            <Link to="/data-processing" className="hover:text-slate-300 transition-colors">Data Processing</Link>
          </div>
        </div>
      </footer>
    );
  }

  return (
    <footer className="bg-school-secondary/10 border-t border-border px-6 py-8 mt-auto">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex flex-col items-center md:items-start gap-1">
          <span className="font-semibold text-foreground">{currentSchool.name}</span>
          {currentSchool.motto && (
            <span className="text-sm text-muted-foreground italic">"{currentSchool.motto}"</span>
          )}
        </div>
        
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
          <Link to="/privacy" className="hover:text-foreground transition-colors">Privacy Policy</Link>
          <Link to="/terms" className="hover:text-foreground transition-colors">Terms of Service</Link>
          <Link to="/data-processing" className="hover:text-foreground transition-colors">Data Processing</Link>
        </div>
      </div>
      
      <div className="max-w-7xl mx-auto mt-8 pt-4 border-t border-border/50 flex flex-col md:flex-row items-center justify-between text-xs text-muted-foreground">
        <span>© {year} {currentSchool.name}. Powered by SyllaTrack.</span>
        <div className="flex items-center gap-2 mt-4 md:mt-0">
          <div className="w-2 h-2 bg-success rounded-full animate-pulse"></div>
          <span className="font-medium text-success">Systems Operational</span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;