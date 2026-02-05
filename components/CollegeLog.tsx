import React, { useState, useEffect } from 'react';
import { CollegeLogEntry, Subject } from '../types';
import { IconBook, IconPlus, IconTrash, IconEdit, IconResearch, IconFolder } from './Icons';

interface CollegeLogProps {
  subjects: Subject[]; // Received from Parent
}

const CollegeLog: React.FC<CollegeLogProps> = ({ subjects }) => {
  // --- State ---
  const [logs, setLogs] = useState<CollegeLogEntry[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState<string | null>(null);

  // Form State
  const [formData, setFormData] = useState<{
      date: string;
      subjectId: string;
      topic: string;
      content: string;
  }>({
      date: new Date().toISOString().split('T')[0],
      subjectId: '',
      topic: '',
      content: ''
  });

  // Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [filterSubject, setFilterSubject] = useState('ALL');
  const [filterDate, setFilterDate] = useState('');

  // --- Effects ---
  useEffect(() => {
    // Load Logs
    const savedLogs = localStorage.getItem('rise_college_logs');
    if (savedLogs) setLogs(JSON.parse(savedLogs));
  }, []);

  // Update form default subject when subjects change/load
  useEffect(() => {
    if (subjects.length > 0 && !formData.subjectId) {
        setFormData(prev => ({ ...prev, subjectId: subjects[0].id }));
    }
  }, [subjects]);

  useEffect(() => {
    localStorage.setItem('rise_college_logs', JSON.stringify(logs));
  }, [logs]);

  // --- Handlers ---
  const handleSave = () => {
      if (!formData.topic || !formData.subjectId) return;

      const selectedSubject = subjects.find(s => s.id === formData.subjectId);
      const subjectName = selectedSubject ? selectedSubject.name : 'Unknown Subject';

      if (isEditing) {
          // Update existing
          setLogs(logs.map(log => log.id === isEditing ? {
              ...log,
              date: formData.date,
              subjectId: formData.subjectId,
              subjectName: subjectName,
              topic: formData.topic,
              content: formData.content
          } : log));
          setIsEditing(null);
      } else {
          // Create New
          const newLog: CollegeLogEntry = {
              id: Date.now().toString(),
              date: formData.date,
              subjectId: formData.subjectId,
              subjectName: subjectName,
              topic: formData.topic,
              content: formData.content,
              tags: []
          };
          setLogs([newLog, ...logs]);
      }

      // Reset Form
      setFormData({
          date: new Date().toISOString().split('T')[0],
          subjectId: subjects.length > 0 ? subjects[0].id : '',
          topic: '',
          content: ''
      });
      setIsModalOpen(false);
  };

  const handleEdit = (log: CollegeLogEntry) => {
      setFormData({
          date: log.date,
          subjectId: log.subjectId,
          topic: log.topic,
          content: log.content
      });
      setIsEditing(log.id);
      setIsModalOpen(true);
  };

  const handleDelete = (id: string, e: React.MouseEvent) => {
      e.stopPropagation();
      if (confirm('Delete this log entry?')) {
          setLogs(logs.filter(l => l.id !== id));
      }
  };

  // --- Filtering Logic ---
  const filteredLogs = logs.filter(log => {
      const matchesSearch = log.topic.toLowerCase().includes(searchQuery.toLowerCase()) || 
                            log.content.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesSubject = filterSubject === 'ALL' || log.subjectId === filterSubject;
      const matchesDate = !filterDate || log.date === filterDate;

      return matchesSearch && matchesSubject && matchesDate;
  }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()); // Newest first

  const getSubjectColor = (id: string) => {
      const sub = subjects.find(s => s.id === id);
      return sub ? sub.color : '#94a3b8';
  };

  return (
    <div className="h-full max-w-6xl mx-auto flex flex-col animate-fade-in relative">
        <header className="mb-8">
            <h2 className="text-3xl font-black text-white tracking-tight mb-2">College Log</h2>
            <p className="text-slate-400">Daily academic journal. Track what was taught, when, and where.</p>
        </header>

        {/* Search & Action Bar */}
        <div className="bg-slate-800 p-4 rounded-2xl border border-slate-700 shadow-xl mb-8 flex flex-col md:flex-row gap-4 items-center">
            <div className="flex-1 w-full md:w-auto relative">
                <IconResearch className="absolute left-4 top-3.5 w-5 h-5 text-slate-500" />
                <input 
                    type="text" 
                    placeholder="Search topics or notes..." 
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    className="w-full bg-slate-900 text-white pl-12 pr-4 py-3 rounded-xl border border-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none"
                />
            </div>
            
            <div className="flex gap-2 w-full md:w-auto">
                <select 
                    value={filterSubject}
                    onChange={e => setFilterSubject(e.target.value)}
                    className="bg-slate-900 text-slate-300 px-4 py-3 rounded-xl border border-slate-700 outline-none focus:ring-2 focus:ring-indigo-500 text-sm font-bold flex-1"
                >
                    <option value="ALL">All Subjects</option>
                    {subjects.map(s => (
                        <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                </select>

                <input 
                    type="date"
                    value={filterDate}
                    onChange={e => setFilterDate(e.target.value)}
                    className="bg-slate-900 text-slate-300 px-4 py-3 rounded-xl border border-slate-700 outline-none focus:ring-2 focus:ring-indigo-500 text-sm font-bold w-40"
                />
                
                {filterDate && (
                    <button onClick={() => setFilterDate('')} className="text-slate-500 hover:text-white px-2">✕</button>
                )}
            </div>

            <button 
                onClick={() => { setIsEditing(null); setIsModalOpen(true); }}
                className="w-full md:w-auto bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-6 py-3 rounded-xl shadow-lg shadow-indigo-500/20 flex items-center justify-center transition"
            >
                <IconPlus className="w-5 h-5 mr-2" /> Log Class
            </button>
        </div>

        {/* Logs List */}
        <div className="flex-1 overflow-y-auto space-y-4 pb-20">
            {filteredLogs.length === 0 ? (
                <div className="text-center py-20 flex flex-col items-center opacity-50">
                    <div className="bg-slate-800 p-6 rounded-full mb-4">
                        <IconBook className="w-12 h-12 text-slate-500" />
                    </div>
                    <p className="text-slate-400 font-medium text-lg">No logs found matching your criteria.</p>
                    <p className="text-sm text-slate-600">Try adjusting filters or create a new entry.</p>
                </div>
            ) : (
                filteredLogs.map(log => (
                    <div 
                        key={log.id} 
                        onClick={() => handleEdit(log)}
                        className="group bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 rounded-2xl p-6 transition-all duration-200 cursor-pointer shadow-sm hover:shadow-md relative overflow-hidden"
                    >
                        {/* Color Strip */}
                        <div className="absolute left-0 top-0 bottom-0 w-1.5" style={{ backgroundColor: getSubjectColor(log.subjectId) }}></div>
                        
                        <div className="flex justify-between items-start mb-3 pl-2">
                            <div>
                                <div className="flex items-center gap-3 mb-1">
                                    <span 
                                        className="text-[10px] font-black uppercase tracking-widest px-2 py-1 rounded bg-slate-800 text-slate-300 border border-slate-700"
                                        style={{ color: getSubjectColor(log.subjectId), borderColor: `${getSubjectColor(log.subjectId)}33`, backgroundColor: `${getSubjectColor(log.subjectId)}11` }}
                                    >
                                        {log.subjectName}
                                    </span>
                                    <span className="text-xs text-slate-500 font-mono">
                                        {new Date(log.date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
                                    </span>
                                </div>
                                <h3 className="text-xl font-bold text-white group-hover:text-indigo-400 transition">{log.topic}</h3>
                            </div>
                            <button 
                                onClick={(e) => handleDelete(log.id, e)}
                                className="p-2 rounded-full text-slate-600 hover:text-red-400 hover:bg-slate-900 transition opacity-0 group-hover:opacity-100"
                            >
                                <IconTrash className="w-5 h-5" />
                            </button>
                        </div>
                        
                        <p className="text-slate-400 text-sm leading-relaxed pl-2 line-clamp-2">
                            {log.content || <span className="italic opacity-50">No additional notes provided.</span>}
                        </p>
                    </div>
                ))
            )}
        </div>

        {/* Create/Edit Modal */}
        {isModalOpen && (
            <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-lg shadow-2xl animate-fade-in flex flex-col max-h-[90vh]">
                    <div className="p-6 border-b border-slate-800 flex justify-between items-center">
                        <h3 className="text-xl font-bold text-white">{isEditing ? 'Edit Log Entry' : 'Log Today\'s Class'}</h3>
                        <button onClick={() => setIsModalOpen(false)} className="text-slate-500 hover:text-white transition">✕</button>
                    </div>
                    
                    <div className="p-6 space-y-4 overflow-y-auto">
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Date</label>
                                <input 
                                    type="date"
                                    value={formData.date}
                                    onChange={e => setFormData({...formData, date: e.target.value})}
                                    className="w-full bg-slate-800 text-white p-3 rounded-xl border border-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none" 
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Subject</label>
                                <select 
                                    value={formData.subjectId}
                                    onChange={e => setFormData({...formData, subjectId: e.target.value})}
                                    className="w-full bg-slate-800 text-white p-3 rounded-xl border border-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none"
                                >
                                    {subjects.length === 0 && <option value="">No Subjects Created</option>}
                                    {subjects.map(s => (
                                        <option key={s.id} value={s.id}>{s.name}</option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Topic Taught</label>
                            <input 
                                type="text"
                                placeholder="e.g. Introduction to Thermodynamics"
                                value={formData.topic}
                                onChange={e => setFormData({...formData, topic: e.target.value})}
                                className="w-full bg-slate-800 text-white p-3 rounded-xl border border-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none font-bold" 
                            />
                        </div>

                        <div className="flex-1">
                            <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Notes / Key Takeaways</label>
                            <textarea 
                                placeholder="Write down important formulas, definitions, or homework assignments..."
                                value={formData.content}
                                onChange={e => setFormData({...formData, content: e.target.value})}
                                className="w-full bg-slate-800 text-white p-4 rounded-xl border border-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none min-h-[200px] resize-none leading-relaxed" 
                            ></textarea>
                        </div>
                    </div>

                    <div className="p-6 border-t border-slate-800 flex justify-end gap-3">
                        <button onClick={() => setIsModalOpen(false)} className="px-6 py-3 rounded-xl font-bold text-slate-400 hover:text-white transition">Cancel</button>
                        <button 
                            onClick={handleSave}
                            disabled={!formData.topic || !formData.subjectId}
                            className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white px-8 py-3 rounded-xl font-bold shadow-lg shadow-indigo-500/20 transition"
                        >
                            {isEditing ? 'Save Changes' : 'Create Entry'}
                        </button>
                    </div>
                </div>
            </div>
        )}
    </div>
  );
};

export default CollegeLog;
