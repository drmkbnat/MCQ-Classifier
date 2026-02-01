import { Subject, MCQ } from '../types';

export const initialSubjects: Subject[] = [
  {
    id: 'sub-1',
    name: 'Neuromedicine',
    lectures: [
      { id: 'lec-1', name: 'Introduction to Neurology' },
      { id: 'lec-2', name: 'Brain Anatomy' },
      { id: 'lec-3', name: 'Neural Pathways' },
    ],
    createdAt: Date.now(),
  },
  {
    id: 'sub-2',
    name: 'Cardiology',
    lectures: [
      { id: 'lec-4', name: 'Heart Structure' },
      { id: 'lec-5', name: 'ECG Basics' },
    ],
    createdAt: Date.now(),
  },
];

export const initialMCQs: MCQ[] = [
  {
    id: 'mcq-1',
    question: 'What is the primary function of the cerebellum?',
    options: [
      'Memory storage',
      'Heart rate regulation',
      'Balance and coordination',
      'Visual processing',
      'Language production'
    ],
    correctAnswerIndex: 2,
    explanation: '<p>The <strong>cerebellum</strong> is primarily responsible for motor control, including coordination, precision, and timing of movements, as well as balance.</p>',
    lectureId: 'lec-2',
    subjectId: 'sub-1',
    status: 'classified',
    createdAt: Date.now() - 100000,
    updatedAt: Date.now(),
  },
  {
    id: 'mcq-2',
    question: 'Which neurotransmitter is most associated with the "fight or flight" response?',
    options: [
      'Serotonin',
      'Dopamine',
      'Norepinephrine',
      'GABA',
      'Acetylcholine'
    ],
    correctAnswerIndex: 2,
    explanation: '<p><strong>Norepinephrine</strong> (noradrenaline) is key in the sympathetic nervous system response.</p>',
    lectureId: null,
    subjectId: 'sub-1',
    status: 'unclassified',
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: 'mcq-3',
    question: 'How many ventricles are there in the human brain?',
    options: [
      'Two',
      'Three',
      'Four',
      'Five',
      'Six'
    ],
    correctAnswerIndex: 2,
    explanation: '<p>There are <strong>four</strong> ventricles in the brain: two lateral ventricles, the third ventricle, and the fourth ventricle.</p>',
    lectureId: null,
    subjectId: 'sub-1',
    status: 'unclassified',
    createdAt: Date.now(),
    updatedAt: Date.now(),
  }
];