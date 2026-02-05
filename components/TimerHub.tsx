import React, { useState, useEffect, useRef } from 'react';
import { StudySession, Subject } from '../types';
import { IconTask } from './Icons';

interface TimerHubProps {
  subjects: Subject[]; // Received from Parent
  onComplete: (session: StudySession) => void;
}

const TimerHub: React.FC<TimerHubProps> = ({ subjects, onComplete }) => {
  const [mode, setMode] = useState<'POMODORO' | 'FLOW'>('POMODORO');
  
  // Pomodoro State
  const [pomoStatus, setPomoStatus] = useState<'IDLE' | 'RUNNING' | 'PAUSED'>('IDLE');
  const [pomoType, setPomoType] = useState<'FOCUS' | 'SHORT_BREAK' | 'LONG_BREAK'>('FOCUS');
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [config, setConfig] = useState({ focus: 25, short: 5, long: 15 });
  const [cycles, setCycles] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Subject Selection
  const [selectedSubjectId, setSelectedSubjectId] = useState('');

  // Flow State
  const [flowStatus, setFlowStatus] = useState<'IDLE' | 'RUNNING' | 'PAUSED'>('IDLE');
  const [flowTime, setFlowTime] = useState(0);
  const [laps, setLaps] = useState<number[]>([]);

  const intervalRef = useRef<number | null>(null);

  // Initialize selected subject based on props
  useEffect(() => {
    if (subjects.length > 0 && !selectedSubjectId) {
        setSelectedSubjectId(subjects[0].id);
    }
  }, [subjects, selectedSubjectId]);

  // --- Pomodoro Logic ---
  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const getProgress = () => {
    const total = pomoType === 'FOCUS' ? config.focus * 60 
                : pomoType === 'SHORT_BREAK' ? config.short * 60 
                : config.long * 60;
    return ((total - timeLeft) / total) * 100;
  };

  const togglePomo = () => {
    if (pomoStatus === 'RUNNING') {
      setPomoStatus('PAUSED');
      if (intervalRef.current) clearInterval(intervalRef.current);
    } else {
      setPomoStatus('RUNNING');
      intervalRef.current = window.setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            handlePomoComplete();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
  };

  const handlePomoComplete = () => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    setPomoStatus('IDLE');
    
    if (soundEnabled) {
        // Simulated beep
        const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
        const osc = ctx.createOscillator();
        osc.connect(ctx.destination);
        osc.frequency.value = 440;
        osc.start();
        osc.stop(ctx.currentTime + 0.5);
    }

    if (pomoType === 'FOCUS') {
      const newCycles = cycles + 1;
      setCycles(newCycles);
      
      const sub = subjects.find(s => s.id === selectedSubjectId);
      
      onComplete({
        date: new Date().toISOString(),
        durationMinutes: config.focus,
        topic: sub ? sub.name : 'Focus Session',
        type: 'FOCUS',
        subjectId: selectedSubjectId
      });
      
      if (newCycles % 4 === 0) {
        setPomoType('LONG_BREAK');
        setTimeLeft(config.long * 60);
      } else {
        setPomoType('SHORT_BREAK');
        setTimeLeft(config.short * 60);
      }
    } else {
      setPomoType('FOCUS');
      setTimeLeft(config.focus * 60);
    }
  };

  const resetPomo = () => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    setPomoStatus('IDLE');
    setPomoType('FOCUS');
    setTimeLeft(config.focus * 60);
    setCycles(0);
  };

  // --- Flow Logic ---
  const toggleFlow = () => {
    if (flowStatus === 'RUNNING') {
      setFlowStatus('PAUSED');
      if (intervalRef.current) clearInterval(intervalRef.current);
    } else {
      setFlowStatus('RUNNING');
      intervalRef.current = window.setInterval(() => {
        setFlowTime(t => t + 1);
      }, 1000);
    }
  };

  const lapFlow = () => {
    setLaps(prev => [flowTime, ...prev]);
  };

  const stopFlow = () => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    setFlowStatus('IDLE');
    if (flowTime > 60) {
        const sub = subjects.find(s => s.id === selectedSubjectId);
        onComplete({
            date: new Date().toISOString(),
            durationMinutes: Math.floor(flowTime / 60),
            topic: sub ? sub.name : 'Flow State',
            type: 'FOCUS',
            subjectId: selectedSubjectId
        });
    }
    setFlowTime(0);
    setLaps([]);
  };

  // Cleanup
  useEffect(() => {
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); }
  }, []);

  return (
    <div className="h-full max-w-4xl mx-auto flex flex-col animate-fade-in">
      <div className="flex justify-between items-center mb-8">
        <div className="flex space-x-4">
            <button 
            onClick={() => { if(pomoStatus==='IDLE') setMode('POMODORO'); }}
            className={`px-6 py-2 rounded-full font-bold transition ${mode === 'POMODORO' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/30' : 'bg-slate-800 text-slate-400 hover:text-white'}`}
            >
            Pomodoro Focus
            </button>
            <button 
            onClick={() => { if(flowStatus==='IDLE') setMode('FLOW'); }}
            className={`px-6 py-2 rounded-full font-bold transition ${mode === 'FLOW' ? 'bg-cyan-600 text-white shadow-lg shadow-cyan-500/30' : 'bg-slate-800 text-slate-400 hover:text-white'}`}
            >
            Free Flow
            </button>
        </div>
        <button 
            onClick={() => setSoundEnabled(!soundEnabled)}
            className={`p-2 rounded-full transition ${soundEnabled ? 'text-indigo-400 bg-indigo-400/10' : 'text-slate-600 bg-slate-800'}`}
            title="Toggle Sound"
        >
            {soundEnabled ? (
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" /></svg>
            ) : (
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15zM17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" /></svg>
            )}
        </button>
      </div>

      <div className="mb-8 max-w-md mx-auto w-full">
         <div className="relative group">
            <IconTask className="absolute left-3 top-3 w-5 h-5 text-slate-500 group-focus-within:text-indigo-400 transition" />
            <select 
                value={selectedSubjectId}
                onChange={(e) => setSelectedSubjectId(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl py-2.5 pl-10 pr-4 text-white focus:ring-2 focus:ring-indigo-500 focus:outline-none transition appearance-none"
            >
                {subjects.length === 0 && <option value="">Default Subject</option>}
                {subjects.map(s => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                ))}
            </select>
            <div className="absolute right-3 top-3 pointer-events-none">
                <svg className="w-4 h-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
            </div>
         </div>
         {subjects.length === 0 && <p className="text-center text-xs text-slate-500 mt-2">Go to Tracker to customize subjects</p>}
      </div>

      {mode === 'POMODORO' ? (
        <div className="flex-1 flex flex-col items-center justify-center">
          <div className="relative w-80 h-80 mb-8">
             {/* Ring - Fixed Alignment with viewBox */}
             <svg className="w-full h-full transform -rotate-90" viewBox="0 0 320 320">
                <circle cx="160" cy="160" r="140" stroke="#1e293b" strokeWidth="12" fill="none" />
                <circle 
                    cx="160" cy="160" r="140" 
                    stroke={pomoType === 'FOCUS' ? '#4f46e5' : '#10b981'} 
                    strokeWidth="12" fill="none" 
                    strokeDasharray={2 * Math.PI * 140}
                    strokeDashoffset={2 * Math.PI * 140 * (1 - getProgress() / 100)}
                    className="transition-all duration-1000 ease-linear"
                    strokeLinecap="round"
                />
             </svg>
             <div className="absolute top-0 left-0 w-full h-full flex flex-col items-center justify-center pointer-events-none">
                <span className={`text-xl font-bold uppercase tracking-widest mb-4 ${pomoType === 'FOCUS' ? 'text-indigo-400' : 'text-emerald-400'}`}>
                    {pomoType.replace('_', ' ')}
                </span>
                <span className="text-7xl font-black text-white font-mono tracking-tighter">{formatTime(timeLeft)}</span>
                <span className="text-slate-500 mt-4 font-medium tracking-wide">CYCLE {cycles + 1}</span>
             </div>
          </div>

          <div className="flex space-x-6">
             <button onClick={togglePomo} className="w-20 h-20 rounded-full bg-white text-slate-900 font-bold flex items-center justify-center hover:scale-105 transition shadow-[0_0_30px_rgba(255,255,255,0.3)]">
                {pomoStatus === 'RUNNING' ? (
                    <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 24 24"><path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z" /></svg>
                ) : (
                    <svg className="w-8 h-8 ml-1" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
                )}
             </button>
             <button onClick={resetPomo} className="w-20 h-20 rounded-full bg-slate-800 text-white font-bold flex items-center justify-center hover:bg-slate-700 transition border border-slate-700 hover:border-slate-600">
                <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
             </button>
          </div>

          <div className="mt-12 bg-slate-900/80 backdrop-blur-sm p-6 rounded-2xl border border-slate-800 w-full max-w-lg">
             <h3 className="text-sm text-slate-400 font-bold uppercase mb-4 tracking-wider">Timer Configuration</h3>
             <div className="grid grid-cols-3 gap-4">
                {[['Focus', 'focus'], ['Short Break', 'short'], ['Long Break', 'long']].map(([label, key]) => (
                    <div key={key}>
                        <label className="text-xs text-slate-500 block mb-2 font-medium">{label} (m)</label>
                        <input 
                            type="number" 
                            disabled={pomoStatus !== 'IDLE'}
                            value={config[key as keyof typeof config]}
                            onChange={(e) => setConfig({...config, [key]: parseInt(e.target.value) || 1})}
                            className="w-full bg-slate-800 text-white rounded-lg p-3 text-center focus:ring-2 focus:ring-indigo-500 outline-none border border-slate-700 font-mono font-bold"
                        />
                    </div>
                ))}
             </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center">
           <div className="text-8xl font-black text-cyan-400 font-mono mb-12 tracking-tighter drop-shadow-[0_0_15px_rgba(34,211,238,0.3)]">
              {formatTime(flowTime)}
           </div>
           
           <div className="flex space-x-6 mb-12">
             <button onClick={toggleFlow} className="px-10 py-4 bg-cyan-600 hover:bg-cyan-500 text-white rounded-2xl font-bold text-xl transition shadow-lg shadow-cyan-500/20">
                {flowStatus === 'RUNNING' ? 'PAUSE' : 'START FLOW'}
             </button>
             {flowStatus === 'RUNNING' && (
                <button onClick={lapFlow} className="px-10 py-4 bg-slate-800 hover:bg-slate-700 text-white rounded-2xl font-bold text-xl transition border border-slate-700">
                    LAP
                </button>
             )}
             <button onClick={stopFlow} className="px-10 py-4 bg-red-900/50 hover:bg-red-900 text-red-200 rounded-2xl font-bold text-xl transition border border-red-900">
                FINISH
             </button>
           </div>

           {laps.length > 0 && (
               <div className="w-full max-w-lg bg-slate-900/50 rounded-2xl p-6 border border-slate-800 max-h-60 overflow-y-auto">
                   <h3 className="text-sm font-bold text-slate-500 uppercase mb-4">Lap History</h3>
                   {laps.map((lap, i) => (
                       <div key={i} className="flex justify-between py-2 border-b border-slate-800 last:border-0 text-slate-300 font-mono">
                           <span>Lap {laps.length - i}</span>
                           <span>{formatTime(lap)}</span>
                       </div>
                   ))}
               </div>
           )}
        </div>
      )}
    </div>
  );
};

export default TimerHub;
