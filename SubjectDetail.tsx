
import React, { useState } from 'react';
import { useAppStore } from '../store';
import { View, RouterState } from '../App';

interface DashboardProps {
  navigate: (view: View, params: RouterState['params']) => void;
}

const Dashboard: React.FC<DashboardProps> = ({ navigate }) => {
  const { subjects, addSubject, updateSubject, deleteSubject, getMCQsBySubject } = useAppStore();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newSubjectName, setNewSubjectName] = useState('');

  // Settings Modal State
  const [settingsSubjectId, setSettingsSubjectId] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isEditingName, setIsEditingName] = useState(false);
  const [editNameValue, setEditNameValue] = useState('');

  const handleCreateSubject = (e: React.FormEvent) => {
    e.preventDefault();
    if (newSubjectName.trim()) {
      addSubject(newSubjectName.trim());
      setNewSubjectName('');
      setIsModalOpen(false);
    }
  };

  const handleDeleteSubject = () => {
    if (settingsSubjectId) {
      deleteSubject(settingsSubjectId);
      setSettingsSubjectId(null);
      setShowDeleteConfirm(false);
    }
  };

  const handleUpdateName = (e: React.FormEvent) => {
    e.preventDefault();
    if (settingsSubjectId && editNameValue.trim()) {
      updateSubject(settingsSubjectId, editNameValue.trim());
      setIsEditingName(false);
    }
  };

  const openSettings = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    const subject = subjects.find(s => s.id === id);
    setSettingsSubjectId(id);
    setEditNameValue(subject?.name || '');
    setShowDeleteConfirm(false);
    setIsEditingName(false);
  };

  const closeSettings = () => {
    setSettingsSubjectId(null);
    setShowDeleteConfirm(false);
    setIsEditingName(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Your Subjects (Minors)</h2>
        <button
          onClick={() => setIsModalOpen(true)}
          className="bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-md font-medium shadow-sm transition-colors flex items-center"
        >
          <span className="mr-2 text-xl">+</span> New Minor
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {subjects.map((subject) => {
          const mcqs = getMCQsBySubject(subject.id);
          const classifiedCount = mcqs.filter((m) => m.status === 'classified').length;
          const totalCount = mcqs.length;
          const progress = totalCount > 0 ? Math.round((classifiedCount / totalCount) * 100) : 0;

          return (
            <div
              key={subject.id}
              onClick={() => navigate('subject', { subjectId: subject.id })}
              className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-gray-200 dark:border-slate-700 hover:shadow-md hover:border-orange-300 dark:hover:border-orange-500 transition-all cursor-pointer group relative overflow-hidden flex flex-col"
            >
              <div className="p-6 flex-1">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white group-hover:text-orange-600 dark:group-hover:text-orange-400 truncate pr-2">
                    {subject.name}
                  </h3>
                  <button 
                    onClick={(e) => openSettings(e, subject.id)}
                    className="text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 p-1 rounded-full hover:bg-gray-100 dark:hover:bg-slate-700 transition-colors"
                    title="Settings"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
                  </button>
                </div>
                
                <div className="flex justify-between text-sm text-gray-500 dark:text-gray-400 mb-4">
                  <span>{subject.lectures.length} Lectures</span>
                  <span>{totalCount} MCQs</span>
                </div>

                <div className="w-full bg-gray-100 dark:bg-slate-700 rounded-full h-2.5 mb-1">
                  <div
                    className="bg-orange-500 h-2.5 rounded-full transition-all duration-500"
                    style={{ width: `${progress}%` }}
                  ></div>
                </div>
                <div className="text-xs text-right text-gray-500 dark:text-gray-400 font-medium">
                  {progress}% Classified
                </div>
              </div>
            </div>
          );
        })}

        {subjects.length === 0 && (
          <div className="col-span-full text-center py-12 bg-white dark:bg-slate-800 rounded-xl border border-dashed border-gray-300 dark:border-slate-700">
            <p className="text-gray-500 dark:text-gray-400 mb-4">No subjects created yet.</p>
            <button
              onClick={() => setIsModalOpen(true)}
              className="text-orange-600 dark:text-orange-400 font-medium hover:text-orange-800"
            >
              Create your first minor
            </button>
          </div>
        )}
      </div>

      {/* Create Subject Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-slate-800 rounded-lg p-6 w-full max-w-md shadow-xl border border-gray-200 dark:border-slate-700">
            <h3 className="text-lg font-bold mb-4 text-gray-900 dark:text-white">Create New Minor</h3>
            <form onSubmit={handleCreateSubject}>
              <input
                type="text"
                value={newSubjectName}
                onChange={(e) => setNewSubjectName(e.target.value)}
                placeholder="Subject Name (e.g. Neuromedicine)"
                className="w-full border border-gray-300 dark:border-slate-600 dark:bg-slate-700 dark:text-white rounded-md px-3 py-2 mb-4 focus:ring-2 focus:ring-orange-500 focus:outline-none"
                autoFocus
              />
              <div className="flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-700 rounded-md"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!newSubjectName.trim()}
                  className="px-4 py-2 bg-orange-500 text-white rounded-md hover:bg-orange-600 disabled:opacity-50"
                >
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Settings Modal */}
      {settingsSubjectId && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-slate-800 rounded-lg p-6 w-full max-w-sm shadow-xl border border-gray-200 dark:border-slate-700">
            
            {/* Standard Settings View */}
            {!showDeleteConfirm && !isEditingName ? (
              <>
                <div className="flex justify-between items-center mb-4 border-b border-gray-100 dark:border-slate-700 pb-3">
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                    Settings
                  </h3>
                  <button onClick={closeSettings} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">✕</button>
                </div>
                
                <div className="space-y-3">
                  <div className="p-3 bg-gray-50 dark:bg-slate-700 rounded text-center text-sm text-gray-500 dark:text-gray-300 mb-4">
                     Manage options for <strong>{subjects.find(s => s.id === settingsSubjectId)?.name}</strong>
                  </div>

                  <button 
                    onClick={() => setIsEditingName(true)}
                    className="w-full text-left px-4 py-3 border border-gray-200 dark:border-slate-600 rounded-md text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center transition-colors"
                  >
                    <span className="mr-2 text-orange-500 font-bold">✎</span> Edit Name
                  </button>
                  
                  <button 
                    onClick={() => setShowDeleteConfirm(true)}
                    className="w-full text-left px-4 py-3 border border-red-200 dark:border-red-900/30 text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/10 rounded-md hover:bg-red-100 dark:hover:bg-red-900/20 font-medium flex items-center transition-colors"
                  >
                    <svg className="w-5 h-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                    Delete Minor
                  </button>
                </div>
              </>
            ) : isEditingName ? (
              /* Rename View */
              <div>
                <div className="flex justify-between items-center mb-4 border-b border-gray-100 dark:border-slate-700 pb-3">
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white">Rename Minor</h3>
                  <button onClick={() => setIsEditingName(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">✕</button>
                </div>
                <form onSubmit={handleUpdateName}>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Subject Name</label>
                  <input
                    type="text"
                    value={editNameValue}
                    onChange={(e) => setEditNameValue(e.target.value)}
                    className="w-full border border-gray-300 dark:border-slate-600 dark:bg-slate-700 dark:text-white rounded-md px-3 py-2 mb-6 focus:ring-2 focus:ring-orange-500 focus:outline-none font-medium"
                    autoFocus
                  />
                  <div className="flex flex-col gap-2">
                    <button
                      type="submit"
                      disabled={!editNameValue.trim()}
                      className="w-full bg-orange-500 hover:bg-orange-600 text-white py-2.5 rounded-md font-bold shadow-sm transition-colors disabled:opacity-50"
                    >
                      Save Changes
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsEditingName(false)}
                      className="w-full text-slate-500 dark:text-slate-400 text-sm font-medium py-2 hover:underline"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            ) : (
              /* Confirmation View */
              <div className="text-center">
                 <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-900/20 text-red-600 dark:text-red-400 flex items-center justify-center mx-auto mb-4">
                   <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
                 </div>
                 <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Confirm Deletion</h3>
                 <p className="text-gray-500 dark:text-gray-400 text-sm mb-6">
                   Are you sure you want to delete this minor? This will permanently delete <strong>all lectures and MCQs</strong> associated with it. This action cannot be undone.
                 </p>
                 
                 <div className="flex flex-col gap-3">
                   <button 
                     onClick={handleDeleteSubject}
                     className="w-full bg-red-600 hover:bg-red-700 text-white py-2 rounded-md font-semibold shadow-sm transition-colors"
                   >
                     Yes, Delete Permanently
                   </button>
                   <button 
                     onClick={() => setShowDeleteConfirm(false)}
                     className="w-full bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 text-gray-700 dark:text-gray-200 py-2 rounded-md font-medium hover:bg-gray-50 dark:hover:bg-slate-600 transition-colors"
                   >
                     Cancel
                   </button>
                 </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
