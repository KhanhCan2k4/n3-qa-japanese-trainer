import React, { useState, useEffect, useRef } from 'react';
import { 
  BookOpen, 
  MessageCircle, 
  Mic, 
  RefreshCw, 
  CheckCircle2, 
  AlertCircle,
  BrainCircuit,
  Volume2
} from 'lucide-react';

import { AppState, SessionData } from './types';
import * as GeminiService from './services/geminiService';
import { Button } from './components/Button';
import { FuriganaText } from './components/FuriganaText';
import { AudioRecorder } from './components/AudioRecorder';

const App: React.FC = () => {
  const [state, setState] = useState<AppState>(AppState.IDLE);
  const [showFurigana, setShowFurigana] = useState(true);
  const [showHints, setShowHints] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Session State
  const [session, setSession] = useState<SessionData>({
    question: null,
    userText: '',
    textGrade: null,
    attempts: 0,
    userAudioBlob: null,
    audioGrade: null,
  });

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Scroll to bottom when state changes to ensure visibility of new steps
    if (scrollRef.current) {
      scrollRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [state, session.textGrade]);

  const handleStart = async () => {
    setState(AppState.GENERATING_QUESTION);
    setError(null);
    setSession({
        question: null,
        userText: '',
        textGrade: null,
        attempts: 0,
        userAudioBlob: null,
        audioGrade: null,
    });
    setShowHints(false);

    try {
      const question = await GeminiService.generateQuestion();
      setSession(prev => ({ ...prev, question }));
      setState(AppState.INPUT_TEXT);
    } catch (err: any) {
      setError(err.message || "Failed to generate question. Check API Key.");
      setState(AppState.IDLE);
    }
  };

  const handleTextSubmit = async () => {
    if (!session.question || !session.userText.trim()) return;
    
    setState(AppState.GRADING_TEXT);
    try {
      const grade = await GeminiService.gradeTextSubmission(session.question.vietnamese, session.userText);
      setSession(prev => ({ 
        ...prev, 
        textGrade: grade,
        attempts: prev.attempts + 1 
      }));
      setState(AppState.TEXT_FEEDBACK);
    } catch (err: any) {
      setError(err.message || "Failed to grade text.");
      setState(AppState.INPUT_TEXT);
    }
  };

  const handleTryAgain = () => {
    setState(AppState.INPUT_TEXT);
    setSession(prev => ({ ...prev, textGrade: null }));
  };

  const handleProceedToAudio = () => {
    setState(AppState.RECORDING_AUDIO);
  };

  const handleAudioSubmit = async () => {
    if (!session.userAudioBlob || !session.textGrade) return;

    setState(AppState.GRADING_AUDIO);
    try {
      // Use the corrected version as the reference for pronunciation
      const referenceText = session.textGrade.correction.replace(/\(.*\)/g, ''); // strip furigana parens for cleaner prompt if needed, but SDK handles it.
      
      const grade = await GeminiService.gradeAudioSubmission(referenceText, session.userAudioBlob);
      setSession(prev => ({ ...prev, audioGrade: grade }));
      setState(AppState.FINAL_RESULT);
    } catch (err: any) {
      setError(err.message || "Failed to grade audio.");
      setState(AppState.RECORDING_AUDIO);
    }
  };

  // --- Render Helpers ---

  const renderHeader = () => (
    <header className="w-full bg-white border-b border-slate-200 py-4 px-6 fixed top-0 z-50 flex items-center justify-between shadow-sm">
      <div className="flex items-center gap-2 text-indigo-700">
        <BrainCircuit className="w-6 h-6" />
        <h1 className="text-xl font-bold tracking-tight">N3 QA Japanese Trainer</h1>
      </div>
      <div className="flex items-center gap-3">
        <label className="flex items-center gap-2 cursor-pointer text-sm font-medium text-slate-600 select-none">
          <input 
            type="checkbox" 
            checked={showFurigana} 
            onChange={(e) => setShowFurigana(e.target.checked)}
            className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500"
          />
          Furigana
        </label>
      </div>
    </header>
  );

  const renderWelcome = () => (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
      <div className="bg-indigo-50 p-6 rounded-full mb-6">
        <BookOpen className="w-12 h-12 text-indigo-600" />
      </div>
      <h2 className="text-3xl font-bold text-slate-800 mb-4">Practice QA Japanese</h2>
      <p className="text-slate-600 max-w-md mb-8">
        Translate software testing scenarios from Vietnamese to Japanese. 
        Get instant AI grading on your grammar and pronunciation.
      </p>
      <Button onClick={handleStart} size="lg">
        Start New Session
      </Button>
      {error && <p className="text-red-500 mt-4">{error}</p>}
    </div>
  );

  const renderQuestion = () => {
    if (!session.question) return null;
    return (
      <div className="w-full max-w-2xl mx-auto bg-white rounded-2xl shadow-sm border border-slate-100 p-6 mb-6">
        <div className="flex justify-between items-start mb-4">
          <span className="bg-indigo-100 text-indigo-700 text-xs font-bold px-3 py-1 rounded-full">
            {session.question.topic}
          </span>
          <button 
            onClick={() => setShowHints(!showHints)}
            className="text-indigo-600 text-sm font-medium hover:underline flex items-center gap-1"
          >
            {showHints ? 'Hide Hints' : 'Show Hints'}
          </button>
        </div>
        
        <h3 className="text-2xl text-slate-800 font-medium mb-6 leading-relaxed">
          {session.question.vietnamese}
        </h3>

        {showHints && (
          <div className="bg-slate-50 p-4 rounded-lg grid grid-cols-2 md:grid-cols-3 gap-4 animate-fadeIn">
            {session.question.hints.map((hint, i) => (
              <div key={i} className="flex flex-col">
                <span className="text-slate-900 font-jp font-medium text-lg">{hint.word}</span>
                <span className="text-slate-500 text-xs">{hint.reading}</span>
                <span className="text-slate-400 text-xs italic">{hint.meaning}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  const renderInputArea = () => (
    <div className="w-full max-w-2xl mx-auto mb-6">
      <textarea
        value={session.userText}
        onChange={(e) => setSession(prev => ({ ...prev, userText: e.target.value }))}
        placeholder="Type your Japanese translation here..."
        className="w-full p-4 rounded-xl border border-slate-200 shadow-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 font-jp text-lg min-h-[120px] resize-none"
        disabled={state !== AppState.INPUT_TEXT}
      />
      {state === AppState.INPUT_TEXT && (
        <div className="mt-4 flex justify-end">
          <Button onClick={handleTextSubmit} disabled={!session.userText.trim()}>
            Check Answer
          </Button>
        </div>
      )}
    </div>
  );

  const renderTextFeedback = () => {
    if (!session.textGrade) return null;
    const isGood = session.textGrade.isCorrect;
    const canRetry = !isGood && session.attempts < 3;

    return (
      <div className="w-full max-w-2xl mx-auto bg-white rounded-2xl shadow-md border-l-4 border-l-indigo-500 p-6 mb-6 animate-slideUp">
        <div className="flex items-center gap-4 mb-4">
          <div className={`p-3 rounded-full ${isGood ? 'bg-emerald-100 text-emerald-600' : 'bg-orange-100 text-orange-600'}`}>
            {isGood ? <CheckCircle2 className="w-6 h-6" /> : <AlertCircle className="w-6 h-6" />}
          </div>
          <div>
            <h4 className="font-bold text-lg text-slate-800">
              Score: <span className={isGood ? 'text-emerald-600' : 'text-orange-600'}>{session.textGrade.score}/100</span>
            </h4>
            <p className="text-slate-500 text-sm">{isGood ? "Excellent work!" : "Let's review this."}</p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="bg-slate-50 p-4 rounded-lg">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wide mb-1">Correction</p>
            <FuriganaText 
              text={session.textGrade.correction} 
              showFurigana={showFurigana} 
              className="text-indigo-900 font-medium"
            />
          </div>
          
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wide mb-1">Feedback</p>
            <p className="text-slate-700">{session.textGrade.explanation}</p>
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-3">
          {canRetry ? (
            <Button variant="outline" onClick={handleTryAgain}>
              Try Again ({3 - session.attempts} left)
            </Button>
          ) : null}
          
          {(isGood || !canRetry) && (
             <Button variant="secondary" onClick={handleProceedToAudio}>
               Next: Practice Speaking <Mic className="w-4 h-4" />
             </Button>
          )}
        </div>
      </div>
    );
  };

  const renderAudioSection = () => {
    return (
      <div className="w-full max-w-2xl mx-auto bg-white rounded-2xl shadow-sm border border-slate-100 p-6 mb-6 animate-slideUp">
        <div className="text-center mb-6">
          <h3 className="text-xl font-bold text-slate-800 mb-2">Speaking Challenge</h3>
          <p className="text-slate-600 mb-4">Read the correct answer aloud. Focus on intonation.</p>
          <div className="bg-indigo-50 p-4 rounded-lg inline-block text-left max-w-full">
             <FuriganaText 
                text={session.textGrade?.correction || ''} 
                showFurigana={showFurigana}
                className="text-center"
             />
          </div>
        </div>

        <AudioRecorder 
          onRecordingComplete={(blob) => setSession(prev => ({ ...prev, userAudioBlob: blob }))}
          isProcessing={state === AppState.GRADING_AUDIO}
        />

        {session.userAudioBlob && state === AppState.RECORDING_AUDIO && (
          <div className="mt-6 flex justify-center">
            <Button onClick={handleAudioSubmit} variant="primary">
              Submit Recording
            </Button>
          </div>
        )}
      </div>
    );
  };

  const renderFinalResult = () => {
    if (!session.audioGrade) return null;
    return (
      <div className="w-full max-w-2xl mx-auto bg-gradient-to-br from-indigo-600 to-purple-700 rounded-2xl shadow-xl text-white p-8 mb-12 animate-slideUp text-center">
        <div className="inline-flex p-4 bg-white/10 rounded-full mb-6 backdrop-blur-sm">
          <Volume2 className="w-8 h-8 text-white" />
        </div>
        <h2 className="text-3xl font-bold mb-2">Pronunciation Score</h2>
        <div className="text-6xl font-black mb-6 tracking-tighter">
          {session.audioGrade.score}
        </div>
        
        <div className="bg-white/10 rounded-xl p-6 backdrop-blur-sm text-left mb-8">
           <div className="mb-4">
             <p className="text-xs font-bold text-indigo-200 uppercase tracking-wide mb-1">AI Heard</p>
             <p className="font-jp text-lg">{session.audioGrade.transcription}</p>
           </div>
           <div>
             <p className="text-xs font-bold text-indigo-200 uppercase tracking-wide mb-1">Feedback</p>
             <p className="text-indigo-50">{session.audioGrade.feedback}</p>
           </div>
        </div>

        <Button onClick={handleStart} className="bg-white text-indigo-600 hover:bg-indigo-50 border-none w-full justify-center">
          <RefreshCw className="w-5 h-5" />
          Next Question
        </Button>
      </div>
    );
  };

  return (
    <div className="min-h-screen pt-20 pb-10 px-4 bg-slate-50">
      {renderHeader()}
      
      <main className="max-w-4xl mx-auto">
        {state === AppState.IDLE && renderWelcome()}

        {state !== AppState.IDLE && (
           <>
             {state === AppState.GENERATING_QUESTION ? (
                <div className="flex flex-col items-center justify-center py-20">
                   <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mb-4"></div>
                   <p className="text-slate-500 animate-pulse">Generating scenario...</p>
                </div>
             ) : (
                renderQuestion()
             )}

             {(state === AppState.INPUT_TEXT || state === AppState.GRADING_TEXT || state === AppState.TEXT_FEEDBACK || state === AppState.RECORDING_AUDIO || state === AppState.GRADING_AUDIO || state === AppState.FINAL_RESULT) && (
                renderInputArea()
             )}

             {(state === AppState.GRADING_TEXT) && (
                <div className="w-full max-w-2xl mx-auto p-4 flex justify-center text-slate-500">
                   <span className="flex items-center gap-2"><BrainCircuit className="w-4 h-4 animate-bounce" /> AI is grading your answer...</span>
                </div>
             )}

             {(state === AppState.TEXT_FEEDBACK || state === AppState.RECORDING_AUDIO || state === AppState.GRADING_AUDIO || state === AppState.FINAL_RESULT) && (
                renderTextFeedback()
             )}

             {(state === AppState.RECORDING_AUDIO || state === AppState.GRADING_AUDIO || state === AppState.FINAL_RESULT) && (
                renderAudioSection()
             )}

             {(state === AppState.GRADING_AUDIO) && (
                <div className="w-full max-w-2xl mx-auto p-4 flex justify-center text-slate-500">
                   <span className="flex items-center gap-2"><Mic className="w-4 h-4 animate-bounce" /> AI is analyzing your pronunciation...</span>
                </div>
             )}

             {(state === AppState.FINAL_RESULT) && renderFinalResult()}
             
             <div ref={scrollRef} className="h-4" />
           </>
        )}
      </main>
    </div>
  );
};

export default App;
