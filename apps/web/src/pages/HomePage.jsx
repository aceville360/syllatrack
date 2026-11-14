import React from 'react';
import { Helmet } from 'react-helmet';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { GraduationCap, ArrowRight, LineChart, Bot, Network, ShieldCheck } from 'lucide-react';
const HomePage = () => {
  return <>
      <Helmet>
        <title>SyllaTrack - Curriculum Management for Every School</title>
        <meta name="description" content="Intelligent syllabus tracking, AI homework generation, and real-time insights for modern educational institutions." />
      </Helmet>

      <div className="min-h-[100dvh] bg-[#0a0a0a] text-slate-50 flex flex-col font-sans">
        {/* Nav */}
        <nav className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-900/20">
              <GraduationCap className="w-6 h-6 text-white" />
            </div>
            <span className="font-bold text-xl tracking-tight text-white">SyllaTrack</span>
          </div>
          <div className="flex items-center gap-6">
            <Link to="/login" className="text-sm font-medium text-slate-400 hover:text-white transition-colors">
              School Login
            </Link>
            <Button asChild className="bg-white hover:bg-slate-200 text-slate-900 rounded-full px-6 font-semibold shadow-sm">
              <Link to="/school-signup">Register School</Link>
            </Button>
          </div>
        </nav>

        {/* Hero */}
        <main className="flex-1 flex flex-col items-center justify-center px-4 sm:px-6 lg:px-8 py-20 lg:py-32 relative overflow-hidden">
          <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-[0.02] pointer-events-none mix-blend-soft-light" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-blue-900/10 rounded-full blur-[120px] pointer-events-none" />
          
          <div className="max-w-4xl mx-auto text-center relative z-10 space-y-8">
            <div className="inline-flex items-center rounded-full border border-blue-800/30 bg-blue-900/10 px-4 py-1.5 text-sm font-medium text-blue-300 backdrop-blur-sm">
              <span className="flex h-2 w-2 rounded-full bg-blue-500 mr-3 animate-pulse"></span>
              Multi-school architecture now live
            </div>
            <h1 className="text-5xl md:text-6xl lg:text-7xl font-extrabold tracking-tight text-balance leading-[1.1]">
              Curriculum Management for <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-300">Every School.</span>
            </h1>
            <p className="text-lg md:text-xl text-slate-400 max-w-2xl mx-auto leading-relaxed">
              Equip your teachers with real-time syllabus tracking, automated progression analytics, and AI-assisted planning tailored to your institution's specific standards.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-6">
              <Button asChild size="lg" className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white rounded-full h-14 px-8 text-base shadow-lg shadow-blue-900/20">
                <Link to="/school-signup">
                  Sign Up Your School <ArrowRight className="ml-2 w-5 h-5" />
                </Link>
              </Button>
            </div>
          </div>
        </main>

        {/* Features (Zig-Zag) */}
        <section className="bg-slate-950 py-24 lg:py-32 border-t border-slate-900">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-32">
            
            {/* Feature 1 */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
              <div className="space-y-6">
                <div className="w-14 h-14 rounded-2xl bg-blue-900/30 flex items-center justify-center text-blue-400 border border-blue-800/50">
                  <LineChart className="w-7 h-7" />
                </div>
                <h2 className="text-3xl lg:text-4xl font-bold text-slate-100 tracking-tight leading-snug">
                  Real-time Progression Analytics
                </h2>
                <p className="text-slate-400 text-lg leading-relaxed">
                  Identify curriculum gaps before they compound. SyllaTrack automatically compares logged lessons against your custom academic calendar and timetable, instantly highlighting classes requiring attention.
                </p>
                <ul className="space-y-3 pt-2">
                  {['Automated pace calculation', 'Term-specific coverage tracking', 'Visual gap alerts for directors'].map((item, i) => <li key={i} className="flex items-center text-slate-300">
                      <ShieldCheck className="w-5 h-5 text-blue-500 mr-3 shrink-0" /> {item}
                    </li>)}
                </ul>
              </div>
              <div className="bg-slate-900 border border-slate-800 rounded-3xl h-[400px] shadow-2xl shadow-blue-900/10 flex items-center justify-center p-8 relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-blue-900/10 to-transparent"></div>
                <div className="w-full max-w-md space-y-6 relative z-10">
                  <div className="p-5 bg-slate-950 rounded-xl border border-slate-800 shadow-lg space-y-3">
                    <div className="flex justify-between text-sm"><span className="text-slate-300 font-medium">Primary 5 Science</span><span className="text-blue-400 font-bold">85%</span></div>
                    <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden"><div className="w-[85%] h-full bg-blue-500 rounded-full" /></div>
                  </div>
                  <div className="p-5 bg-slate-950 rounded-xl border border-slate-800 shadow-lg space-y-3">
                    <div className="flex justify-between text-sm"><span className="text-slate-300 font-medium">Primary 6 Math</span><span className="text-amber-400 font-bold">42%</span></div>
                    <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden"><div className="w-[42%] h-full bg-amber-500 rounded-full" /></div>
                    <p className="text-xs text-amber-500 mt-2 flex items-center"><ArrowRight className="w-3 h-3 mr-1" /> 15% behind expected Term 2 schedule</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Feature 2 */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
              <div className="bg-slate-900 border border-slate-800 rounded-3xl h-[400px] shadow-2xl shadow-cyan-900/10 flex flex-col p-8 lg:order-1 order-2 relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-tr from-cyan-900/10 to-transparent"></div>
                <div className="w-full flex-1 relative z-10 flex flex-col gap-4 justify-center">
                  <div className="self-end max-w-[80%] p-4 bg-cyan-950 border border-cyan-900/50 rounded-2xl rounded-tr-sm text-sm text-cyan-100">
                    Generate a 10-question mixed quiz on Plant Reproduction for P5.
                  </div>
                  <div className="self-start max-w-[90%] p-5 bg-slate-950 border border-slate-800 rounded-2xl rounded-tl-sm space-y-3">
                    <div className="flex items-center gap-2 mb-2"><Bot className="w-4 h-4 text-cyan-400" /><span className="text-xs font-bold text-cyan-400 uppercase tracking-wider">AI Assistant</span></div>
                    <div className="h-2 w-3/4 bg-slate-800 rounded"></div>
                    <div className="h-2 w-full bg-slate-800 rounded"></div>
                    <div className="h-2 w-5/6 bg-slate-800 rounded"></div>
                    <div className="mt-4 pt-3 border-t border-slate-800 flex justify-end">
                      <div className="h-6 w-24 bg-cyan-900/50 rounded text-[10px] text-cyan-300 flex items-center justify-center font-medium">Create Assignment</div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="space-y-6 lg:order-2 order-1">
                <div className="w-14 h-14 rounded-2xl bg-cyan-900/30 flex items-center justify-center text-cyan-400 border border-cyan-800/50">
                  <Bot className="w-7 h-7" />
                </div>
                <h2 className="text-3xl lg:text-4xl font-bold text-slate-100 tracking-tight leading-snug">
                  AI-Powered Assignment Generation
                </h2>
                <p className="text-slate-400 text-lg leading-relaxed">
                  Reclaim hours of prep time. Our integrated AI assistant generates standards-aligned homework, quizzes, and complete answer keys instantly, based exactly on your selected curriculum topics.
                </p>
                <Button variant="link" className="text-cyan-400 px-0 hover:text-cyan-300 text-base">
                  Explore AI features <ArrowRight className="w-4 h-4 ml-1" />
                </Button>
              </div>
            </div>

            {/* Feature 3 */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
              <div className="space-y-6">
                <div className="w-14 h-14 rounded-2xl bg-purple-900/30 flex items-center justify-center text-purple-400 border border-purple-800/50">
                  <Network className="w-7 h-7" />
                </div>
                <h2 className="text-3xl lg:text-4xl font-bold text-slate-100 tracking-tight leading-snug">
                  Complete Institutional Control
                </h2>
                <p className="text-slate-400 text-lg leading-relaxed">
                  Designed for scale. Manage custom subjects, define academic calendars, configure bespoke timetables, and import localized syllabus templates all from a centralized director dashboard.
                </p>
              </div>
              <div className="bg-slate-900 border border-slate-800 rounded-3xl h-[400px] shadow-2xl shadow-purple-900/10 flex items-center justify-center p-8 relative overflow-hidden">
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-purple-900/20 via-slate-900 to-slate-900"></div>
                <div className="grid grid-cols-2 gap-4 w-full relative z-10">
                  {['Branding', 'Classes & Subjects', 'Academic Calendar', 'Syllabus Import'].map((item, i) => <div key={i} className="p-6 bg-slate-950/80 backdrop-blur-sm border border-slate-800 rounded-2xl flex flex-col items-center justify-center text-center gap-3 transition-transform hover:-translate-y-1">
                      <div className="w-8 h-8 rounded-full bg-purple-500/10 flex items-center justify-center">
                        <div className="w-2 h-2 rounded-full bg-purple-400" />
                      </div>
                      <span className="text-sm font-medium text-slate-300">{item}</span>
                    </div>)}
                </div>
              </div>
            </div>

          </div>
        </section>

        {/* Footer */}
        <footer className="border-t border-slate-900 bg-[#0a0a0a] py-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row justify-between items-center gap-6 text-sm text-slate-500">
            <div className="flex items-center gap-3">
              <GraduationCap className="w-5 h-5 text-slate-600" />
              <span>© {new Date().getFullYear()} SyllaTrack Systems.</span>
            </div>
            <div className="flex gap-8">
              <span className="hover:text-slate-300 cursor-pointer transition-colors">Privacy Policy</span>
              <span className="hover:text-slate-300 cursor-pointer transition-colors">Terms of Service</span>
              <span className="hover:text-slate-300 cursor-pointer transition-colors">Contact Sales</span>
            </div>
          </div>
        </footer>
      </div>
    </>;
};
export default HomePage;