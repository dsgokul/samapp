import React, { useState, useEffect } from 'react';
import { StudySession, Subject, UserProfile } from '../types';
import { ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, BarChart, Bar, XAxis, Tooltip, YAxis } from 'recharts';
import { IconPlus, IconTrash, IconCheck, IconChart } from './Icons';
import { DEFAULT_MBBS_SUBJECTS } from '../App';

interface StudyTrackerProps {
  sessions: StudySession[];
  subjects: Subject[]; // Received from Parent
  onManualLog: (session: StudySession) => void;
  onUpdateSubjects: (subjects: Subject[]) => void;
}

const StudyTracker: React.FC<StudyTrackerProps> = ({ sessions, subjects, onManualLog, onUpdateSubjects }) => {
  const [activeTab, setActiveTab] = useState<'OVERVIEW' | 'SUBJECTS'>('OVERVIEW');
  
  // Customization State
  const [isEditingSubject, setIsEditingSubject] = useState(false);
  const [newSubName, setNewSubName] = useState('');
  const [newSubColor, setNewSubColor] = useState('#6366f1');
  const [newSubGoal, setNewSubGoal] = useState(120);

  // Manual Log State
  const [showLogModal, setShowLogModal] = useState(false);
  const [logTime, setLogTime] = useState(60);
  const [logSubject, setLogSubject] = useState('');
  const [logNotes, setLogNotes] = useState('');

  // Update log subject default when subjects load
  useEffect(() => {
    if (subjects.length > 0 && !logSubject) {
        setLogSubject(subjects[0].id);
    }
  }, [subjects, logSubject]);

  const addSubject = () => {
      if(!newSubName) return;
      const newSub: Subject = {
          id: Date.now().toString(),
          name: newSubName,
          color: newSubColor,
          weeklyGoalMinutes: newSubGoal
      };
      onUpdateSubjects([...subjects, newSub]);
      setNewSubName('');
      setIsEditingSubject(false);
  };

  const deleteSubject = (id: string) => {
      onUpdateSubjects(subjects.filter(s => s.id !== id));
  };

  const resetToDefaults = () => {
      if(confirm('This will reset your subjects to the 19 MBBS subjects. Continue?')) {
          onUpdateSubjects(DEFAULT_MBBS_SUBJECTS);
      }
  };

  const submitLog = () => {
      const sub = subjects.find(s => s.id === logSubject);
      onManualLog({
          date: new Date().toISOString(),
          durationMinutes: logTime,
          topic: logNotes || (sub ? sub.name : 'Study Session'),
          type: 'FOCUS',
          subjectId: logSubject
      });
      setShowLogModal(false);
      setLogNotes('');
  };

  // --- Calculations ---
  const totalMinutes = sessions.reduce((acc, s) => acc + s.durationMinutes, 0);
  const level = Math.floor(totalMinutes / 60) + 1; // 1 level per hour
  const nextLevelProgress = (totalMinutes % 60) / 60 * 100;

  // Radar Chart Data (Top 6 most studied or meaningful grouping)
  const subjectData = subjects
    .map(sub => {
        const minutes = sessions
            .filter(s => s.subjectId === sub.id)
            .reduce((acc, s) => acc + s.durationMinutes, 0);
        return {
            subject: sub.name.substring(0, 4), // Shorten name for chart
            fullSubject: sub.name,
            A: minutes,
            fullMark: Math.max(sub.weeklyGoalMinutes, minutes * 1.2),
            color: sub.color
        };
    })
    .sort((a, b) => b.A - a.A) // Show most studied first
    .slice(0, 6); // Take top 6 for the radar chart clarity

  // Heatmap Data (Last 28 days)
  const heatmapData = Array.from({ length: 28 }).map((_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (27 - i));
      const dateStr = d.toISOString().split('T')[0];
      const daySessions = sessions.filter(s => s.date.startsWith(dateStr));
      const mins = daySessions.reduce((acc, s) => acc + s.durationMinutes, 0);
      return { date: d, mins };
  });

  const getColorForMins = (m: number) => {
      if (m === 0) return 'bg-slate-800';
      if (m < 30) return 'bg-indigo-900';
      if (m < 60) return 'bg-indigo-700';
      if (m < 120) return 'bg-indigo-500';
      return 'bg-indigo-400';
  };

  return (
    <div className="h-full max-w-6xl mx-auto flex flex-col animate-fade-in relative">
        {/* Header with Level */}
        <div className="flex flex-col md:flex-row justify-between items-end mb-8 bg-gradient-to-r from-slate-900 to-slate-800 p-6 rounded-3xl border border-slate-700">
            <div className="flex items-center gap-6">
                <div className="relative w-24 h-24 flex items-center justify-center">
                     <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                         <circle cx="50" cy="50" r="45" stroke="#1e293b" strokeWidth="8" fill="none" />
                         <circle cx="50" cy="50" r="45" stroke="#6366f1" strokeWidth="8" fill="none" strokeDasharray="282" strokeDashoffset={282 - (282 * nextLevelProgress / 100)} strokeLinecap="round" />
                     </svg>
                     <div className="absolute flex flex-col items-center">
                         <span className="text-xs text-slate-400 font-bold uppercase">Level</span>
                         <span className="text-3xl font-black text-white">{level}</span>
                     </div>
                </div>
                <div>
                    <h2 className="text-2xl font-bold text-white">Student Profile</h2>
                    <p className="text-slate-400">Total Study Time: <span className="text-indigo-400 font-mono font-bold">{(totalMinutes / 60).toFixed(1)} hrs</span></p>
                    <div className="flex gap-2 mt-4">
                        <button 
                            onClick={() => setActiveTab('OVERVIEW')}
                            className={`px-4 py-1.5 rounded-full text-xs font-bold transition ${activeTab === 'OVERVIEW' ? 'bg-indigo-600 text-white' : 'bg-slate-700 text-slate-400'}`}
                        >
                            Overview
                        </button>
                        <button 
                            onClick={() => setActiveTab('SUBJECTS')}
                            className={`px-4 py-1.5 rounded-full text-xs font-bold transition ${activeTab === 'SUBJECTS' ? 'bg-indigo-600 text-white' : 'bg-slate-700 text-slate-400'}`}
                        >
                            MBBS Subjects ({subjects.length})
                        </button>
                    </div>
                </div>
            </div>
            <button 
                onClick={() => setShowLogModal(true)}
                className="mt-4 md:mt-0 bg-white text-slate-900 px-6 py-3 rounded-xl font-bold hover:bg-slate-200 transition shadow-lg shadow-white/10"
            >
                + Log Session
            </button>
        </div>

        {activeTab === 'OVERVIEW' ? (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Heatmap & Streak */}
                <div className="lg:col-span-2 bg-slate-900 p-6 rounded-2xl border border-slate-800">
                    <h3 className="text-white font-bold mb-4 flex items-center">
                        <IconChart className="w-5 h-5 mr-2 text-emerald-400" />
                        Consistency Heatmap (Last 28 Days)
                    </h3>
                    <div className="grid grid-cols-7 gap-2">
                        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => (
                            <div key={d} className="text-center text-xs text-slate-500 font-bold mb-1">{d}</div>
                        ))}
                        {heatmapData.map((d, i) => (
                            <div 
                                key={i} 
                                title={`${d.date.toLocaleDateString()}: ${d.mins} mins`}
                                className={`aspect-square rounded-md ${getColorForMins(d.mins)} hover:scale-110 transition cursor-pointer border border-white/5`} 
                            />
                        ))}
                    </div>
                </div>

                {/* Radar Chart - Top Subjects */}
                <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 flex flex-col items-center justify-center relative overflow-hidden">
                    <h3 className="text-white font-bold mb-2 absolute top-6 left-6">Focus Areas (Top 6)</h3>
                    <div className="w-full h-64">
                         <ResponsiveContainer width="100%" height="100%">
                            <RadarChart cx="50%" cy="50%" outerRadius="70%" data={subjectData}>
                            <PolarGrid stroke="#334155" />
                            <PolarAngleAxis dataKey="subject" tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 'bold' }} />
                            <PolarRadiusAxis angle={30} domain={[0, 'auto']} tick={false} axisLine={false} />
                            <Radar name="Minutes" dataKey="A" stroke="#818cf8" fill="#6366f1" fillOpacity={0.5} />
                            </RadarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Recent Logs List */}
                <div className="lg:col-span-3 bg-slate-800 p-6 rounded-2xl border border-slate-700">
                    <h3 className="text-white font-bold mb-4">Recent Activity Log</h3>
                    <div className="space-y-3">
                        {sessions.length === 0 ? (
                            <div className="text-slate-500 text-center py-4">No sessions logged yet.</div>
                        ) : (
                            sessions.slice().reverse().slice(0, 5).map((s, i) => {
                                const sub = subjects.find(sub => sub.id === s.subjectId);
                                return (
                                    <div key={i} className="flex items-center justify-between p-4 bg-slate-900/50 rounded-xl border border-slate-800">
                                        <div className="flex items-center gap-4">
                                            <div className="w-2 h-12 rounded-full" style={{ backgroundColor: sub?.color || '#94a3b8' }}></div>
                                            <div>
                                                <p className="text-white font-bold">{sub?.name || s.topic}</p>
                                                <p className="text-xs text-slate-500">{new Date(s.date).toLocaleDateString()} • {s.type}</p>
                                            </div>
                                        </div>
                                        <span className="text-indigo-400 font-mono font-bold">{s.durationMinutes}m</span>
                                    </div>
                                )
                            })
                        )}
                    </div>
                </div>
            </div>
        ) : (
            <div>
                <div className="flex justify-between items-center mb-6">
                    <h3 className="text-white font-bold">Manage Subjects</h3>
                    <button onClick={resetToDefaults} className="text-xs text-red-400 hover:text-white underline">
                        Reset to 19 MBBS Defaults
                    </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    {/* Add Subject Card */}
                    <div className="bg-slate-800 border-2 border-dashed border-slate-700 rounded-2xl p-6 flex flex-col items-center justify-center text-center cursor-pointer hover:border-indigo-500 transition group min-h-[160px]" onClick={() => setIsEditingSubject(true)}>
                        <div className="w-12 h-12 rounded-full bg-slate-700 group-hover:bg-indigo-600 flex items-center justify-center mb-2 transition text-white">
                            <IconPlus className="w-6 h-6" />
                        </div>
                        <h3 className="text-white font-bold group-hover:text-indigo-400 text-sm">Add Custom Subject</h3>
                    </div>

                    {subjects.map(sub => (
                        <div key={sub.id} className="bg-slate-900 p-5 rounded-2xl border border-slate-800 relative group overflow-hidden">
                            <div className="absolute top-0 left-0 w-full h-1" style={{ backgroundColor: sub.color }}></div>
                            <button onClick={() => deleteSubject(sub.id)} className="absolute top-4 right-4 text-slate-600 hover:text-red-400 opacity-0 group-hover:opacity-100 transition">
                                <IconTrash className="w-4 h-4" />
                            </button>
                            <h3 className="text-lg font-bold text-white mb-1 truncate" title={sub.name}>{sub.name}</h3>
                            <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider mb-4">Goal: {sub.weeklyGoalMinutes}m/wk</p>
                            
                            {/* Mini Progress Bar for this Subject */}
                            <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden mb-2">
                                <div 
                                    className="h-full rounded-full" 
                                    style={{ 
                                        width: `${Math.min(100, (sessions.filter(s => s.subjectId === sub.id).reduce((a,b)=>a+b.durationMinutes,0) / sub.weeklyGoalMinutes) * 100)}%`,
                                        backgroundColor: sub.color 
                                    }}
                                ></div>
                            </div>
                            <div className="flex justify-between text-[10px] text-slate-400">
                                <span>Progress</span>
                                <span>{Math.round((sessions.filter(s => s.subjectId === sub.id).reduce((a,b)=>a+b.durationMinutes,0) / sub.weeklyGoalMinutes) * 100)}%</span>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        )}

        {/* Edit Subject Modal */}
        {isEditingSubject && (
            <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                <div className="bg-slate-900 p-8 rounded-2xl w-full max-w-md border border-slate-700">
                    <h3 className="text-xl font-bold text-white mb-6">Create Subject</h3>
                    <div className="space-y-4">
                        <div>
                            <label className="text-xs font-bold text-slate-500 uppercase">Subject Name</label>
                            <input value={newSubName} onChange={e=>setNewSubName(e.target.value)} className="w-full bg-slate-800 text-white p-3 rounded-lg border border-slate-700 focus:border-indigo-500 outline-none" placeholder="e.g. Clinical Postings" />
                        </div>
                        <div className="flex gap-4">
                            <div className="flex-1">
                                <label className="text-xs font-bold text-slate-500 uppercase">Color</label>
                                <input type="color" value={newSubColor} onChange={e=>setNewSubColor(e.target.value)} className="w-full h-12 bg-slate-800 rounded-lg border border-slate-700 cursor-pointer" />
                            </div>
                            <div className="flex-1">
                                <label className="text-xs font-bold text-slate-500 uppercase">Weekly Goal (min)</label>
                                <input type="number" value={newSubGoal} onChange={e=>setNewSubGoal(parseInt(e.target.value))} className="w-full bg-slate-800 text-white p-3 rounded-lg border border-slate-700 outline-none" />
                            </div>
                        </div>
                        <button onClick={addSubject} className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3 rounded-xl transition mt-4">Save Subject</button>
                        <button onClick={()=>setIsEditingSubject(false)} className="w-full text-slate-400 font-bold py-2 hover:text-white transition">Cancel</button>
                    </div>
                </div>
            </div>
        )}

        {/* Log Session Modal */}
        {showLogModal && (
            <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                <div className="bg-slate-900 p-8 rounded-2xl w-full max-w-md border border-slate-700">
                    <h3 className="text-xl font-bold text-white mb-6">Manual Log</h3>
                    <div className="space-y-4">
                        <div>
                            <label className="text-xs font-bold text-slate-500 uppercase">Subject</label>
                            <select value={logSubject} onChange={e=>setLogSubject(e.target.value)} className="w-full bg-slate-800 text-white p-3 rounded-lg border border-slate-700 outline-none">
                                {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="text-xs font-bold text-slate-500 uppercase">Duration (Minutes)</label>
                            <input type="number" value={logTime} onChange={e=>setLogTime(parseInt(e.target.value))} className="w-full bg-slate-800 text-white p-3 rounded-lg border border-slate-700 outline-none" />
                        </div>
                        <div>
                            <label className="text-xs font-bold text-slate-500 uppercase">Notes (Optional)</label>
                            <input value={logNotes} onChange={e=>setLogNotes(e.target.value)} className="w-full bg-slate-800 text-white p-3 rounded-lg border border-slate-700 outline-none" placeholder="What did you study?" />
                        </div>
                        <button onClick={submitLog} className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 rounded-xl transition mt-4">Log Session</button>
                        <button onClick={()=>setShowLogModal(false)} className="w-full text-slate-400 font-bold py-2 hover:text-white transition">Cancel</button>
                    </div>
                </div>
            </div>
        )}
    </div>
  );
};

export default StudyTracker;
