import React, { useState } from 'react';
import { FileItem } from '../types';
import { IconFolder, IconFile, IconPlus, IconPdf, IconTrash } from './Icons';

const FileManager: React.FC = () => {
    // Simulated File System State
    const [currentFolder, setCurrentFolder] = useState<string | null>(null); // null = root
    const [files, setFiles] = useState<FileItem[]>([
        { id: '1', name: 'Course Syllabus', type: 'FOLDER', parentId: null, dateAdded: new Date().toISOString() },
        { id: '2', name: 'Lecture Notes', type: 'FOLDER', parentId: null, dateAdded: new Date().toISOString() },
        { id: '3', name: 'Research.pdf', type: 'FILE', parentId: '2', size: '1.2 MB', dateAdded: new Date().toISOString() },
    ]);
    const [newFolderName, setNewFolderName] = useState('');
    const [isCreatingFolder, setIsCreatingFolder] = useState(false);

    const currentFiles = files.filter(f => f.parentId === currentFolder);
    
    // Helper to get Breadcrumbs
    const getBreadcrumbs = () => {
        const crumbs = [{ id: null, name: 'Home' }];
        let curr = currentFolder;
        const tempPath = [];
        while (curr) {
            const folder = files.find(f => f.id === curr);
            if (folder) {
                tempPath.unshift({ id: folder.id, name: folder.name });
                curr = folder.parentId;
            } else {
                break;
            }
        }
        return [...crumbs, ...tempPath];
    };

    const handleCreateFolder = () => {
        if (!newFolderName.trim()) return;
        const newFolder: FileItem = {
            id: Date.now().toString(),
            name: newFolderName,
            type: 'FOLDER',
            parentId: currentFolder,
            dateAdded: new Date().toISOString()
        };
        setFiles([...files, newFolder]);
        setNewFolderName('');
        setIsCreatingFolder(false);
    };

    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            const file = e.target.files[0];
            const newFile: FileItem = {
                id: Date.now().toString(),
                name: file.name,
                type: 'FILE',
                parentId: currentFolder,
                size: `${(file.size / 1024 / 1024).toFixed(2)} MB`,
                dateAdded: new Date().toISOString()
            };
            setFiles([...files, newFile]);
        }
    };

    const deleteItem = (id: string, e: React.MouseEvent) => {
        e.stopPropagation();
        // Simple recursive delete simulation (not perfect for deeply nested, but works for demo 1 level)
        setFiles(files.filter(f => f.id !== id && f.parentId !== id));
    };

    return (
        <div className="h-full flex flex-col animate-fade-in">
            <header className="mb-6 flex justify-between items-center">
                <div className="flex items-center space-x-2 text-slate-400 text-sm overflow-hidden">
                    {getBreadcrumbs().map((crumb, idx) => (
                        <div key={idx} className="flex items-center">
                            {idx > 0 && <span className="mx-2">/</span>}
                            <button 
                                onClick={() => setCurrentFolder(crumb.id as string | null)}
                                className="hover:text-white transition font-medium"
                            >
                                {crumb.name}
                            </button>
                        </div>
                    ))}
                </div>
                <div className="flex space-x-3">
                    {isCreatingFolder ? (
                        <div className="flex items-center bg-slate-800 rounded-lg p-1 border border-slate-700">
                            <input 
                                autoFocus
                                type="text"
                                placeholder="Folder Name"
                                value={newFolderName}
                                onChange={(e) => setNewFolderName(e.target.value)}
                                className="bg-transparent text-white px-2 py-1 text-sm outline-none w-32"
                                onKeyDown={(e) => e.key === 'Enter' && handleCreateFolder()}
                            />
                            <button onClick={handleCreateFolder} className="text-emerald-400 px-2 font-bold">✓</button>
                            <button onClick={() => setIsCreatingFolder(false)} className="text-red-400 px-2 font-bold">✕</button>
                        </div>
                    ) : (
                        <button 
                            onClick={() => setIsCreatingFolder(true)}
                            className="bg-slate-800 hover:bg-slate-700 text-slate-200 px-4 py-2 rounded-lg text-sm font-bold transition flex items-center border border-slate-700"
                        >
                            <IconPlus className="w-4 h-4 mr-2" /> New Folder
                        </button>
                    )}
                    <label className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-lg text-sm font-bold transition flex items-center cursor-pointer shadow-lg shadow-indigo-500/20">
                        <input type="file" className="hidden" accept=".pdf" onChange={handleFileUpload} />
                        <IconPdf className="w-4 h-4 mr-2" /> Upload PDF
                    </label>
                </div>
            </header>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl flex-1 p-6 overflow-y-auto">
                {currentFiles.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-slate-600">
                        <IconFolder className="w-20 h-20 mb-4 opacity-20" />
                        <p>This folder is empty</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
                        {currentFiles.map(item => (
                            <div 
                                key={item.id}
                                onClick={() => item.type === 'FOLDER' && setCurrentFolder(item.id)}
                                className="group relative bg-slate-800 hover:bg-slate-700/80 border border-slate-700 rounded-xl p-4 flex flex-col items-center text-center cursor-pointer transition hover:scale-105 hover:shadow-xl hover:shadow-black/50 aspect-square justify-center"
                            >
                                <div className="mb-4 text-slate-400 group-hover:text-white transition">
                                    {item.type === 'FOLDER' ? (
                                        <IconFolder className="w-16 h-16 text-indigo-400/80 group-hover:text-indigo-400" />
                                    ) : (
                                        <IconPdf className="w-16 h-16 text-red-400/80 group-hover:text-red-400" />
                                    )}
                                </div>
                                <span className="text-sm font-medium text-slate-200 truncate w-full px-2">
                                    {item.name}
                                </span>
                                {item.type === 'FILE' && (
                                    <span className="text-xs text-slate-500 mt-1">{item.size}</span>
                                )}
                                <button 
                                    onClick={(e) => deleteItem(item.id, e)}
                                    className="absolute top-2 right-2 p-1.5 rounded-full bg-slate-900 text-slate-500 hover:text-red-400 opacity-0 group-hover:opacity-100 transition"
                                >
                                    <IconTrash className="w-4 h-4" />
                                </button>
                            </div>
                        ))}
                    </div>
                )}
            </div>
            
            <div className="mt-4 p-4 bg-slate-800/50 rounded-xl border border-slate-800">
                <h4 className="text-xs font-bold text-slate-500 uppercase mb-2">Storage Info</h4>
                <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden">
                    <div className="bg-gradient-to-r from-indigo-500 to-purple-500 h-full w-[45%]"></div>
                </div>
                <div className="flex justify-between text-xs text-slate-400 mt-2">
                    <span>2.4 GB used</span>
                    <span>5 GB total (Free Plan)</span>
                </div>
            </div>
        </div>
    );
};

export default FileManager;
