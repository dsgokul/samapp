import React, { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';
import { StudySession, Task } from '../types';
import { IconTask } from './Icons';

interface DashboardProps {
  sessions: StudySession[];
}

const Dashboard: React.FC<DashboardProps> = ({ sessions }) => {
  const [upcomingTasks, setUpcomingTasks] = useState<Task[]>([]);

  // Load tasks manually since we don't have a global context (demo app structure)
  useEffect(() => {
    const rawTasks = localStorage.getItem('rise_tasks');
    if (rawTasks) {
        const parsed: Task[] = JSON.parse(rawTasks);
        // Sort: Priority (High>Med>Low) then Date
        const priorityOrder = { 'HIGH': 3, 'MEDIUM': 2, 'LOW': 1 };
        
        const sorted = parsed
            .filter(t => !t.completed)
            .sort((a, b) => {
                const pDiff = priorityOrder[b.priority] - priorityOrder[a.priority];
                if (pDiff !== 0) return pDiff;
                // If priority same, sort by due date (earliest first)
                if (a.dueDate && b.dueDate) return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
                if (a.dueDate) return -1;
                if (b.dueDate) return 1;
                return 0;
            })
            .slice(0, 5); // Take top 5

        setUpcomingTasks(sorted);
    }
  }, [sessions]); // Re-check when sessions update (simulating app refresh)

  // Aggregate data for charts
  const sessionsByType = [
    { name: 'Quiz', count: sessions.filter(s => s.type === 'QUIZ').length, fill: '#8b5cf6' },
    { name: 'Research', count: sessions.filter(s => s.type === 'RESEARCH').length, fill: '#3b82f6' },
    { name: 'Live', count: sessions.filter(s => s.type === 'LIVE').length, fill: '#10b981' },
    { name: 'Focus', count: sessions.filter(s => s.type === 'FOCUS').length, fill: '#ec4899' },
  ];

  const recentPerformance = sessions
    .filter(s => s.type === 'QUIZ' && s.score !== undefined)
    .slice(-5)
    .map((s, i) => ({ index: i + 1, score: s.score, topic: s.topic }));

  const getPriorityColor = (p: string) => {
      switch(p) {
          case 'HIGH': return 'text-red-400 bg-red-500/10 border border-red-500/20 shadow-[0_0_10px_rgba(239,68,68,0.1)]';
          case 'MEDIUM': return 'text-amber-400 bg-amber-500/10 border border-amber-500/20 shadow-[0_0_10px_rgba(245,158,11,0.1)]';
          case 'LOW': return 'text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 shadow-[0_0_10px_rgba(16,185,129,0.1)]';
          default: return 'text-slate-400 bg-slate-700/50 border border-slate-600';
      }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <header className="flex flex-col md:flex-row md:justify-between md:items-end mb-8">
        <div>
            <h2 className="text-4xl font-black text-white mb-2 tracking-tight">Command Center</h2>
            <p className="text-slate-400 font-medium">Overview of your academic performance and goals.</p>
        </div>
        <div className="mt-4 md:mt-0 bg-slate-800 px-4 py-2 rounded-lg border border-slate-700 text-sm font-mono text-slate-300">
            {new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
        </div>
      </header>

      {/* Top Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 hover:border-indigo-500/30 transition shadow-lg group">
          <h3 className="text-slate-500 text-xs font-bold uppercase tracking-wider group-hover:text-indigo-400 transition">Total Sessions</h3>
          <p className="text-3xl font-black text-white mt-2">{sessions.length}</p>
        </div>
        <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 hover:border-emerald-500/30 transition shadow-lg group">
          <h3 className="text-slate-500 text-xs font-bold uppercase tracking-wider group-hover:text-emerald-400 transition">Avg Quiz Score</h3>
          <p className="text-3xl font-black text-emerald-400 mt-2">
            {recentPerformance.length > 0 
              ? Math.round(recentPerformance.reduce((a, b) => a + (b.score || 0), 0) / recentPerformance.length) + '%' 
              : '-'}
          </p>
        </div>
        <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 hover:border-purple-500/30 transition shadow-lg group">
            <h3 className="text-slate-500 text-xs font-bold uppercase tracking-wider group-hover:text-purple-400 transition">Latest Focus</h3>
            <p className="text-xl font-bold text-indigo-400 mt-3 truncate">
                {sessions.length > 0 ? sessions[sessions.length - 1].topic : 'None'}
            </p>
        </div>
        <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 hover:border-orange-500/30 transition shadow-lg group">
            <h3 className="text-slate-500 text-xs font-bold uppercase tracking-wider group-hover:text-orange-400 transition">Pending Tasks</h3>
            <p className="text-3xl font-black text-orange-400 mt-2">
               {upcomingTasks.length} <span className="text-sm font-medium text-slate-500">High Priority</span>
            </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Charts Column */}
        <div className="lg:col-span-2 space-y-6">
             <div className="bg-slate-800 p-6 rounded-2xl border border-slate-700 h-[320px] shadow-xl">
                <h3 className="text-lg font-bold text-white mb-6 flex items-center">
                    <span className="w-2 h-6 bg-indigo-500 rounded-full mr-3"></span>
                    Activity Distribution
                </h3>
                <ResponsiveContainer width="100%" height="85%">
                    <BarChart data={sessionsByType}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                    <XAxis dataKey="name" stroke="#94a3b8" axisLine={false} tickLine={false} />
                    <YAxis stroke="#94a3b8" axisLine={false} tickLine={false} />
                    <Tooltip 
                        contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#f8fafc', borderRadius: '8px' }}
                        itemStyle={{ color: '#f8fafc' }}
                        cursor={{fill: '#334155', opacity: 0.2}}
                    />
                    <Bar dataKey="count" radius={[6, 6, 0, 0]} barSize={50} />
                    </BarChart>
                </ResponsiveContainer>
            </div>

            <div className="bg-slate-800 p-6 rounded-2xl border border-slate-700 h-[320px] shadow-xl">
                <h3 className="text-lg font-bold text-white mb-6 flex items-center">
                    <span className="w-2 h-6 bg-emerald-500 rounded-full mr-3"></span>
                    Performance Trend
                </h3>
                {recentPerformance.length > 0 ? (
                    <ResponsiveContainer width="100%" height="85%">
                    <LineChart data={recentPerformance}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                        <XAxis dataKey="index" stroke="#94a3b8" axisLine={false} tickLine={false} />
                        <YAxis stroke="#94a3b8" domain={[0, 100]} axisLine={false} tickLine={false} />
                        <Tooltip 
                            contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#f8fafc', borderRadius: '8px' }}
                        />
                        <Line type="monotone" dataKey="score" stroke="#10b981" strokeWidth={4} dot={{ r: 6, fill: '#0f172a', strokeWidth: 3 }} activeDot={{ r: 8 }} />
                    </LineChart>
                    </ResponsiveContainer>
                ) : (
                    <div className="flex items-center justify-center h-full text-slate-500 font-medium">
                        Complete quizzes to see data.
                    </div>
                )}
            </div>
        </div>

        {/* Task List Column */}
        <div className="bg-slate-800 p-6 rounded-2xl border border-slate-700 flex flex-col shadow-xl h-full min-h-[500px]">
            <h3 className="text-lg font-bold text-white mb-6 flex items-center">
                <span className="w-2 h-6 bg-orange-500 rounded-full mr-3"></span>
                Priority Tasks
            </h3>
            
            <div className="flex-1 overflow-y-auto pr-2 space-y-3">
                {upcomingTasks.length === 0 ? (
                    <div className="text-center text-slate-500 py-10">
                        <IconTask className="w-12 h-12 mx-auto mb-3 opacity-20" />
                        <p>No pending tasks.</p>
                        <p className="text-sm opacity-60">Enjoy your free time!</p>
                    </div>
                ) : (
                    upcomingTasks.map(task => (
                        <div key={task.id} className="bg-slate-900/50 p-4 rounded-xl border border-slate-700 hover:border-slate-600 transition group">
                            <div className="flex justify-between items-start mb-2">
                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider ${getPriorityColor(task.priority)}`}>
                                    {task.priority}
                                </span>
                                {task.dueDate && (
                                    <span className="text-xs text-slate-400 font-mono">
                                        {new Date(task.dueDate).toLocaleDateString(undefined, {month:'short', day:'numeric'})}
                                    </span>
                                )}
                            </div>
                            <p className="text-white font-medium leading-snug">{task.title}</p>
                        </div>
                    ))
                )}
            </div>
            
            <button 
                className="mt-6 w-full py-3 bg-slate-700 hover:bg-slate-600 text-white rounded-xl text-sm font-bold transition flex items-center justify-center"
                onClick={() => document.getElementById('nav-tasks')?.click()} // Hacky nav link, ideally pass nav handler
            >
                View All Tasks
            </button>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;