import React, { useState } from 'react';
import { AppProvider, useAppStore } from './store';
import Dashboard from './pages/Dashboard';
import SubjectDetail from './pages/SubjectDetail';
import LectureDetail from './pages/LectureDetail';
import MCQEditor from './pages/MCQEditor';

// Simple Router Types
export type View = 'dashboard' | 'subject' | 'lecture' | 'editor';

export interface RouterState {
  view: View;
  params: {
    subjectId?: string;
    lectureId?: string;
    mcqId?: string;
  };
}

const Header = ({ navigate }: { navigate: (view: View) => void }) => {
  const { darkMode, toggleDarkMode } = useAppStore();

  return (
    <header className="bg-white dark:bg-slate-900 border-b border-gray-200 dark:border-slate-800 sticky top-0 z-50 transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <div className="flex items-center cursor-pointer group" onClick={() => navigate('dashboard')}>
          {/* Logo */}
          <div className="flex items-center text-2xl font-bold tracking-tight select-none">
            <span className="text-slate-900 dark:text-white">mutah</span>
            <span className="text-orange-500">Q</span>
            <span className="text-slate-900 dark:text-white">bank</span>
          </div>
        </div>
        
        <div className="flex items-center space-x-4">
          <button 
            onClick={toggleDarkMode}
            className="p-2 rounded-full text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
            title={darkMode ? "Switch to Light Mode" : "Switch to Night Mode"}
          >
            {darkMode ? (
              // Sun icon
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
            ) : (
              // Moon icon
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
              </svg>
            )}
          </button>
          <div className="text-sm font-medium text-gray-500 dark:text-gray-400 border border-gray-200 dark:border-slate-700 px-3 py-1 rounded-full">
             Admin Panel
          </div>
        </div>
      </div>
    </header>
  );
};

const AppContent = () => {
  const [router, setRouter] = useState<RouterState>({
    view: 'dashboard',
    params: {}
  });

  const navigate = (view: View, params: RouterState['params'] = {}) => {
    window.scrollTo(0, 0);
    setRouter({ view, params });
  };

  const renderView = () => {
    switch (router.view) {
      case 'dashboard':
        return <Dashboard navigate={navigate} />;
      case 'subject':
        if (!router.params.subjectId) return <Dashboard navigate={navigate} />;
        return <SubjectDetail subjectId={router.params.subjectId} navigate={navigate} />;
      case 'lecture':
        if (!router.params.subjectId || !router.params.lectureId) return <Dashboard navigate={navigate} />;
        return (
          <LectureDetail 
            subjectId={router.params.subjectId} 
            lectureId={router.params.lectureId} 
            navigate={navigate} 
          />
        );
      case 'editor':
        if (!router.params.subjectId) return <Dashboard navigate={navigate} />;
        return (
          <MCQEditor 
            subjectId={router.params.subjectId} 
            mcqId={router.params.mcqId} 
            navigate={navigate} 
          />
        );
      default:
        return <Dashboard navigate={navigate} />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-50 dark:bg-slate-900 text-gray-900 dark:text-slate-100 transition-colors duration-200">
      <Header navigate={(v) => navigate(v)} />

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {renderView()}
      </main>

      {/* Footer */}
      <footer className="bg-white dark:bg-slate-900 border-t border-gray-200 dark:border-slate-800 mt-auto transition-colors duration-200">
        <div className="max-w-7xl mx-auto px-4 py-6 text-center text-gray-400 dark:text-slate-600 text-sm">
          &copy; {new Date().getFullYear()} MutahQBank. All rights reserved.
        </div>
      </footer>
    </div>
  );
};

const App = () => {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
};

export default App;