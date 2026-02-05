import React, { useState, useEffect } from 'react';
import { ScheduleEvent, Subject } from '../types';
import { IconCalendar, IconPlus, IconTrash } from './Icons';

interface ScheduleProps {
    subjects: Subject[];
}

const Schedule: React.FC<ScheduleProps> = ({ subjects }) => {
    const [events, setEvents] = useState<ScheduleEvent[]>([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    
    // Form
    const [day, setDay] = useState<'Mon'|'Tue'|'Wed'|'Thu'|'Fri'|'Sat'|'Sun'>('Mon');
    const [startTime, setStartTime] = useState('09:00');
    const [endTime, setEndTime] = useState('10:00');
    const [subjectId, setSubjectId] = useState('');
    const [type, setType] = useState<'LECTURE'|'LAB'|'CLINIC'>('LECTURE');
    const [room, setRoom] = useState('');

    useEffect(() => {
        const saved = localStorage.getItem('rise_schedule');
        if (saved) setEvents(JSON.parse(saved));
        else if (subjects.length > 0) setSubjectId(subjects[0].id);
    }, [subjects]);

    useEffect(() => {
        localStorage.setItem('rise_schedule', JSON.stringify(events));
    }, [events]);

    const handleAddEvent = () => {
        if (!subjectId) return;
        const newEvent: ScheduleEvent = {
            id: Date.now().toString(),
            day,
            startTime,
            endTime,
            subjectId,
            type,
            room
        };
        setEvents([...events, newEvent]);
        setIsModalOpen(false);
    };

    const deleteEvent = (id: string) => {
        if(confirm('Remove this class?')) setEvents(events.filter(e => e.id !== id));
    };

    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const hours = Array.from({ length: 13 }, (_, i) => i + 8); // 8 AM to 8 PM

    const getSubjectColor = (id: string) => subjects.find(s => s.id === id)?.color || '#64748b';
    const getSubjectName = (id: string) => subjects.find(s => s.id === id)?.name || 'Unknown';

    return (
        <div className="h-full flex flex-col animate-fade-in overflow-hidden">
            <header className="flex justify-between items-center mb-6 flex-shrink-0">
                <div>
                    <h2 className="text-3xl font-black text-white">Weekly Schedule</h2>
                    <p className="text-slate-400">Manage your lectures, labs, and clinical rotations.</p>
                </div>
                <button 
                    onClick={() => setIsModalOpen(true)}
                    className="bg-indigo-600 hover:bg-indigo-500 text-white px-6 py-3 rounded-xl font-bold shadow-lg shadow-indigo-500/20 flex items-center"
                >
                    <IconPlus className="w-5 h-5 mr-2" /> Add Class
                </button>
            </header>

            <div className="flex-1 overflow-auto bg-slate-900 border border-slate-800 rounded-2xl relative shadow-inner">
                {/* Header Row */}
                <div className="grid grid-cols-8 border-b border-slate-800 sticky top-0 bg-slate-900 z-10">
                    <div className="p-4 text-xs font-bold text-slate-500 uppercase border-r border-slate-800 text-center">Time</div>
                    {days.map(d => (
                        <div key={d} className="p-4 text-xs font-bold text-slate-300 uppercase border-r border-slate-800 last:border-0 text-center">{d}</div>
                    ))}
                </div>

                {/* Grid */}
                <div className="relative">
                    {hours.map(h => (
                        <div key={h} className="grid grid-cols-8 border-b border-slate-800/50 h-24">
                            <div className="p-2 text-xs font-bold text-slate-600 text-right border-r border-slate-800 pr-4 pt-2">
                                {h > 12 ? h - 12 : h} {h >= 12 ? 'PM' : 'AM'}
                            </div>
                            {days.map(d => (
                                <div key={d} className="border-r border-slate-800/50 last:border-0 relative group">
                                    {/* Events will be absolutely positioned here if we did complex logic, 
                                        but for simplicity in this grid system, we filter events for this slot */}
                                    {events.filter(e => {
                                        const startH = parseInt(e.startTime.split(':')[0]);
                                        return e.day === d && startH === h;
                                    }).map(ev => (
                                        <div 
                                            key={ev.id}
                                            onClick={() => deleteEvent(ev.id)}
                                            className="absolute inset-1 rounded-lg p-2 text-xs font-bold text-white shadow-lg cursor-pointer hover:scale-105 transition z-10 flex flex-col justify-center border-l-4"
                                            style={{ backgroundColor: `${getSubjectColor(ev.subjectId)}22`, borderColor: getSubjectColor(ev.subjectId) }}
                                        >
                                            <div className="truncate">{getSubjectName(ev.subjectId)}</div>
                                            <div className="opacity-70 truncate text-[10px]">{ev.type} {ev.room ? `• ${ev.room}` : ''}</div>
                                        </div>
                                    ))}
                                </div>
                            ))}
                        </div>
                    ))}
                </div>
            </div>

            {isModalOpen && (
                <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                     <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-md p-8 animate-fade-in">
                        <h3 className="text-xl font-bold text-white mb-6">Add Class to Schedule</h3>
                        <div className="space-y-4">
                            <div>
                                <label className="text-xs font-bold text-slate-500 uppercase block mb-1">Subject</label>
                                <select value={subjectId} onChange={e => setSubjectId(e.target.value)} className="w-full bg-slate-800 text-white p-3 rounded-lg outline-none border border-slate-700">
                                    {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                                </select>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-xs font-bold text-slate-500 uppercase block mb-1">Day</label>
                                    <select value={day} onChange={e => setDay(e.target.value as any)} className="w-full bg-slate-800 text-white p-3 rounded-lg outline-none border border-slate-700">
                                        {days.map(d => <option key={d} value={d}>{d}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className="text-xs font-bold text-slate-500 uppercase block mb-1">Type</label>
                                    <select value={type} onChange={e => setType(e.target.value as any)} className="w-full bg-slate-800 text-white p-3 rounded-lg outline-none border border-slate-700">
                                        <option value="LECTURE">Lecture</option>
                                        <option value="LAB">Lab / Practical</option>
                                        <option value="CLINIC">Clinical Posting</option>
                                    </select>
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-xs font-bold text-slate-500 uppercase block mb-1">Start Time</label>
                                    <input type="time" value={startTime} onChange={e => setStartTime(e.target.value)} className="w-full bg-slate-800 text-white p-3 rounded-lg outline-none border border-slate-700" />
                                </div>
                                <div>
                                    <label className="text-xs font-bold text-slate-500 uppercase block mb-1">End Time</label>
                                    <input type="time" value={endTime} onChange={e => setEndTime(e.target.value)} className="w-full bg-slate-800 text-white p-3 rounded-lg outline-none border border-slate-700" />
                                </div>
                            </div>
                             <div>
                                <label className="text-xs font-bold text-slate-500 uppercase block mb-1">Room / Location (Opt)</label>
                                <input type="text" value={room} onChange={e => setRoom(e.target.value)} className="w-full bg-slate-800 text-white p-3 rounded-lg outline-none border border-slate-700" placeholder="e.g. LT-1" />
                            </div>
                        </div>
                        <div className="flex gap-3 mt-8">
                             <button onClick={() => setIsModalOpen(false)} className="flex-1 py-3 bg-slate-800 text-slate-400 font-bold rounded-xl hover:bg-slate-700">Cancel</button>
                             <button onClick={handleAddEvent} className="flex-1 py-3 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-500 shadow-lg shadow-indigo-500/20">Add Class</button>
                        </div>
                     </div>
                </div>
            )}
        </div>
    );
};

export default Schedule;
