import React, { useState, useEffect } from 'react';
import { Deck, Flashcard, Subject, StudySession } from '../types';
import { generateFlashcards } from '../services/gemini';
import { IconCards, IconPlus, IconTrash, IconLoading, IconEdit, IconCheck, IconBrain, IconBell } from './Icons';

interface FlashcardsProps {
    subjects: Subject[];
    onComplete: (session: StudySession) => void;
}

type StudyMode = 'REVIEW' | 'CRAM';

const Flashcards: React.FC<FlashcardsProps> = ({ subjects, onComplete }) => {
    const [decks, setDecks] = useState<Deck[]>([]);
    const [activeDeckId, setActiveDeckId] = useState<string | null>(null);
    const [studyMode, setStudyMode] = useState<StudyMode>('REVIEW');
    
    // Editor State
    const [isEditorOpen, setIsEditorOpen] = useState(false);
    const [editorDeck, setEditorDeck] = useState<Deck | null>(null); // Null means creating new
    
    // AI Gen State
    const [aiTopic, setAiTopic] = useState('');
    const [aiContext, setAiContext] = useState('');
    const [aiDifficulty, setAiDifficulty] = useState('Intermediate');
    const [aiCount, setAiCount] = useState(5);
    const [isGenerating, setIsGenerating] = useState(false);

    // Study State
    const [sessionQueue, setSessionQueue] = useState<Flashcard[]>([]);
    const [currentCardIndex, setCurrentCardIndex] = useState(0);
    const [isFlipped, setIsFlipped] = useState(false);

    // Initial Load
    useEffect(() => {
        const saved = localStorage.getItem('rise_flashcards');
        if (saved) {
            const parsed = JSON.parse(saved);
            // Migration check: Add SRS fields if missing
            const migrated = parsed.map((d: Deck) => ({
                ...d,
                cards: d.cards.map((c: any) => ({
                    ...c,
                    box: c.box || 0,
                    nextReview: c.nextReview || new Date().toISOString()
                }))
            }));
            setDecks(migrated);
        }
    }, []);

    // Save
    useEffect(() => {
        localStorage.setItem('rise_flashcards', JSON.stringify(decks));
    }, [decks]);

    // --- Helpers ---
    const getSubjectColor = (id?: string) => subjects.find(s => s.id === id)?.color || '#6366f1';
    
    const getDueCount = (deck: Deck) => {
        const now = new Date();
        return deck.cards.filter(c => new Date(c.nextReview) <= now).length;
    };

    const totalDue = decks.reduce((acc, d) => acc + getDueCount(d), 0);

    // --- Handlers: Editor ---
    
    const openEditor = (deck?: Deck) => {
        if (deck) {
            setEditorDeck(JSON.parse(JSON.stringify(deck))); // Deep copy
        } else {
            setEditorDeck({
                id: Date.now().toString(),
                title: '',
                subjectId: subjects[0]?.id || '',
                cards: []
            });
        }
        setAiTopic('');
        setIsEditorOpen(true);
    };

    const handleSaveDeck = () => {
        if (!editorDeck || !editorDeck.title) return;
        
        setDecks(prev => {
            const existing = prev.findIndex(d => d.id === editorDeck.id);
            if (existing >= 0) {
                const newDecks = [...prev];
                newDecks[existing] = editorDeck;
                return newDecks;
            }
            return [editorDeck, ...prev];
        });
        setIsEditorOpen(false);
    };

    const handleAiGenerate = async () => {
        if (!aiTopic) return;
        setIsGenerating(true);
        try {
            const generated = await generateFlashcards(aiTopic, aiCount, aiDifficulty, aiContext);
            const newCards: Flashcard[] = generated.map((c, i) => ({
                ...c,
                id: `card-${Date.now()}-${i}`,
                box: 0,
                nextReview: new Date().toISOString()
            }));
            
            if (editorDeck) {
                setEditorDeck({
                    ...editorDeck,
                    cards: [...editorDeck.cards, ...newCards],
                    title: editorDeck.title || aiTopic // Auto-title if empty
                });
            }
        } catch (e) {
            alert('Generation failed. Please try again.');
        } finally {
            setIsGenerating(false);
        }
    };

    const handleDeleteCard = (cardId: string) => {
        if (editorDeck) {
            setEditorDeck({
                ...editorDeck,
                cards: editorDeck.cards.filter(c => c.id !== cardId)
            });
        }
    };

    const handleAddEmptyCard = () => {
        if (editorDeck) {
            setEditorDeck({
                ...editorDeck,
                cards: [...editorDeck.cards, {
                    id: `manual-${Date.now()}`,
                    front: '',
                    back: '',
                    box: 0,
                    nextReview: new Date().toISOString()
                }]
            });
        }
    };

    const updateCardContent = (id: string, field: 'front'|'back', value: string) => {
        if (editorDeck) {
            setEditorDeck({
                ...editorDeck,
                cards: editorDeck.cards.map(c => c.id === id ? { ...c, [field]: value } : c)
            });
        }
    };

    const deleteDeck = (id: string, e: React.MouseEvent) => {
        e.stopPropagation();
        if(confirm('Delete this entire deck?')) setDecks(decks.filter(d => d.id !== id));
    };

    // --- Handlers: Study ---

    const startStudy = (deckId: string, mode: StudyMode) => {
        const deck = decks.find(d => d.id === deckId);
        if (!deck) return;

        setStudyMode(mode);
        const now = new Date();
        
        let queue: Flashcard[] = [];
        if (mode === 'REVIEW') {
            queue = deck.cards.filter(c => new Date(c.nextReview) <= now);
            if (queue.length === 0) {
                if (confirm('No cards due for review! Study all cards instead?')) {
                     queue = [...deck.cards]; // Cram mode fallback
                     setStudyMode('CRAM');
                } else {
                    return;
                }
            }
        } else {
            queue = [...deck.cards]; // Cram
        }

        // Shuffle queue
        queue = queue.sort(() => Math.random() - 0.5);

        setSessionQueue(queue);
        setActiveDeckId(deckId);
        setCurrentCardIndex(0);
        setIsFlipped(false);
    };

    const handleRateCard = (rating: 'AGAIN' | 'HARD' | 'GOOD' | 'EASY') => {
        if (!activeDeckId) return;
        
        const currentCard = sessionQueue[currentCardIndex];
        const now = new Date();
        
        // SRS Logic (Simplified Leitner/SuperMemo)
        let newBox = currentCard.box;
        let daysToAdd = 0;

        if (studyMode === 'CRAM') {
            // Cram mode doesn't affect SRS schedule significantly, just barely nudges
             daysToAdd = 0; 
        } else {
            switch (rating) {
                case 'AGAIN':
                    newBox = 0;
                    daysToAdd = 0.5; // Review tomorrow
                    break;
                case 'HARD':
                    newBox = Math.max(0, newBox - 1);
                    daysToAdd = 1;
                    break;
                case 'GOOD':
                    newBox = newBox + 1;
                    daysToAdd = newBox * 3; // 3, 6, 9...
                    break;
                case 'EASY':
                    newBox = newBox + 2;
                    daysToAdd = newBox * 7; // 14, 21...
                    break;
            }
        }

        const nextDate = new Date();
        nextDate.setDate(now.getDate() + Math.max(0.05, daysToAdd)); // Ensure at least a slight bump

        // Update Decks State
        setDecks(prev => prev.map(d => {
            if (d.id === activeDeckId) {
                return {
                    ...d,
                    lastStudied: now.toISOString(),
                    cards: d.cards.map(c => c.id === currentCard.id ? {
                        ...c,
                        box: newBox,
                        nextReview: nextDate.toISOString(),
                        lastReviewed: now.toISOString()
                    } : c)
                };
            }
            return d;
        }));

        // Move Next
        if (currentCardIndex < sessionQueue.length - 1) {
            setIsFlipped(false);
            setTimeout(() => setCurrentCardIndex(c => c + 1), 150);
        } else {
            // Finish
            const deck = decks.find(d => d.id === activeDeckId);
            onComplete({
                date: new Date().toISOString(),
                durationMinutes: Math.ceil(sessionQueue.length * 0.5),
                topic: `Studied ${deck?.title || 'Flashcards'}`,
                type: 'FLASHCARDS',
                subjectId: deck?.subjectId
            });
            setActiveDeckId(null);
        }
    };


    // --- RENDER: Study Mode ---
    if (activeDeckId && sessionQueue.length > 0) {
        const card = sessionQueue[currentCardIndex];
        const progress = ((currentCardIndex + 1) / sessionQueue.length) * 100;

        return (
            <div className="h-full flex flex-col items-center justify-center max-w-3xl mx-auto animate-fade-in relative px-4">
                <button 
                    onClick={() => setActiveDeckId(null)}
                    className="absolute top-0 left-0 text-slate-400 hover:text-white font-bold flex items-center"
                >
                    <span className="mr-2">←</span> Exit Study
                </button>

                {/* Progress */}
                <div className="w-full mb-8 mt-8">
                    <div className="flex justify-between text-sm text-slate-400 mb-2 font-bold uppercase tracking-wider">
                        <span>{studyMode === 'REVIEW' ? 'Spaced Repetition' : 'Cram Mode'}</span>
                        <span>{currentCardIndex + 1} / {sessionQueue.length}</span>
                    </div>
                    <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all duration-300" style={{ width: `${progress}%` }}></div>
                    </div>
                </div>

                {/* Card */}
                <div 
                    className="w-full aspect-[16/10] perspective-1000 mb-8 cursor-pointer group" 
                    onClick={() => setIsFlipped(!isFlipped)}
                >
                    <div className={`relative w-full h-full transition-transform duration-500 transform-style-3d ${isFlipped ? 'rotate-y-180' : ''}`}>
                        {/* Front */}
                        <div className="absolute inset-0 backface-hidden bg-slate-800 border-2 border-slate-700 rounded-3xl flex flex-col items-center justify-center p-8 text-center shadow-2xl group-hover:border-indigo-500/50 transition">
                            <span className="absolute top-6 text-xs font-bold text-slate-500 uppercase tracking-widest">Question</span>
                            <h3 className="text-2xl md:text-4xl font-bold text-white leading-snug">{card.front}</h3>
                            <p className="absolute bottom-6 text-xs font-bold text-indigo-400 opacity-0 group-hover:opacity-100 transition">Click to Flip</p>
                        </div>
                        {/* Back */}
                        <div className="absolute inset-0 backface-hidden rotate-y-180 bg-slate-900 border-2 border-indigo-500/30 rounded-3xl flex flex-col items-center justify-center p-8 text-center shadow-2xl">
                             <span className="absolute top-6 text-xs font-bold text-indigo-400 uppercase tracking-widest">Answer</span>
                             <h3 className="text-xl md:text-2xl font-medium text-slate-200 leading-relaxed">{card.back}</h3>
                        </div>
                    </div>
                </div>

                {/* SRS Controls */}
                {isFlipped ? (
                    <div className="grid grid-cols-4 gap-3 w-full">
                        <button onClick={(e) => {e.stopPropagation(); handleRateCard('AGAIN');}} className="py-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 font-bold hover:bg-red-500 hover:text-white transition">
                            Again<div className="text-[10px] opacity-70 mt-1">1m</div>
                        </button>
                        <button onClick={(e) => {e.stopPropagation(); handleRateCard('HARD');}} className="py-4 rounded-xl bg-orange-500/10 border border-orange-500/30 text-orange-400 font-bold hover:bg-orange-500 hover:text-white transition">
                            Hard<div className="text-[10px] opacity-70 mt-1">2d</div>
                        </button>
                        <button onClick={(e) => {e.stopPropagation(); handleRateCard('GOOD');}} className="py-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-bold hover:bg-emerald-500 hover:text-white transition">
                            Good<div className="text-[10px] opacity-70 mt-1">3d+</div>
                        </button>
                        <button onClick={(e) => {e.stopPropagation(); handleRateCard('EASY');}} className="py-4 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-400 font-bold hover:bg-blue-500 hover:text-white transition">
                            Easy<div className="text-[10px] opacity-70 mt-1">7d+</div>
                        </button>
                    </div>
                ) : (
                    <button 
                        onClick={() => setIsFlipped(true)}
                        className="w-full py-4 bg-slate-800 border border-slate-700 text-white font-bold rounded-xl hover:bg-slate-700 transition"
                    >
                        Show Answer
                    </button>
                )}
            </div>
        );
    }

    // --- RENDER: Dashboard ---
    return (
        <div className="h-full flex flex-col animate-fade-in relative">
            <header className="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 gap-4">
                <div>
                    <h2 className="text-3xl font-black text-white">Flashcards Pro</h2>
                    <p className="text-slate-400">Advanced Spaced Repetition System (SRS)</p>
                </div>
                
                {/* Visual Notification */}
                {totalDue > 0 && (
                    <div className="bg-orange-500/10 border border-orange-500/30 px-4 py-2 rounded-xl flex items-center animate-pulse">
                        <IconBell className="w-5 h-5 text-orange-400 mr-2" />
                        <span className="text-orange-300 font-bold text-sm">{totalDue} Cards Due for Review!</span>
                    </div>
                )}

                <button 
                    onClick={() => openEditor()}
                    className="bg-indigo-600 hover:bg-indigo-500 text-white px-6 py-3 rounded-xl font-bold shadow-lg shadow-indigo-500/20 flex items-center"
                >
                    <IconPlus className="w-5 h-5 mr-2" /> Create Deck
                </button>
            </header>

            {/* Deck Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pb-20 overflow-y-auto">
                {decks.map(deck => {
                    const sub = subjects.find(s => s.id === deck.subjectId);
                    const dueCount = getDueCount(deck);
                    
                    return (
                        <div 
                            key={deck.id}
                            className="bg-slate-900 border border-slate-800 rounded-2xl p-6 relative group hover:border-indigo-500/50 transition-all hover:-translate-y-1 shadow-lg"
                        >
                             <div className="absolute top-0 left-0 w-full h-1 rounded-t-2xl" style={{ backgroundColor: sub?.color || '#6366f1' }}></div>
                             
                             <div className="flex justify-between items-start mb-4">
                                <div className="p-3 bg-slate-800 rounded-xl">
                                    <IconCards className="w-6 h-6 text-indigo-400" />
                                </div>
                                <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition">
                                    <button onClick={() => openEditor(deck)} className="p-2 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white" title="Edit Deck">
                                        <IconEdit className="w-4 h-4" />
                                    </button>
                                    <button onClick={(e) => deleteDeck(deck.id, e)} className="p-2 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-red-400" title="Delete Deck">
                                        <IconTrash className="w-4 h-4" />
                                    </button>
                                </div>
                             </div>

                             <h3 className="text-xl font-bold text-white mb-1 truncate">{deck.title}</h3>
                             <p className="text-xs text-slate-500 font-bold uppercase tracking-wider mb-6">{deck.cards.length} Cards • {sub?.name || 'General'}</p>

                             <div className="flex gap-3">
                                {dueCount > 0 ? (
                                    <button 
                                        onClick={() => startStudy(deck.id, 'REVIEW')}
                                        className="flex-1 bg-orange-600 hover:bg-orange-500 text-white py-2 rounded-lg font-bold text-sm shadow-lg shadow-orange-600/20 transition flex items-center justify-center"
                                    >
                                        Review ({dueCount})
                                    </button>
                                ) : (
                                    <button 
                                        onClick={() => startStudy(deck.id, 'REVIEW')}
                                        className="flex-1 bg-slate-800 text-slate-500 py-2 rounded-lg font-bold text-sm cursor-not-allowed border border-slate-700"
                                        disabled
                                    >
                                        All Caught Up
                                    </button>
                                )}
                                <button 
                                    onClick={() => startStudy(deck.id, 'CRAM')}
                                    className="px-4 bg-slate-800 hover:bg-slate-700 text-white py-2 rounded-lg font-bold text-sm border border-slate-700 transition"
                                    title="Study all cards without affecting SRS score"
                                >
                                    Cram
                                </button>
                             </div>
                        </div>
                    );
                })}
                
                {decks.length === 0 && (
                     <div className="col-span-full py-20 text-center opacity-50">
                        <IconCards className="w-16 h-16 mx-auto mb-4 text-slate-600" />
                        <p className="text-slate-400 text-lg">No flashcard decks found.</p>
                     </div>
                )}
            </div>

            {/* --- EDITOR MODAL --- */}
            {isEditorOpen && editorDeck && (
                <div className="fixed inset-0 bg-black/90 backdrop-blur-md z-50 flex items-center justify-center p-4">
                    <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-4xl h-[90vh] flex flex-col animate-fade-in shadow-2xl">
                        {/* Header */}
                        <div className="p-6 border-b border-slate-800 flex justify-between items-center bg-slate-900 rounded-t-2xl">
                            <div>
                                <h3 className="text-xl font-bold text-white">Deck Editor</h3>
                                <p className="text-xs text-slate-500 uppercase tracking-widest font-bold">Ultra Advanced Mode</p>
                            </div>
                            <div className="flex gap-3">
                                <button onClick={() => setIsEditorOpen(false)} className="px-4 py-2 text-slate-400 hover:text-white font-bold">Cancel</button>
                                <button onClick={handleSaveDeck} className="px-6 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg shadow-lg shadow-emerald-500/20">Save Deck</button>
                            </div>
                        </div>

                        <div className="flex-1 overflow-hidden flex flex-col md:flex-row">
                            {/* Left: Metadata & AI */}
                            <div className="w-full md:w-1/3 border-r border-slate-800 p-6 overflow-y-auto bg-slate-900/50">
                                <div className="space-y-6">
                                    {/* Basics */}
                                    <div>
                                        <label className="text-xs font-bold text-slate-500 uppercase block mb-1">Deck Title</label>
                                        <input 
                                            value={editorDeck.title} 
                                            onChange={e => setEditorDeck({...editorDeck, title: e.target.value})} 
                                            className="w-full bg-slate-800 border border-slate-700 p-3 rounded-xl text-white outline-none focus:border-indigo-500"
                                            placeholder="e.g. Pharmacology"
                                        />
                                    </div>
                                    <div>
                                        <label className="text-xs font-bold text-slate-500 uppercase block mb-1">Subject</label>
                                        <select 
                                            value={editorDeck.subjectId} 
                                            onChange={e => setEditorDeck({...editorDeck, subjectId: e.target.value})} 
                                            className="w-full bg-slate-800 border border-slate-700 p-3 rounded-xl text-white outline-none"
                                        >
                                            {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                                        </select>
                                    </div>

                                    {/* AI Generator */}
                                    <div className="bg-indigo-500/5 border border-indigo-500/20 p-4 rounded-xl">
                                        <div className="flex items-center mb-4 text-indigo-400">
                                            <IconBrain className="w-5 h-5 mr-2" />
                                            <span className="font-bold text-sm">AI Card Generator</span>
                                        </div>
                                        <div className="space-y-3">
                                            <input 
                                                value={aiTopic} 
                                                onChange={e => setAiTopic(e.target.value)} 
                                                className="w-full bg-slate-900 border border-slate-700 p-2 rounded-lg text-white text-sm"
                                                placeholder="Topic (e.g. Krebs Cycle)"
                                            />
                                            <textarea 
                                                value={aiContext}
                                                onChange={e => setAiContext(e.target.value)}
                                                className="w-full bg-slate-900 border border-slate-700 p-2 rounded-lg text-white text-sm h-20 resize-none"
                                                placeholder="Context (e.g. Focus on enzymes and ATP yield)"
                                            />
                                            <div className="flex gap-2">
                                                <select 
                                                    value={aiDifficulty} 
                                                    onChange={e => setAiDifficulty(e.target.value)} 
                                                    className="bg-slate-900 border border-slate-700 p-2 rounded-lg text-white text-xs flex-1"
                                                >
                                                    <option>Beginner</option>
                                                    <option>Intermediate</option>
                                                    <option>Advanced</option>
                                                    <option>Medical/Pro</option>
                                                </select>
                                                <input 
                                                    type="number" 
                                                    value={aiCount} 
                                                    onChange={e => setAiCount(parseInt(e.target.value))} 
                                                    className="bg-slate-900 border border-slate-700 p-2 rounded-lg text-white text-xs w-16 text-center"
                                                    min={1} max={20}
                                                />
                                            </div>
                                            <button 
                                                onClick={handleAiGenerate} 
                                                disabled={isGenerating || !aiTopic}
                                                className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold py-2 rounded-lg text-xs transition flex justify-center items-center"
                                            >
                                                {isGenerating ? <IconLoading className="w-4 h-4" /> : 'Generate Cards'}
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Right: Manual Card List */}
                            <div className="flex-1 p-6 overflow-y-auto bg-slate-950">
                                <div className="flex justify-between items-center mb-4">
                                    <h4 className="font-bold text-slate-400 text-sm uppercase">Cards ({editorDeck.cards.length})</h4>
                                    <button onClick={handleAddEmptyCard} className="text-xs font-bold text-indigo-400 hover:text-white flex items-center">
                                        <IconPlus className="w-4 h-4 mr-1" /> Add Manual Card
                                    </button>
                                </div>
                                
                                <div className="space-y-4">
                                    {editorDeck.cards.map((card, idx) => (
                                        <div key={card.id} className="bg-slate-900 border border-slate-800 p-4 rounded-xl group hover:border-slate-700 transition">
                                            <div className="flex justify-between mb-2">
                                                <span className="text-xs font-bold text-slate-600">#{idx + 1}</span>
                                                <button onClick={() => handleDeleteCard(card.id)} className="text-slate-600 hover:text-red-400">
                                                    <IconTrash className="w-4 h-4" />
                                                </button>
                                            </div>
                                            <div className="grid gap-3">
                                                <input 
                                                    value={card.front} 
                                                    onChange={e => updateCardContent(card.id, 'front', e.target.value)}
                                                    className="bg-slate-950 border border-slate-800 p-3 rounded-lg text-white text-sm font-medium focus:border-indigo-500 outline-none"
                                                    placeholder="Front (Question)"
                                                />
                                                <textarea 
                                                    value={card.back} 
                                                    onChange={e => updateCardContent(card.id, 'back', e.target.value)}
                                                    className="bg-slate-950 border border-slate-800 p-3 rounded-lg text-slate-300 text-sm focus:border-indigo-500 outline-none resize-none h-20"
                                                    placeholder="Back (Answer)"
                                                />
                                            </div>
                                        </div>
                                    ))}
                                    {editorDeck.cards.length === 0 && (
                                        <div className="text-center py-20 text-slate-600">
                                            Use the AI Generator or add cards manually.
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Flashcards;
