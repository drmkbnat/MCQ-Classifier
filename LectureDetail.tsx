import React, { useState } from 'react';
import { useAppStore } from '../store';
import { View, RouterState } from '../App';
import { MCQ } from '../types';

interface SubjectDetailProps {
  subjectId: string;
  navigate: (view: View, params?: RouterState['params']) => void;
}

// Helper to parse Q/O/C/E format
const parseBulkMCQs = (text: string, subjectId: string): MCQ[] => {
  const mcqs: MCQ[] = [];
  // Split by "Q)" at the start of a line (or start of string)
  // We handle potential leading newlines/spaces
  const parts = text.split(/(?:^|\n)\s*Q\)/i);
  
  parts.forEach(part => {
    if (!part.trim()) return;

    let lines = part.split('\n');
    // Since we split by Q), the first chunk of text is the question.
    // However, split consumes "Q)".
    
    let question = '';
    let options: string[] = [];
    let correctAnswerIndex = 0;
    let explanation = '';
    
    // State machine
    let mode: 'Q' | 'O' | 'C' | 'E' = 'Q';
    
    lines.forEach(line => {
      const trimmed = line.trim();
      // Skip empty lines unless we are in the explanation block (where whitespace might matter)
      if (!trimmed && mode !== 'E') return;

      if (trimmed.match(/^O\)/i)) {
        mode = 'O';
        options.push(trimmed.substring(2).trim());
      } else if (trimmed.match(/^C\)/i)) {
        mode = 'C';
        const idx = parseInt(trimmed.substring(2).trim());
        if (!isNaN(idx)) correctAnswerIndex = idx - 1; // Convert 1-based to 0-based
      } else if (trimmed.match(/^E\)/i)) {
        mode = 'E';
        explanation += trimmed.substring(2).trim();
      } else {
        // Content continuation
        if (mode === 'Q') {
          // If it's the very first line of the block, it's the question text (part of it)
          question += (question ? '\n' : '') + trimmed;
        } else if (mode === 'E') {
           // For explanation, we preserve the raw line to keep formatting/HTML
           explanation += (explanation ? '\n' : '\n') + line; 
        }
        // We generally ignore continuations for O and C to keep it simple, 
        // assuming standard format provided by user.
      }
    });
    
    // Clean up explanation
    explanation = explanation.trim();

    // Basic Validation: Need a question and at least 2 options
    if (question && options.length > 0) {
       // Ensure at least 5 options to match data structure expectations
       while(options.length < 5) {
           options.push(""); // Fill empty options if missing
       }
       
       mcqs.push({
        id: `mcq-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        subjectId,
        lectureId: null,
        status: 'unclassified',
        question: question.trim(),
        options: options.slice(0, 5),
        correctAnswerIndex: Math.max(0, Math.min(4, correctAnswerIndex)),
        explanation: explanation || '<p>No explanation provided.</p>',
        createdAt: Date.now(),
        updatedAt: Date.now()
       });
    }
  });

  return mcqs;
};

const SubjectDetail: React.FC<SubjectDetailProps> = ({ subjectId, navigate }) => {
  const { getSubject, getMCQsBySubject, addLecture, addMCQ, getUnclassifiedMCQs } = useAppStore();
  const subject = getSubject(subjectId);
  
  const [activeTab, setActiveTab] = useState<'add' | 'unclassified' | 'all' | 'lectures'>('add');
  const [rawMCQInput, setRawMCQInput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [newLectureName, setNewLectureName] = useState('');

  if (!subject) return <div>Subject not found</div>;

  const mcqs = getMCQsBySubject(subjectId);
  const unclassified = getUnclassifiedMCQs(subjectId);
  const classifiedCount = mcqs.filter(m => m.status === 'classified').length;

  const handleProcessMCQ = async () => {
    if (!rawMCQInput.trim()) return;
    
    setIsProcessing(true);
    try {
      // Local Parsing instead of AI
      const newMCQs = parseBulkMCQs(rawMCQInput, subjectId);
      
      if (newMCQs.length === 0) {
        alert("No valid MCQs found. Please check the Q/O/C/E format.");
      } else {
        newMCQs.forEach(m => addMCQ(m));
        setRawMCQInput('');
        // Optional: Notify user
        // alert(`Successfully imported ${newMCQs.length} MCQs!`);
        setActiveTab('unclassified'); // Switch to view result
      }
    } catch (error) {
      console.error(error);
      alert("Error processing MCQs");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleAddLecture = (e: React.FormEvent) => {
    e.preventDefault();
    if (newLectureName.trim()) {
      addLecture(subjectId, newLectureName.trim());
      setNewLectureName('');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-slate-700">
        <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
          <div>
             <button onClick={() => navigate('dashboard')} className="text-sm text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 mb-2 flex items-center">
               <span className="mr-1">←</span> Back to Dashboard
             </button>
             <h1 className="text-3xl font-bold text-slate-900 dark:text-white">{subject.name}</h1>
          </div>
          <div className="flex gap-4 text-sm font-medium">
            <div className="bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-600">
              Total: {mcqs.length}
            </div>
            <div className="bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 px-4 py-2 rounded-lg border border-green-100 dark:border-green-900/30">
              Classified: {classifiedCount}
            </div>
            <div className="bg-orange-50 dark:bg-orange-900/20 text-orange-700 dark:text-orange-400 px-4 py-2 rounded-lg border border-orange-100 dark:border-orange-900/30">
              Unclassified: {unclassified.length}
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 dark:border-slate-700 space-x-1 overflow-x-auto">
        {(['add', 'unclassified', 'lectures', 'all'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-6 py-3 font-medium text-sm whitespace-nowrap border-b-2 transition-colors ${
              activeTab === tab
                ? 'border-orange-500 text-orange-600 dark:text-orange-400'
                : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600'
            }`}
          >
            {tab === 'add' && '+ Add / Generate MCQ'}
            {tab === 'unclassified' && `Unclassified (${unclassified.length})`}
            {tab === 'lectures' && 'Lectures'}
            {tab === 'all' && 'All MCQs'}
          </button>
        ))}
      </div>

      {/* Content Area */}
      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-gray-200 dark:border-slate-700 min-h-[400px]">
        
        {/* ADD MCQ TAB */}
        {activeTab === 'add' && (
          <div className="p-8 max-w-4xl mx-auto">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Paste MCQ (Complete or Incomplete)</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
              Paste one or multiple MCQs in the Q/O/C/E format below.
              <br/>
              <span className="font-mono text-xs bg-slate-100 dark:bg-slate-700 px-1 py-0.5 rounded">Q) Question</span>
              <span className="font-mono text-xs bg-slate-100 dark:bg-slate-700 px-1 py-0.5 rounded ml-2">O) Option</span>
              <span className="font-mono text-xs bg-slate-100 dark:bg-slate-700 px-1 py-0.5 rounded ml-2">C) Correct Index (1-5)</span>
              <span className="font-mono text-xs bg-slate-100 dark:bg-slate-700 px-1 py-0.5 rounded ml-2">E) Explanation</span>
            </p>
            <textarea
              value={rawMCQInput}
              onChange={(e) => setRawMCQInput(e.target.value)}
              placeholder={`Q) What is the capital of France?
O) London
O) Berlin
O) Paris
O) Madrid
O) Rome
C) 3
E) <p>Paris is the capital...</p>`}
              className="w-full h-64 p-4 border border-slate-300 dark:border-slate-600 dark:bg-slate-900 dark:text-white rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 mb-6 font-medium text-slate-800 placeholder-slate-400 dark:placeholder-slate-600 font-mono text-sm"
            />
            <button
              onClick={handleProcessMCQ}
              disabled={isProcessing || !rawMCQInput.trim()}
              className={`w-full py-3.5 rounded-lg font-bold text-white transition-all shadow-md ${
                isProcessing ? 'bg-slate-400 dark:bg-slate-600 cursor-not-allowed' : 'bg-orange-500 hover:bg-orange-600'
              }`}
            >
              {isProcessing ? (
                <span className="flex items-center justify-center">
                  Processing...
                </span>
              ) : 'Process MCQ'}
            </button>
          </div>
        )}

        {/* UNCLASSIFIED TAB */}
        {activeTab === 'unclassified' && (
          <div className="p-0">
             {unclassified.length === 0 ? (
               <div className="p-16 text-center">
                 <div className="inline-block p-4 rounded-full bg-green-50 dark:bg-green-900/20 text-green-500 dark:text-green-400 mb-4 text-4xl">✓</div>
                 <h3 className="text-lg font-medium text-slate-900 dark:text-white">All caught up!</h3>
                 <p className="text-slate-500 dark:text-slate-400">No unclassified questions remaining.</p>
               </div>
             ) : (
               <div className="divide-y divide-gray-100 dark:divide-slate-700">
                 {/* Quick start banner */}
                 <div className="bg-orange-50 dark:bg-orange-900/20 p-4 flex justify-between items-center px-6">
                    <span className="text-orange-800 dark:text-orange-300 font-medium">You have {unclassified.length} unclassified questions.</span>
                    <button 
                       onClick={() => navigate('editor', { subjectId, mcqId: unclassified[0].id })}
                       className="bg-orange-500 text-white px-5 py-2 rounded-lg text-sm font-bold hover:bg-orange-600 shadow-sm"
                    >
                      Start Classification Workflow →
                    </button>
                 </div>
                 {unclassified.map((mcq, idx) => (
                   <div key={mcq.id} className="p-6 hover:bg-slate-50 dark:hover:bg-slate-700/50 flex justify-between items-start group transition-colors">
                     <div className="flex-1">
                       <span className="inline-block px-2 py-0.5 rounded text-xs font-bold bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-300 mb-2 uppercase tracking-wide">Unclassified</span>
                       <p className="font-medium text-slate-900 dark:text-white mb-1 text-lg">{idx + 1}. {mcq.question}</p>
                       <p className="text-sm text-slate-500 dark:text-slate-400 truncate max-w-2xl">{mcq.options.join(', ')}</p>
                     </div>
                     <button 
                        onClick={() => navigate('editor', { subjectId, mcqId: mcq.id })}
                        className="ml-4 px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-orange-600 dark:hover:text-orange-400 hover:border-orange-500 bg-white dark:bg-slate-700 shadow-sm"
                     >
                       Edit & Classify
                     </button>
                   </div>
                 ))}
               </div>
             )}
          </div>
        )}

        {/* LECTURES TAB */}
        {activeTab === 'lectures' && (
          <div className="p-8">
             <div className="mb-10 bg-slate-50 dark:bg-slate-700/30 p-6 rounded-xl border border-slate-200 dark:border-slate-700">
               <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-3">Add New Lecture</h3>
               <form onSubmit={handleAddLecture} className="flex gap-3">
                 <input 
                   type="text" 
                   value={newLectureName}
                   onChange={(e) => setNewLectureName(e.target.value)}
                   placeholder="Lecture Name (e.g. Brain Anatomy)"
                   className="flex-1 border border-slate-300 dark:border-slate-600 dark:bg-slate-700 dark:text-white rounded-lg px-4 py-3 focus:ring-2 focus:ring-orange-500 outline-none"
                 />
                 <button type="submit" disabled={!newLectureName.trim()} className="bg-slate-800 dark:bg-slate-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-slate-900 dark:hover:bg-slate-500 disabled:opacity-50">
                   Add Lecture
                 </button>
               </form>
             </div>

             <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Existing Lectures</h3>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               {subject.lectures.map(lecture => {
                 const count = mcqs.filter(m => m.lectureId === lecture.id).length;
                 return (
                   <div 
                      key={lecture.id} 
                      onClick={() => navigate('lecture', { subjectId, lectureId: lecture.id })}
                      className="border border-slate-200 dark:border-slate-700 rounded-xl p-5 hover:border-orange-400 dark:hover:border-orange-500 hover:shadow-md cursor-pointer transition-all bg-white dark:bg-slate-800 group"
                   >
                     <div className="flex justify-between items-center">
                       <h4 className="font-bold text-slate-900 dark:text-white text-lg group-hover:text-orange-600 dark:group-hover:text-orange-400">{lecture.name}</h4>
                       <span className="text-slate-300 dark:text-slate-600 group-hover:text-orange-400">→</span>
                     </div>
                     <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 font-medium">{count} MCQs</p>
                   </div>
                 );
               })}
               {subject.lectures.length === 0 && (
                 <p className="text-slate-500 dark:text-slate-400 col-span-full italic">No lectures added yet.</p>
               )}
             </div>
          </div>
        )}
        
        {/* ALL MCQS TAB */}
        {activeTab === 'all' && (
           <div className="p-0">
             <div className="divide-y divide-gray-100 dark:divide-slate-700">
               {mcqs.map((mcq, idx) => (
                 <div key={mcq.id} className="p-6 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
                   <div className="flex justify-between items-start mb-2">
                      <span className={`inline-block px-2 py-0.5 rounded text-xs font-bold uppercase tracking-wide ${mcq.status === 'classified' ? 'bg-green-100 dark:bg-green-900/20 text-green-800 dark:text-green-300' : 'bg-orange-100 dark:bg-orange-900/20 text-orange-800 dark:text-orange-300'}`}>
                        {mcq.status === 'classified' ? 'Classified' : 'Unclassified'}
                      </span>
                      <button 
                        onClick={() => navigate('editor', { subjectId, mcqId: mcq.id })}
                        className="text-sm font-medium text-orange-600 dark:text-orange-400 hover:text-orange-700 dark:hover:text-orange-300 hover:underline"
                      >
                        Edit
                      </button>
                   </div>
                   <p className="font-medium text-slate-900 dark:text-white mb-1 text-lg">{idx + 1}. {mcq.question}</p>
                 </div>
               ))}
             </div>
           </div>
        )}
      </div>
    </div>
  );
};

export default SubjectDetail;