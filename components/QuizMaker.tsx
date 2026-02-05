import React, { useState } from 'react';
import { generateQuiz } from '../services/gemini';
import { Quiz, StudySession } from '../types';
import { IconLoading } from './Icons';

interface QuizMakerProps {
  onComplete: (session: StudySession) => void;
}

const QuizMaker: React.FC<QuizMakerProps> = ({ onComplete }) => {
  const [topic, setTopic] = useState('');
  const [difficulty, setDifficulty] = useState('Medium');
  const [loading, setLoading] = useState(false);
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [score, setScore] = useState(0);
  const [showResults, setShowResults] = useState(false);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [answerSubmitted, setAnswerSubmitted] = useState(false);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic) return;
    setLoading(true);
    try {
      const newQuiz = await generateQuiz(topic, difficulty);
      setQuiz(newQuiz);
      setCurrentQuestion(0);
      setScore(0);
      setShowResults(false);
    } catch (err) {
      console.error(err);
      alert('Failed to generate quiz. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleAnswer = (index: number) => {
    if (answerSubmitted) return;
    setSelectedAnswer(index);
    setAnswerSubmitted(true);
    
    if (index === quiz?.questions[currentQuestion].correctAnswerIndex) {
      setScore(s => s + 1);
    }
  };

  const nextQuestion = () => {
    if (!quiz) return;
    if (currentQuestion < quiz.questions.length - 1) {
      setCurrentQuestion(c => c + 1);
      setSelectedAnswer(null);
      setAnswerSubmitted(false);
    } else {
      finishQuiz();
    }
  };

  const finishQuiz = () => {
    setShowResults(true);
    if (!quiz) return;
    const finalScore = Math.round(((score + (selectedAnswer === quiz.questions[currentQuestion].correctAnswerIndex ? 0 : 0)) / quiz.questions.length) * 100);
    
    onComplete({
      date: new Date().toISOString(),
      durationMinutes: 5, // Approximate
      score: finalScore,
      topic: quiz.topic,
      type: 'QUIZ'
    });
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-96">
        <IconLoading className="w-12 h-12 text-indigo-500 mb-4" />
        <p className="text-slate-300 text-lg">Generating specific questions for {topic}...</p>
      </div>
    );
  }

  if (!quiz) {
    return (
      <div className="max-w-xl mx-auto mt-10">
        <div className="bg-slate-800 p-8 rounded-2xl border border-slate-700 shadow-xl">
          <h2 className="text-2xl font-bold text-white mb-6">AI Quiz Generator</h2>
          <form onSubmit={handleGenerate} className="space-y-6">
            <div>
              <label className="block text-slate-400 mb-2 font-medium">Topic or Subject</label>
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g. Quantum Physics, French Revolution, Organic Chemistry"
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white focus:ring-2 focus:ring-indigo-500 focus:outline-none transition"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-2 font-medium">Difficulty</label>
              <div className="grid grid-cols-3 gap-3">
                {['Easy', 'Medium', 'Hard'].map(d => (
                  <button
                    type="button"
                    key={d}
                    onClick={() => setDifficulty(d)}
                    className={`px-4 py-2 rounded-lg font-medium transition ${
                      difficulty === d 
                        ? 'bg-indigo-600 text-white' 
                        : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>
            <button
              type="submit"
              disabled={!topic}
              className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-4 rounded-xl transition shadow-lg shadow-indigo-500/20 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Generate Quiz
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (showResults) {
    return (
      <div className="max-w-2xl mx-auto mt-10 text-center">
        <div className="bg-slate-800 p-10 rounded-2xl border border-slate-700">
          <h2 className="text-3xl font-bold text-white mb-2">Quiz Complete!</h2>
          <p className="text-slate-400 mb-8">You studied {quiz.topic}</p>
          
          <div className="text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-cyan-400 mb-8">
            {Math.round((score / quiz.questions.length) * 100)}%
          </div>
          
          <p className="text-slate-300 mb-8">
            You got {score} out of {quiz.questions.length} questions correct.
          </p>
          
          <button
            onClick={() => setQuiz(null)}
            className="px-8 py-3 bg-slate-700 hover:bg-slate-600 text-white rounded-xl font-medium transition"
          >
            Create Another Quiz
          </button>
        </div>
      </div>
    );
  }

  const question = quiz.questions[currentQuestion];

  return (
    <div className="max-w-2xl mx-auto mt-6">
      <div className="mb-4 flex justify-between text-slate-400 text-sm font-medium">
        <span>Topic: {quiz.topic}</span>
        <span>Question {currentQuestion + 1} of {quiz.questions.length}</span>
      </div>
      
      <div className="w-full bg-slate-800 rounded-full h-2 mb-8">
        <div 
          className="bg-indigo-500 h-2 rounded-full transition-all duration-500"
          style={{ width: `${((currentQuestion + 1) / quiz.questions.length) * 100}%` }}
        />
      </div>

      <div className="bg-slate-800 p-8 rounded-2xl border border-slate-700 shadow-lg min-h-[400px] flex flex-col">
        <h3 className="text-xl text-white font-semibold mb-6 leading-relaxed">
          {question.question}
        </h3>

        <div className="space-y-3 flex-1">
          {question.options.map((option, idx) => {
             let btnClass = "bg-slate-700 hover:bg-slate-600 text-slate-200";
             if (answerSubmitted) {
                if (idx === question.correctAnswerIndex) {
                    btnClass = "bg-emerald-600 text-white ring-2 ring-emerald-400";
                } else if (idx === selectedAnswer) {
                    btnClass = "bg-red-500 text-white";
                } else {
                    btnClass = "bg-slate-700 opacity-50";
                }
             }

             return (
              <button
                key={idx}
                onClick={() => handleAnswer(idx)}
                disabled={answerSubmitted}
                className={`w-full text-left p-4 rounded-xl transition-all duration-200 border border-transparent ${btnClass}`}
              >
                <div className="flex items-center">
                    <span className="w-8 h-8 flex items-center justify-center rounded-full bg-black/20 mr-4 text-sm font-bold">
                        {String.fromCharCode(65 + idx)}
                    </span>
                    {option}
                </div>
              </button>
             )
          })}
        </div>

        {answerSubmitted && (
          <div className="mt-6 pt-6 border-t border-slate-700 animate-fade-in">
            <div className="bg-slate-900/50 p-4 rounded-lg border border-slate-600 mb-4">
                <p className="text-sm font-bold text-slate-300 mb-1">Explanation:</p>
                <p className="text-slate-400 text-sm">{question.explanation}</p>
            </div>
            <button
              onClick={nextQuestion}
              className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3 rounded-xl transition"
            >
              {currentQuestion < quiz.questions.length - 1 ? 'Next Question' : 'See Results'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default QuizMaker;