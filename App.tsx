import React, { useState, useEffect } from 'react';
import { View, StudySession, Subject } from './types';
import Dashboard from './components/Dashboard';
import QuizMaker from './components/QuizMaker';
import ResearchAssistant from './components/ResearchAssistant';
import LiveTutor from './components/LiveTutor';
import TimerHub from './components/TimerHub';
import TaskManager from './components/TaskManager.tsx';
import FileManager from './components/FileManager';
import StudyTracker from './components/StudyTracker';
import CollegeLog from './components/CollegeLog';
import Flashcards from './components/Flashcards';
import Schedule from './components/Schedule';
import { 
    IconDashboard, IconQuiz, IconResearch, IconLive, 
    IconWriter, IconTimer, IconTask, IconFile, IconChart, 
    IconBook, IconCards, IconCalendar, IconMenu, IconGrid
} from './components/Icons';
import { assistWriting } from './services/gemini';

// --- Default MBBS Subjects Constant ---
export const DEFAULT_MBBS_SUBJECTS: Subject[] = [
    { id: 'mbbs_1', name: 'Anatomy', color: '#ef4444', weeklyGoalMinutes: 400 },
    { id: 'mbbs_2', name: 'Physiology', color: '#f97316', weeklyGoalMinutes: 400 },
    { id: 'mbbs_3', name: 'Biochemistry', color: '#f59e0b', weeklyGoalMinutes: 300 },
    { id: 'mbbs_4', name: 'Pathology', color: '#84cc16', weeklyGoalMinutes: 350 },
    { id: 'mbbs_5', name: 'Microbiology', color: '#22c55e', weeklyGoalMinutes: 300 },
    { id: 'mbbs_6', name: 'Pharmacology', color: '#10b981', weeklyGoalMinutes: 300 },
    { id: 'mbbs_7', name: 'Forensic Medicine', color: '#14b8a6', weeklyGoalMinutes: 200 },
    { id: 'mbbs_8', name: 'Community Medicine', color: '#06b6d4', weeklyGoalMinutes: 250 },
    { id: 'mbbs_9', name: 'ENT', color: '#0ea5e9', weeklyGoalMinutes: 200 },
    { id: 'mbbs_10', name: 'Ophthalmology', color: '#3b82f6', weeklyGoalMinutes: 200 },
    { id: 'mbbs_11', name: 'General Medicine', color: '#6366f1', weeklyGoalMinutes: 600 },
    { id: 'mbbs_12', name: 'General Surgery', color: '#8b5cf6', weeklyGoalMinutes: 600 },
    { id: 'mbbs_13', name: 'OBG', color: '#d946ef', weeklyGoalMinutes: 400 },
    { id: 'mbbs_14', name: 'Pediatrics', color: '#ec4899', weeklyGoalMinutes: 300 },
    { id: 'mbbs_15', name: 'Orthopedics', color: '#f43f5e', weeklyGoalMinutes: 250 },
    { id: 'mbbs_16', name: 'Psychiatry', color: '#a855f7', weeklyGoalMinutes: 150 },
    { id: 'mbbs_17', name: 'Dermatology', color: '#fb7185', weeklyGoalMinutes: 150 },
    { id: 'mbbs_18', name: 'Anesthesiology', color: '#94a3b8', weeklyGoalMinutes: 150 },
    { id: 'mbbs_19', name: 'Radiology', color: '#64748b', weeklyGoalMinutes: 200 },
];

