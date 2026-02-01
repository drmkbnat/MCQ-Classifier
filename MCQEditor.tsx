import React, { useState } from 'react';
import { useAppStore } from '../store';
import { View, RouterState } from '../App';

interface LectureDetailProps {
  subjectId: string;
  lectureId: string;
  navigate: (view: View, params?: RouterState['params']) => void;
}

const LectureDetail: React.FC<LectureDetailProps> = ({ subjectId, lectureId, navigate }) => {
  const { getSubject, getLecture, getMCQsByLecture } = useAppStore();
  const subject = getSubject(subjectId);
  const lecture = getLecture(subjectId, lectureId);
  const mcqs = getMCQsByLecture(lectureId);
  
  const [copyFeedback, setCopyFeedback] = useState('');

  if (!subject || !lecture) return <div>Lecture not found</div>;

  const handleCopyAll = async () => {
    if (mcqs.length === 0) return;

    // Format: Q)\nO)\nO)\n...\nC)\nE)\n\n
    const textToCopy = mcqs.map(mcq => {
      const optionsText = mcq.options.map(o => `O) ${o}`).join('\n');
      // UI uses 1-5 index for correctness, data uses 0-4
      const correctIndex = mcq.correctAnswerIndex + 1;
      
      return `Q) ${mcq.question}\n${optionsText}\nC) ${correctIndex}\nE) ${mcq.explanation}`;
    }).join('\n\n');

    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopyFeedback(`Copied ${mcqs.length} MCQs!`);
      setTimeout(() => setCopyFeedback(''), 3000);
    } catch (err) {
      setCopyFeedback('Failed to copy');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-2 text-sm text-gray-500 dark:text-gray-400">
        <button onClick={() => navigate('dashboard')} className="hover:text-gray-900 dark:hover:text-gray-200">Subjects</button>
        <span>/</span>
        <button onClick={() => navigate('subject', { subjectId })} className="hover:text-gray-900 dark:hover:text-gray-200">{subject.name}</button>
        <span>/</span>
        <span className="text-gray-900 dark:text-white font-medium">{lecture.name}</span>
      </div>

      <div className="bg-white dark:bg-slate-800 p-8 rounded-xl shadow-sm border border-gray-200 dark:border-slate-700 text-center">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">{lecture.name}</h1>
        <p className="text-gray-500 dark:text-gray-400 mb-8">{mcqs.length} MCQs assigned</p>

        <button
          onClick={handleCopyAll}
          disabled={mcqs.length === 0}
          className="bg-indigo-600 dark:bg-indigo-500 hover:bg-indigo-700 dark:hover:bg-indigo-600 text-white text-lg font-semibold px-8 py-4 rounded-lg shadow-lg transform transition active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center mx-auto"
        >
          {copyFeedback ? (
            <span className="flex items-center">
              <svg className="w-6 h-6 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
              {copyFeedback}
            </span>
          ) : (
            <span className="flex items-center">
               <svg className="w-6 h-6 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3"></path></svg>
               Copy All MCQs
            </span>
          )}
        </button>
        <p className="text-xs text-gray-400 dark:text-gray-500 mt-2">Formats as Q/O/C/E for easy export</p>
      </div>

      <div className="space-y-4">
        <h3 className="font-semibold text-gray-900 dark:text-white">MCQ Preview</h3>
        {mcqs.map((mcq, i) => (
          <div key={mcq.id} className="bg-white dark:bg-slate-800 p-6 rounded-lg border border-gray-200 dark:border-slate-700">
            <div className="flex justify-between">
               <h4 className="font-medium text-gray-900 dark:text-white mb-2"><span className="text-gray-500 dark:text-gray-400 mr-2">Q{i+1})</span> {mcq.question}</h4>
               <button onClick={() => navigate('editor', { subjectId, mcqId: mcq.id })} className="text-xs text-blue-600 dark:text-blue-400 hover:underline">Edit</button>
            </div>
            <ul className="space-y-1 ml-6 mb-3 text-sm text-gray-600 dark:text-gray-300">
              {mcq.options.map((opt, idx) => (
                <li key={idx} className={idx === mcq.correctAnswerIndex ? "text-green-700 dark:text-green-400 font-medium" : ""}>
                   <span className="inline-block w-4 mr-1">{idx === mcq.correctAnswerIndex ? '●' : '○'}</span> {opt}
                </li>
              ))}
            </ul>
            <div className="bg-gray-50 dark:bg-slate-700/50 p-3 rounded text-sm text-gray-700 dark:text-gray-300">
               <span className="font-semibold text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wide">Explanation:</span>
               <div className="mt-1 explanation-content" dangerouslySetInnerHTML={{ __html: mcq.explanation }} />
            </div>
          </div>
        ))}
        {mcqs.length === 0 && <p className="text-center text-gray-500 dark:text-gray-400">No MCQs in this lecture yet.</p>}
      </div>
    </div>
  );
};

export default LectureDetail;