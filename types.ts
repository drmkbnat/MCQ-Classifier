
import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Subject, MCQ, Lecture } from './types';
import { initialSubjects, initialMCQs } from './services/mockData';

interface AppContextType {
  subjects: Subject[];
  mcqs: MCQ[];
  lastClassifiedId: string | null;
  darkMode: boolean;
  toggleDarkMode: () => void;
  addSubject: (name: string) => void;
  updateSubject: (id: string, name: string) => void;
  deleteSubject: (id: string) => void;
  addLecture: (subjectId: string, name: string) => void;
  addMCQ: (mcq: MCQ) => void;
  updateMCQ: (id: string, updates: Partial<MCQ>) => void;
  deleteMCQ: (id: string) => void;
  classifyMCQ: (mcqId: string, lectureId: string) => void;
  undoLastClassification: () => string | null;
  getMCQsBySubject: (subjectId: string) => MCQ[];
  getMCQsByLecture: (lectureId: string) => MCQ[];
  getSubject: (id: string) => Subject | undefined;
  getLecture: (subjectId: string, lectureId: string) => Lecture | undefined;
  getUnclassifiedMCQs: (subjectId: string) => MCQ[];
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  // Initialize state from localStorage or mock data
  const [subjects, setSubjects] = useState<Subject[]>(() => {
    const saved = localStorage.getItem('mcq-app-subjects');
    return saved ? JSON.parse(saved) : initialSubjects;
  });

  const [mcqs, setMCQs] = useState<MCQ[]>(() => {
    const saved = localStorage.getItem('mcq-app-mcqs');
    return saved ? JSON.parse(saved) : initialMCQs;
  });

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem('mcq-app-darkmode');
    return saved ? JSON.parse(saved) : false;
  });

  const [lastClassifiedId, setLastClassifiedId] = useState<string | null>(null);

  // Persistence effects
  useEffect(() => {
    localStorage.setItem('mcq-app-subjects', JSON.stringify(subjects));
  }, [subjects]);

  useEffect(() => {
    localStorage.setItem('mcq-app-mcqs', JSON.stringify(mcqs));
  }, [mcqs]);

  useEffect(() => {
    localStorage.setItem('mcq-app-darkmode', JSON.stringify(darkMode));
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  const toggleDarkMode = () => setDarkMode(prev => !prev);

  const addSubject = (name: string) => {
    const newSubject: Subject = {
      id: `sub-${Date.now()}`,
      name,
      lectures: [],
      createdAt: Date.now(),
    };
    setSubjects([...subjects, newSubject]);
  };

  const updateSubject = (id: string, name: string) => {
    setSubjects(prev => prev.map(s => s.id === id ? { ...s, name } : s));
  };

  const deleteSubject = (id: string) => {
    // Remove the subject
    setSubjects(prev => prev.filter(s => s.id !== id));
    // Cascade delete MCQs for this subject
    setMCQs(prev => prev.filter(m => m.subjectId !== id));
  };

  const addLecture = (subjectId: string, name: string) => {
    setSubjects(subjects.map(sub => {
      if (sub.id === subjectId) {
        return {
          ...sub,
          lectures: [...sub.lectures, { id: `lec-${Date.now()}`, name }]
        };
      }
      return sub;
    }));
  };

  const addMCQ = (mcq: MCQ) => {
    setMCQs(prev => [...prev, mcq]);
  };

  const updateMCQ = (id: string, updates: Partial<MCQ>) => {
    setMCQs(prev => prev.map(m => m.id === id ? { ...m, ...updates, updatedAt: Date.now() } : m));
  };

  const deleteMCQ = (id: string) => {
    setMCQs(prev => prev.filter(m => m.id !== id));
  };

  const classifyMCQ = (mcqId: string, lectureId: string) => {
    updateMCQ(mcqId, { lectureId, status: 'classified' });
    setLastClassifiedId(mcqId);
  };

  const undoLastClassification = () => {
    if (lastClassifiedId) {
      updateMCQ(lastClassifiedId, { status: 'unclassified', lectureId: null });
      const id = lastClassifiedId;
      setLastClassifiedId(null);
      return id;
    }
    return null;
  };

  const getMCQsBySubject = (subjectId: string) => mcqs.filter(m => m.subjectId === subjectId);
  
  const getMCQsByLecture = (lectureId: string) => mcqs.filter(m => m.lectureId === lectureId);
  
  const getSubject = (id: string) => subjects.find(s => s.id === id);
  
  const getLecture = (subjectId: string, lectureId: string) => {
    const subject = subjects.find(s => s.id === subjectId);
    return subject?.lectures.find(l => l.id === lectureId);
  };

  const getUnclassifiedMCQs = (subjectId: string) => 
    mcqs.filter(m => m.subjectId === subjectId && m.status === 'unclassified');

  return (
    <AppContext.Provider value={{
      subjects,
      mcqs,
      lastClassifiedId,
      darkMode,
      toggleDarkMode,
      addSubject,
      updateSubject,
      deleteSubject,
      addLecture,
      addMCQ,
      updateMCQ,
      deleteMCQ,
      classifyMCQ,
      undoLastClassification,
      getMCQsBySubject,
      getMCQsByLecture,
      getSubject,
      getLecture,
      getUnclassifiedMCQs
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useAppStore = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useAppStore must be used within an AppProvider');
  }
  return context;
};