// --- Writing Assist Component ---
const WritingTool = ({ onComplete }: { onComplete: (s: StudySession) => void }) => {
    const [text, setText] = useState('');
    const [output, setOutput] = useState('');
    const [loading, setLoading] = useState(false);

    const handleAction = async (action: 'summarize' | 'expand' | 'fix') => {
        if (!text) return;
        setLoading(true);
        try {
            const res = await assistWriting(text, action);
            setOutput(res.content);
            onComplete({ date: new Date().toISOString(), durationMinutes: 5, topic: 'Writing Assist', type: 'WRITING' });
        } catch (e) { console.error(e) } 
        finally { setLoading(false); }
    };

    return (
        <div className="max-w-4xl mx-auto h-full flex flex-col animate-fade-in">
            <h2 className="text-2xl font-bold text-white mb-4">AI Writing Coach</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 flex-1 h-full overflow-hidden">
                <div className="flex flex-col h-full">
                    <textarea 
                        className="flex-1 bg-slate-800 border border-slate-700 rounded-xl p-4 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none font-mono text-sm"
                        placeholder="Paste your essay, notes, or paragraphs here..."
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                    />
                    <div className="flex gap-2 mt-4">
                        <button onClick={() => handleAction('summarize')} disabled={loading || !text} className="flex-1 bg-slate-700 hover:bg-slate-600 text-white py-3 rounded-lg font-medium transition disabled:opacity-50 border border-slate-600 text-sm">Summarize</button>
                        <button onClick={() => handleAction('fix')} disabled={loading || !text} className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white py-3 rounded-lg font-medium transition disabled:opacity-50 shadow-lg shadow-indigo-500/20 text-sm">Proofread</button>
                        <button onClick={() => handleAction('expand')} disabled={loading || !text} className="flex-1 bg-purple-600 hover:bg-purple-500 text-white py-3 rounded-lg font-medium transition disabled:opacity-50 shadow-lg shadow-purple-500/20 text-sm">Expand</button>
                    </div>
                </div>
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 overflow-y-auto hidden md:block">
                    {loading ? (
                        <div className="flex items-center justify-center h-full text-indigo-400 animate-pulse font-medium">Processing your text...</div>
                    ) : (
                        <div className="prose prose-invert max-w-none whitespace-pre-wrap text-slate-300">
                            {output || <span className="text-slate-600 italic">AI output will appear here.</span>}
                        </div>
                    )}
                </div>
                {/* Mobile Output View */}
                <div className="md:hidden bg-slate-900 border border-slate-800 rounded-xl p-4 mt-4 overflow-y-auto max-h-48">
                    {loading ? (
                        <div className="text-center text-indigo-400 animate-pulse text-sm">Processing...</div>
                    ) : (
                        <div className="prose prose-invert max-w-none whitespace-pre-wrap text-slate-300 text-sm">
                            {output || <span className="text-slate-600 italic">AI output will appear here.</span>}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

// --- Main App ---

export default function App() {
  const [currentView, setCurrentView] = useState<View>(View.DASHBOARD);
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>(DEFAULT_MBBS_SUBJECTS);
  
  // Mobile & PWA State
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  // Initialize Subjects on Mount
  useEffect(() => {
    const savedSubjects = localStorage.getItem('rise_subjects');
    if (savedSubjects) {
        try {
            const parsed = JSON.parse(savedSubjects);
            if (parsed.length > 0 && parsed[0].name === 'Mathematics') {
                 setSubjects(DEFAULT_MBBS_SUBJECTS);
                 localStorage.setItem('rise_subjects', JSON.stringify(DEFAULT_MBBS_SUBJECTS));
            } else {
                 setSubjects(parsed);
            }
        } catch (e) {
            setSubjects(DEFAULT_MBBS_SUBJECTS);
        }
    } else {
        setSubjects(DEFAULT_MBBS_SUBJECTS);
        localStorage.setItem('rise_subjects', JSON.stringify(DEFAULT_MBBS_SUBJECTS));
    }

    // PWA Install Event Listener
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    });
  }, []);

  const handleInstallClick = () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then((choiceResult: any) => {
        if (choiceResult.outcome === 'accepted') {
          console.log('User accepted the install prompt');
        }
        setDeferredPrompt(null);
      });
    }
  };

  const handleUpdateSubjects = (newSubjects: Subject[]) => {
      setSubjects(newSubjects);
      localStorage.setItem('rise_subjects', JSON.stringify(newSubjects));
  };

  const addSession = (session: StudySession) => {
    setSessions(prev => [...prev, session]);
  };

  const NavItem = ({ view, icon: Icon, label }: { view: View; icon: any; label: string }) => (
    <button
      onClick={() => setCurrentView(view)}
      className={`flex items-center space-x-3 w-full p-3 rounded-xl transition-all duration-200 group ${
        currentView === view 
          ? 'bg-gradient-to-r from-indigo-600/20 to-purple-600/10 text-white border-l-4 border-indigo-500' 
          : 'text-slate-400 hover:bg-slate-800/50 hover:text-white'
      }`}
    >
      <Icon className={`w-5 h-5 ${currentView === view ? 'text-indigo-400' : 'text-slate-500 group-hover:text-white'}`} />
      <span className="font-medium text-sm">{label}</span>
    </button>
  );

  const renderContent = () => {
    switch (currentView) {
      case View.DASHBOARD:
        return <Dashboard sessions={sessions} />;
      case View.TRACKER:
        return <StudyTracker sessions={sessions} subjects={subjects} onManualLog={addSession} onUpdateSubjects={handleUpdateSubjects} />;
      case View.COLLEGE:
        return <CollegeLog subjects={subjects} />;
      case View.FLASHCARDS:
        return <Flashcards subjects={subjects} onComplete={addSession} />;
      case View.SCHEDULE:
        return <Schedule subjects={subjects} />;
      case View.QUIZ:
        return <QuizMaker onComplete={addSession} />;
      case View.RESEARCH:
        return <ResearchAssistant onComplete={addSession} />;
      case View.LIVE_TUTOR:
        return <LiveTutor onComplete={addSession} />;
      case View.WRITER:
        return <WritingTool onComplete={addSession} />;
      case View.TIMERS:
        return <TimerHub subjects={subjects} onComplete={addSession} />;
      case View.TASKS:
        return <TaskManager />;
      case View.FILES:
        return <FileManager />;
      default:
        return <Dashboard sessions={sessions} />;
    }
  };

  // Mobile Menu Item
  const MobileMenuItem = ({ view, icon: Icon, label, color = 'text-white' }: any) => (
      <button 
        onClick={() => { setCurrentView(view); setShowMobileMenu(false); }}
        className="flex flex-col items-center justify-center p-4 bg-slate-800 rounded-2xl border border-slate-700 active:scale-95 transition"
      >
          <Icon className={`w-8 h-8 mb-2 ${color}`} />
          <span className="text-xs font-bold text-slate-300">{label}</span>
      </button>
  );

  return (
    <div className="flex h-screen bg-slate-950 overflow-hidden font-sans selection:bg-indigo-500/30">
      {/* Sidebar (Desktop) */}
      <aside className="w-64 bg-[#0B1120] border-r border-slate-800 flex flex-col hidden md:flex z-20">
        <div className="p-6">
          <div className="flex items-center space-x-3 mb-10">
            <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-fuchsia-600 rounded-xl flex items-center justify-center text-white font-black text-xl shadow-lg shadow-indigo-500/20">R</div>
            <div>
                <span className="text-xl font-bold text-white tracking-tight block leading-none">R.I.S.E.</span>
                <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Ecosystem</span>
            </div>
          </div>
          
          <div className="mb-4 px-3 text-xs font-bold text-slate-600 uppercase tracking-wider">Main</div>
          <nav className="space-y-1 mb-8">
            <NavItem view={View.DASHBOARD} icon={IconDashboard} label="Command Center" />
            <NavItem view={View.SCHEDULE} icon={IconCalendar} label="Weekly Schedule" />
            <NavItem view={View.COLLEGE} icon={IconBook} label="College Log" />
            <NavItem view={View.FLASHCARDS} icon={IconCards} label="Flashcards" />
            <NavItem view={View.TRACKER} icon={IconChart} label="Analytics & Stats" />
            <NavItem view={View.TASKS} icon={IconTask} label="Tasks & Goals" />
            <NavItem view={View.TIMERS} icon={IconTimer} label="Focus Timers" />
            <NavItem view={View.FILES} icon={IconFile} label="Files & Resources" />
          </nav>

          <div className="mb-4 px-3 text-xs font-bold text-slate-600 uppercase tracking-wider">AI Tools</div>
          <nav className="space-y-1">
            <NavItem view={View.RESEARCH} icon={IconResearch} label="Deep Research" />
            <NavItem view={View.QUIZ} icon={IconQuiz} label="Adaptive Quiz" />
            <NavItem view={View.WRITER} icon={IconWriter} label="Writing Coach" />
            <NavItem view={View.LIVE_TUTOR} icon={IconLive} label="Socratic Tutor" />
          </nav>
        </div>
        
        <div className="mt-auto p-6 border-t border-slate-800 bg-slate-900/30">
           {deferredPrompt && (
               <button 
                  onClick={handleInstallClick}
                  className="w-full mb-4 bg-emerald-600 hover:bg-emerald-500 text-white py-2 rounded-lg font-bold text-sm shadow-lg shadow-emerald-500/20 transition"
               >
                   Install App
               </button>
           )}
           <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                 <div className="w-8 h-8 rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400 flex items-center justify-center text-slate-900 font-bold text-xs">U</div>
                 <div className="text-sm">
                    <p className="text-white font-medium">User</p>
                    <p className="text-slate-500 text-xs">Pro Plan</p>
                 </div>
              </div>
           </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-auto relative flex flex-col h-full">
        {/* Advanced Background Gradients */}
        <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-indigo-600/10 rounded-full blur-[100px] -translate-y-1/2 pointer-events-none mix-blend-screen"></div>
        <div className="absolute bottom-0 right-1/4 w-[500px] h-[500px] bg-fuchsia-600/10 rounded-full blur-[100px] translate-y-1/2 pointer-events-none mix-blend-screen"></div>

        {/* Header for Mobile */}
        <div className="md:hidden flex items-center justify-between p-4 bg-[#0B1120] border-b border-slate-800 pt-safe z-20 sticky top-0">
             <div className="flex items-center space-x-2">
                <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-fuchsia-600 rounded-lg flex items-center justify-center text-white font-black text-sm">R</div>
                <span className="font-bold text-white">R.I.S.E.</span>
             </div>
             <div className="flex items-center space-x-3">
                {deferredPrompt && (
                   <button 
                     onClick={handleInstallClick} 
                     className="bg-emerald-600 text-white text-[10px] font-bold px-3 py-1.5 rounded-full animate-pulse"
                   >
                     INSTALL
                   </button>
                )}
                <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center">
                    <span className="text-xs font-bold text-slate-400">U</span>
                </div>
             </div>
        </div>

        <div className="p-4 md:p-8 max-w-[1600px] mx-auto w-full z-10 flex-1 relative pb-32 md:pb-10 overflow-y-auto">
          {renderContent()}
        </div>

        {/* Mobile Navigation - Optimized for Phone Use */}
        <div className="md:hidden fixed bottom-0 left-0 right-0 bg-[#0B1120]/95 backdrop-blur-xl border-t border-slate-800 px-2 pb-safe z-50 shadow-[0_-10px_40px_rgba(0,0,0,0.5)]">
            <div className="flex justify-between items-center h-16">
                <button onClick={() => { setCurrentView(View.DASHBOARD); setShowMobileMenu(false); }} className="flex-1 flex flex-col items-center justify-center active:scale-90 transition">
                    <IconDashboard className={`w-6 h-6 mb-1 ${currentView === View.DASHBOARD ? 'text-indigo-400' : 'text-slate-500'}`} />
                    <span className={`text-[10px] font-medium ${currentView === View.DASHBOARD ? 'text-white' : 'text-slate-600'}`}>Home</span>
                </button>
                <button onClick={() => { setCurrentView(View.SCHEDULE); setShowMobileMenu(false); }} className="flex-1 flex flex-col items-center justify-center active:scale-90 transition">
                    <IconCalendar className={`w-6 h-6 mb-1 ${currentView === View.SCHEDULE ? 'text-indigo-400' : 'text-slate-500'}`} />
                    <span className={`text-[10px] font-medium ${currentView === View.SCHEDULE ? 'text-white' : 'text-slate-600'}`}>Sched</span>
                </button>
                <button onClick={() => { setCurrentView(View.FLASHCARDS); setShowMobileMenu(false); }} className="flex-1 flex flex-col items-center justify-center active:scale-90 transition">
                    <IconCards className={`w-6 h-6 mb-1 ${currentView === View.FLASHCARDS ? 'text-indigo-400' : 'text-slate-500'}`} />
                    <span className={`text-[10px] font-medium ${currentView === View.FLASHCARDS ? 'text-white' : 'text-slate-600'}`}>Cards</span>
                </button>
                <button onClick={() => { setCurrentView(View.TIMERS); setShowMobileMenu(false); }} className="flex-1 flex flex-col items-center justify-center active:scale-90 transition">
                    <IconTimer className={`w-6 h-6 mb-1 ${currentView === View.TIMERS ? 'text-indigo-400' : 'text-slate-500'}`} />
                    <span className={`text-[10px] font-medium ${currentView === View.TIMERS ? 'text-white' : 'text-slate-600'}`}>Focus</span>
                </button>
                <button onClick={() => setShowMobileMenu(!showMobileMenu)} className="flex-1 flex flex-col items-center justify-center active:scale-90 transition">
                    <IconMenu className={`w-6 h-6 mb-1 ${showMobileMenu ? 'text-indigo-400' : 'text-slate-500'}`} />
                    <span className={`text-[10px] font-medium ${showMobileMenu ? 'text-white' : 'text-slate-600'}`}>Menu</span>
                </button>
            </div>
        </div>

        {/* Full Screen Mobile Menu Overlay */}
        {showMobileMenu && (
            <div className="fixed inset-0 bg-[#0B1120]/98 backdrop-blur-xl z-40 md:hidden pt-24 pb-32 px-6 animate-fade-in overflow-y-auto">
                <div className="grid grid-cols-3 gap-4">
                    <div className="col-span-3 mb-2 text-xs font-bold text-slate-500 uppercase tracking-widest">Main Tools</div>
                    <MobileMenuItem view={View.DASHBOARD} icon={IconDashboard} label="Home" color="text-indigo-400" />
                    <MobileMenuItem view={View.SCHEDULE} icon={IconCalendar} label="Schedule" color="text-blue-400" />
                    <MobileMenuItem view={View.FLASHCARDS} icon={IconCards} label="Flashcards" color="text-purple-400" />
                    <MobileMenuItem view={View.COLLEGE} icon={IconBook} label="Log" color="text-emerald-400" />
                    <MobileMenuItem view={View.TRACKER} icon={IconChart} label="Stats" color="text-orange-400" />
                    <MobileMenuItem view={View.TASKS} icon={IconTask} label="Tasks" color="text-red-400" />
                    <MobileMenuItem view={View.TIMERS} icon={IconTimer} label="Focus" color="text-cyan-400" />
                    <MobileMenuItem view={View.FILES} icon={IconFile} label="Files" color="text-slate-300" />

                    <div className="col-span-3 mt-4 mb-2 text-xs font-bold text-slate-500 uppercase tracking-widest">AI & Power Tools</div>
                    <MobileMenuItem view={View.RESEARCH} icon={IconResearch} label="Research" color="text-blue-500" />
                    <MobileMenuItem view={View.QUIZ} icon={IconQuiz} label="Quiz" color="text-indigo-500" />
                    <MobileMenuItem view={View.WRITER} icon={IconWriter} label="Writer" color="text-pink-500" />
                    <MobileMenuItem view={View.LIVE_TUTOR} icon={IconLive} label="Tutor" color="text-emerald-500" />
                </div>
                
                <button 
                    onClick={() => setShowMobileMenu(false)}
                    className="mt-8 w-full py-4 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 font-bold"
                >
                    Close Menu
                </button>
            </div>
        )}
      </main>
    </div>
  );
}