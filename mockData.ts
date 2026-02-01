import React, { useState, useEffect } from 'react';
import { useAppStore } from '../store';
import { View, RouterState } from '../App';
import { MCQ } from '../types';

interface MCQEditorProps {
  subjectId: string;
  mcqId?: string;
  navigate: (view: View, params: RouterState['params']) => void;
}

const MCQEditor: React.FC<MCQEditorProps> = ({ subjectId, mcqId, navigate }) => {
  const { getSubject, getUnclassifiedMCQs, updateMCQ, classifyMCQ, mcqs, lastClassifiedId, undoLastClassification } = useAppStore();
  const subject = getSubject(subjectId);
  const unclassified = getUnclassifiedMCQs(subjectId);
  
  // Find current MCQ object
  const currentMCQ = mcqs.find(m => m.id === mcqId);
  
  // Local state for editing form
  const [formData, setFormData] = useState<MCQ | null>(null);
  const [showHtmlPreview, setShowHtmlPreview] = useState(true);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');

  // Sync form data when current MCQ changes
  useEffect(() => {
    if (currentMCQ) {
      // Only update formData if the MCQ ID has changed to prevent overwriting local edits
      // when parent re-renders (causing navigate/props to change reference)
      setFormData(prev => {
        if (prev?.id === currentMCQ.id) return prev;
        return { ...currentMCQ };
      });
    } else if (unclassified.length > 0 && !mcqId) {
      // If no ID provided, default to first unclassified
      navigate('editor', { subjectId, mcqId: unclassified[0].id });
    }
  }, [currentMCQ, mcqId, unclassified, subjectId, navigate]);

  if (!subject) return <div>Subject not found</div>;
  if (!formData || !currentMCQ) return <div className="p-8 text-center text-slate-500 dark:text-slate-400">Loading or No MCQ found...</div>;

  // Handlers
  const handleInputChange = (field: keyof MCQ, value: any) => {
    setFormData(prev => prev ? ({ ...prev, [field]: value }) : null);
    if (saveStatus === 'saved') setSaveStatus('idle');
  };

  const handleOptionChange = (index: number, value: string) => {
    if (!formData) return;
    const newOptions = [...formData.options];
    newOptions[index] = value;
    setFormData({ ...formData, options: newOptions });
    if (saveStatus === 'saved') setSaveStatus('idle');
  };

  const handleSave = () => {
    if (formData) {
       setSaveStatus('saving');
       updateMCQ(formData.id, formData);
       // Small delay for visual feedback
       setTimeout(() => {
         setSaveStatus('saved');
         // Reset status after a while
         setTimeout(() => {
           setSaveStatus(prev => prev === 'saved' ? 'idle' : prev);
         }, 3000);
       }, 600);
    }
  };

  const handleClassify = (lectureId: string) => {
    if (!formData) return;
    
    // 1. Save changes first (immediately without the delay animation)
    updateMCQ(formData.id, formData);
    
    // 2. Classify
    classifyMCQ(formData.id, lectureId);

    // 3. Navigate to next unclassified
    const remaining = unclassified.filter(m => m.id !== formData.id);
    
    if (remaining.length > 0) {
      navigate('editor', { subjectId, mcqId: remaining[0].id });
    } else {
      // No more unclassified, go back to subject
      alert("All MCQs classified! Great job.");
      navigate('subject', { subjectId });
    }
  };

  const handleSkip = () => {
     const currentIndex = unclassified.findIndex(m => m.id === formData.id);
     const nextMCQ = unclassified[currentIndex + 1] || unclassified[0];
     if (nextMCQ && nextMCQ.id !== formData.id) {
       navigate('editor', { subjectId, mcqId: nextMCQ.id });
     } else {
       alert("This is the last unclassified MCQ.");
     }
  };

  const handleUndo = () => {
    const restoredId = undoLastClassification();
    if (restoredId) {
      navigate('editor', { subjectId, mcqId: restoredId });
    }
  };

  return (
    <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8 pb-20">
      
      {/* LEFT COLUMN: EDITOR */}
      <div className="lg:col-span-2 space-y-6">
        <div className="bg-white dark:bg-slate-800 p-8 rounded-xl shadow-sm border border-gray-200 dark:border-slate-700">
          <div className="flex justify-between items-center mb-6 border-b border-gray-100 dark:border-slate-700 pb-4">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">Edit Question</h2>
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-300">
              {unclassified.length} remaining unclassified
            </span>
          </div>

          {/* Question */}
          <div className="mb-6">
            <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Question Text</label>
            <textarea
              value={formData.question}
              onChange={(e) => handleInputChange('question', e.target.value)}
              className="w-full p-4 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 h-32 font-medium text-slate-800 dark:text-white dark:bg-slate-900"
            />
          </div>

          {/* Options */}
          <div className="space-y-4 mb-8">
            <label className="block text-sm font-bold text-slate-700 dark:text-slate-300">Options</label>
            {formData.options.map((opt, idx) => (
              <div key={idx} className="flex items-center space-x-3 group">
                 {/* Selection Circle (Custom Radio) */}
                 <button 
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      handleInputChange('correctAnswerIndex', idx);
                    }}
                    className={`w-8 h-8 rounded-full flex items-center justify-center border-2 cursor-pointer transition-all flex-shrink-0 outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-2 dark:focus:ring-offset-slate-800 ${
                      formData.correctAnswerIndex === idx 
                        ? 'border-green-500 bg-green-50 dark:bg-green-900/30 text-green-600 dark:text-green-400 font-bold shadow-sm scale-105' 
                        : 'border-slate-300 dark:border-slate-600 text-slate-300 dark:text-slate-500 hover:border-orange-400 dark:hover:border-orange-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                    title="Mark as correct answer"
                 >
                   {formData.correctAnswerIndex === idx && (
                     <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3">
                       <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                     </svg>
                   )}
                 </button>
                 
                 {/* Input Field */}
                 <input
                   type="text"
                   value={opt}
                   onChange={(e) => handleOptionChange(idx, e.target.value)}
                   className={`flex-1 p-3 border rounded-lg transition-colors dark:bg-slate-900 dark:text-white ${
                     formData.correctAnswerIndex === idx 
                       ? 'border-green-500 bg-green-50 dark:bg-green-900/10 text-green-900 dark:text-green-200' 
                       : 'border-slate-300 dark:border-slate-600 focus:border-orange-500 focus:ring-1 focus:ring-orange-500'
                   }`}
                 />
              </div>
            ))}
          </div>

          {/* Explanation */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="block text-sm font-bold text-slate-700 dark:text-slate-300">Explanation (HTML Supported)</label>
              <button 
                onClick={() => setShowHtmlPreview(!showHtmlPreview)}
                className="text-xs font-semibold text-orange-600 dark:text-orange-400 hover:text-orange-700"
              >
                {showHtmlPreview ? 'Switch to Edit Code' : 'Switch to Preview'}
              </button>
            </div>
            
            {showHtmlPreview ? (
              <div 
                className="w-full p-5 border border-slate-200 dark:border-slate-600 rounded-lg bg-slate-50 dark:bg-slate-900 min-h-[160px] explanation-content text-slate-700 dark:text-slate-300"
                dangerouslySetInnerHTML={{ __html: formData.explanation }}
              />
            ) : (
              <textarea
                value={formData.explanation}
                onChange={(e) => handleInputChange('explanation', e.target.value)}
                className="w-full p-4 border border-slate-300 dark:border-slate-600 rounded-lg font-mono text-sm h-48 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200"
              />
            )}
          </div>
        </div>
        
        <div className="flex justify-between items-center bg-white dark:bg-slate-800 p-4 rounded-xl border border-gray-200 dark:border-slate-700">
           <button onClick={() => navigate('subject', { subjectId })} className="text-slate-500 dark:text-slate-400 font-medium px-4 py-2 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg">← Back to List</button>
           
           <button 
             onClick={handleSave} 
             disabled={saveStatus === 'saving'}
             className={`min-w-[160px] font-bold px-8 py-3 rounded-lg shadow-md transform transition active:scale-95 flex items-center justify-center ${
               saveStatus === 'saved' 
                ? 'bg-green-600 text-white' 
                : 'bg-slate-800 dark:bg-slate-600 text-white hover:bg-slate-900 dark:hover:bg-slate-500'
             }`}
           >
             {saveStatus === 'idle' && 'Save Changes'}
             {saveStatus === 'saving' && (
               <>
                 <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                   <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                   <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                 </svg>
                 Saving...
               </>
             )}
             {saveStatus === 'saved' && (
               <>
                 <svg className="w-5 h-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
                 </svg>
                 Saved!
               </>
             )}
           </button>
        </div>
      </div>

      {/* RIGHT COLUMN: CLASSIFICATION */}
      <div className="lg:col-span-1">
        <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-slate-700 sticky top-24">
          <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-4 uppercase tracking-wider">Classify to Lecture</h3>
          
          <div className="space-y-2 max-h-[60vh] overflow-y-auto pr-1 custom-scrollbar">
            {subject.lectures.length === 0 ? (
              <div className="text-sm text-slate-500 dark:text-slate-400 italic p-4 text-center bg-slate-50 dark:bg-slate-700 rounded-lg">No lectures found.<br/>Add lectures in the subject view first.</div>
            ) : (
              subject.lectures.map(lecture => (
                <button
                  key={lecture.id}
                  onClick={() => handleClassify(lecture.id)}
                  className="w-full text-left px-4 py-3.5 rounded-lg border border-slate-200 dark:border-slate-600 hover:border-orange-500 hover:bg-orange-50 dark:hover:bg-orange-900/20 hover:text-orange-700 dark:hover:text-orange-300 transition-all flex justify-between items-center group bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200"
                >
                  <span className="font-medium truncate mr-2 group-hover:text-orange-800 dark:group-hover:text-orange-200">{lecture.name}</span>
                  <span className="text-slate-300 dark:text-slate-600 group-hover:text-orange-500 text-lg">→</span>
                </button>
              ))
            )}
          </div>

          <div className="mt-8 pt-6 border-t border-slate-100 dark:border-slate-700">
             <button 
               onClick={handleSkip}
               className="w-full py-3 text-slate-500 dark:text-slate-400 border-2 border-slate-200 dark:border-slate-600 rounded-lg font-bold hover:bg-slate-50 dark:hover:bg-slate-700 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
             >
               Skip to Next →
             </button>
          </div>
        </div>
      </div>

      {/* FLOATING UNDO BUTTON */}
      {lastClassifiedId && (
        <div className="fixed bottom-6 right-6 z-50">
          <button
            onClick={handleUndo}
            className="bg-slate-900 dark:bg-slate-600 text-white px-6 py-3 rounded-full shadow-xl font-bold flex items-center hover:bg-slate-800 dark:hover:bg-slate-500 transition-all transform hover:scale-105 border border-slate-700 dark:border-slate-500 animate-in fade-in slide-in-from-bottom-4 duration-300"
          >
            <span className="mr-2 text-orange-500 text-xl">↩</span> Undo Last Classification
          </button>
        </div>
      )}

    </div>
  );
};

export default MCQEditor;