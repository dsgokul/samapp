import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { researchTopic, solveComplexProblem } from '../services/gemini';
import { StudySession, SearchResult } from '../types';
import { IconLoading } from './Icons';

interface ResearchProps {
  onComplete: (session: StudySession) => void;
}

const ResearchAssistant: React.FC<ResearchProps> = ({ onComplete }) => {
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState<'search' | 'solve'>('search');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<SearchResult | null>(null);
  const [solution, setSolution] = useState<string | null>(null);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setResult(null);
    setSolution(null);

    try {
      if (mode === 'search') {
        const res = await researchTopic(query);
        setResult(res);
        onComplete({
            date: new Date().toISOString(),
            durationMinutes: 10,
            topic: query.substring(0, 30),
            type: 'RESEARCH'
        });
      } else {
        const sol = await solveComplexProblem(query);
        setSolution(sol);
        onComplete({
            date: new Date().toISOString(),
            durationMinutes: 15,
            topic: "Problem Solving",
            type: 'RESEARCH'
        });
      }
    } catch (err) {
      console.error(err);
      alert('Error fetching results.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-full flex flex-col max-w-4xl mx-auto">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-white mb-2">Deep Research & Problem Solving</h2>
        <p className="text-slate-400">
            Use "Search" for up-to-date web info. Use "Solve" for math, code, or complex reasoning (uses Gemini Pro with thinking).
        </p>
      </div>

      <div className="bg-slate-800 p-2 rounded-xl flex gap-2 mb-6 w-fit border border-slate-700">
        <button 
            onClick={() => setMode('search')}
            className={`px-4 py-2 rounded-lg font-medium transition ${mode === 'search' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
        >
            Web Search
        </button>
        <button 
            onClick={() => setMode('solve')}
            className={`px-4 py-2 rounded-lg font-medium transition ${mode === 'solve' ? 'bg-purple-600 text-white' : 'text-slate-400 hover:text-white'}`}
        >
            Solve Problem
        </button>
      </div>

      <form onSubmit={handleSearch} className="relative mb-8">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={mode === 'search' ? "Research a topic..." : "Paste a complex problem..."}
          className="w-full bg-slate-800 border border-slate-700 text-white px-6 py-4 rounded-2xl pr-32 focus:ring-2 focus:ring-indigo-500 focus:outline-none shadow-lg"
        />
        <button
          type="submit"
          disabled={loading || !query}
          className="absolute right-2 top-2 bottom-2 bg-indigo-600 hover:bg-indigo-500 text-white px-6 rounded-xl font-medium transition disabled:opacity-50"
        >
          {loading ? <IconLoading className="w-5 h-5" /> : 'Go'}
        </button>
      </form>

      <div className="flex-1 overflow-y-auto pr-2 pb-10">
        {loading && (
            <div className="space-y-4 animate-pulse">
                <div className="h-4 bg-slate-800 rounded w-3/4"></div>
                <div className="h-4 bg-slate-800 rounded w-full"></div>
                <div className="h-4 bg-slate-800 rounded w-5/6"></div>
            </div>
        )}

        {result && (
          <div className="animate-fade-in space-y-6">
            <div className="bg-slate-800/50 p-6 rounded-2xl border border-slate-700">
              <div className="prose prose-invert prose-slate max-w-none">
                <ReactMarkdown>{result.text}</ReactMarkdown>
              </div>
            </div>

            {result.sources.length > 0 && (
              <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800">
                <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">Sources</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {result.sources.map((source, i) => (
                     source.web ? (
                        <a 
                            key={i} 
                            href={source.web.uri} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="block p-3 bg-slate-800 rounded-lg hover:bg-slate-700 transition truncate text-indigo-400 text-sm border border-slate-700"
                        >
                            {source.web.title || source.web.uri}
                        </a>
                     ) : null
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {solution && (
            <div className="animate-fade-in bg-slate-800/50 p-6 rounded-2xl border border-purple-900/30 ring-1 ring-purple-500/20">
                <h3 className="text-purple-400 font-bold mb-4">Solution</h3>
                <div className="prose prose-invert prose-slate max-w-none">
                    <ReactMarkdown>{solution}</ReactMarkdown>
                </div>
            </div>
        )}
      </div>
    </div>
  );
};

export default ResearchAssistant;