import React, { useState, useEffect } from 'react';
import { Task } from '../types';
import { IconTask, IconTrash, IconCheck, IconPlus } from './Icons';

const TaskManager: React.FC = () => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [filter, setFilter] = useState<'ALL' | 'HIGH' | 'MEDIUM' | 'LOW'>('ALL');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState<'HIGH' | 'MEDIUM' | 'LOW'>('MEDIUM');
  const [newTaskDueDate, setNewTaskDueDate] = useState('');

  // Load from local storage on mount
  useEffect(() => {
    const saved = localStorage.getItem('rise_tasks');
    if (saved) setTasks(JSON.parse(saved));
  }, []);

  // Save to local storage on change
  useEffect(() => {
    localStorage.setItem('rise_tasks', JSON.stringify(tasks));
  }, [tasks]);

  const addTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;

    const newTask: Task = {
        id: Date.now().toString(),
        title: newTaskTitle,
        priority: newTaskPriority,
        completed: false,
        dueDate: newTaskDueDate || undefined,
        tags: []
    };

    setTasks([newTask, ...tasks]);
    setNewTaskTitle('');
    setNewTaskDueDate('');
  };

  const toggleTask = (id: string) => {
    setTasks(tasks.map(t => t.id === id ? { ...t, completed: !t.completed } : t));
  };

  const deleteTask = (id: string) => {
    setTasks(tasks.filter(t => t.id !== id));
  };

  const filteredTasks = tasks.filter(t => {
      if (filter === 'ALL') return true;
      return t.priority === filter;
  });

  const getPriorityBadgeClass = (p: string) => {
      switch(p) {
          case 'HIGH': return 'text-red-400 bg-red-500/10 border border-red-500/20';
          case 'MEDIUM': return 'text-amber-400 bg-amber-500/10 border border-amber-500/20';
          case 'LOW': return 'text-emerald-400 bg-emerald-500/10 border border-emerald-500/20';
          default: return 'text-slate-400 border-slate-700';
      }
  };

  const getPriorityButtonClass = (p: string, selected: boolean) => {
      if (!selected) return 'bg-slate-900 border-slate-700 text-slate-500 hover:text-white border';
      switch(p) {
          case 'HIGH': return 'bg-red-600 text-white shadow-lg shadow-red-500/20 border-red-500 border';
          case 'MEDIUM': return 'bg-amber-500 text-white shadow-lg shadow-amber-500/20 border-amber-400 border';
          case 'LOW': return 'bg-emerald-600 text-white shadow-lg shadow-emerald-500/20 border-emerald-500 border';
          default: return 'bg-indigo-600 text-white';
      }
  };

  return (
    <div className="h-full max-w-6xl mx-auto flex flex-col md:flex-row gap-8 animate-fade-in">
      {/* Left Column: Input and Stats */}
      <div className="w-full md:w-1/3 space-y-6">
        <div className="bg-slate-800 p-6 rounded-2xl border border-slate-700 shadow-xl">
           <h2 className="text-xl font-bold text-white mb-6 flex items-center">
             <IconTask className="w-6 h-6 mr-2 text-indigo-500" />
             Create Task
           </h2>
           <form onSubmit={addTask} className="space-y-4">
              <div>
                <label className="text-xs text-slate-500 font-bold uppercase ml-1 mb-1 block">Task Name</label>
                <input 
                    type="text" 
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    placeholder="E.g. Submit Research Paper"
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs text-slate-500 font-bold uppercase ml-1 mb-1 block">Due Date</label>
                    <input 
                        type="date" 
                        value={newTaskDueDate}
                        onChange={(e) => setNewTaskDueDate(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-slate-500 font-bold uppercase ml-1 mb-1 block">Priority</label>
                    <div className="flex bg-slate-900 rounded-xl p-1 border border-slate-700 space-x-1">
                        {(['HIGH', 'MED', 'LOW'] as const).map(p => {
                            const fullP = p === 'MED' ? 'MEDIUM' : p;
                            return (
                                <button
                                    key={p}
                                    type="button"
                                    onClick={() => setNewTaskPriority(fullP as any)}
                                    className={`flex-1 py-1.5 text-[10px] font-bold rounded-lg transition ${getPriorityButtonClass(fullP, newTaskPriority === fullP)}`}
                                >
                                    {p}
                                </button>
                            )
                        })}
                    </div>
                  </div>
              </div>

              <button 
                type="submit"
                className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3.5 rounded-xl transition shadow-lg shadow-indigo-500/20 flex items-center justify-center mt-2"
              >
                <IconPlus className="w-5 h-5 mr-2" /> Add to List
              </button>
           </form>
        </div>

        <div className="bg-gradient-to-br from-slate-800 to-slate-900 p-6 rounded-2xl border border-slate-700">
             <div className="flex justify-between items-end mb-4">
                 <div>
                    <p className="text-slate-400 text-xs font-bold uppercase">Productivity Score</p>
                    <p className="text-3xl font-black text-white mt-1">
                        {tasks.length > 0 ? Math.round((tasks.filter(t => t.completed).length / tasks.length) * 100) : 0}%
                    </p>
                 </div>
                 <div className="w-12 h-12 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-400">
                    <IconCheck className="w-6 h-6" />
                 </div>
             </div>
             <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                 <div 
                    className="bg-emerald-500 h-full transition-all duration-500"
                    style={{ width: `${tasks.length ? (tasks.filter(t => t.completed).length / tasks.length) * 100 : 0}%` }}
                 ></div>
             </div>
        </div>
      </div>

      {/* Right Column: Task List */}
      <div className="flex-1 bg-slate-800 rounded-2xl border border-slate-700 flex flex-col overflow-hidden shadow-xl min-h-[500px]">
         <div className="p-5 border-b border-slate-700 flex justify-between items-center">
            <h3 className="font-bold text-white text-lg">My Tasks</h3>
            <div className="flex bg-slate-900 rounded-lg p-1 border border-slate-700">
                {(['ALL', 'HIGH', 'MEDIUM', 'LOW'] as const).map(f => (
                    <button
                        key={f}
                        onClick={() => setFilter(f)}
                        className={`px-3 py-1 rounded-md text-xs font-bold transition whitespace-nowrap ${filter === f ? 'bg-slate-700 text-white shadow' : 'text-slate-500 hover:text-slate-300'}`}
                    >
                        {f}
                    </button>
                ))}
            </div>
         </div>
         
         <div className="flex-1 overflow-y-auto p-4 space-y-3">
             {filteredTasks.length === 0 ? (
                 <div className="h-full flex flex-col items-center justify-center text-slate-500 opacity-50 pb-20">
                    <div className="bg-slate-900 p-6 rounded-full mb-4">
                        <IconTask className="w-10 h-10" />
                    </div>
                    <p className="font-medium">No tasks found.</p>
                 </div>
             ) : (
                 filteredTasks.map(task => (
                     <div key={task.id} className={`group flex items-center p-4 rounded-xl border transition-all duration-200 ${task.completed ? 'bg-slate-900/30 border-slate-800 opacity-50' : 'bg-slate-900 border-slate-700 hover:border-indigo-500/50 hover:shadow-md'}`}>
                         <button 
                            onClick={() => toggleTask(task.id)}
                            className={`w-6 h-6 rounded-full border-2 flex items-center justify-center mr-4 transition flex-shrink-0 ${task.completed ? 'bg-emerald-500 border-emerald-500' : 'border-slate-600 hover:border-indigo-400 bg-slate-800'}`}
                         >
                            {task.completed && <IconCheck className="w-3.5 h-3.5 text-white" />}
                         </button>
                         
                         <div className="flex-1 min-w-0 mr-4">
                             <p className={`font-medium truncate ${task.completed ? 'text-slate-500 line-through' : 'text-white'}`}>
                                 {task.title}
                             </p>
                             {task.dueDate && (
                                 <p className="text-xs text-slate-500 mt-1 flex items-center">
                                     <span className="w-1.5 h-1.5 rounded-full bg-slate-600 mr-2"></span>
                                     Due: {new Date(task.dueDate).toLocaleDateString()}
                                 </p>
                             )}
                         </div>

                         <div className="flex items-center space-x-3">
                            <span className={`text-[10px] font-bold px-2 py-1 rounded border min-w-[60px] text-center ${getPriorityBadgeClass(task.priority)}`}>
                                {task.priority}
                            </span>
                            <button 
                                onClick={() => deleteTask(task.id)}
                                className="text-slate-600 hover:text-red-400 opacity-0 group-hover:opacity-100 transition p-2 hover:bg-slate-800 rounded-lg"
                            >
                                <IconTrash className="w-5 h-5" />
                            </button>
                         </div>
                     </div>
                 ))
             )}
         </div>
      </div>
    </div>
  );
};

export default TaskManager;