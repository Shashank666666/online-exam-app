import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { io } from 'socket.io-client';

export interface Question {
  id: string;
  text: string;
  type: 'multiple-choice' | 'true-false' | 'essay' | 'short-answer' | 'matching' | 'fill-blank';
  options?: string[];
  correctAnswer?: string | string[];
  points: number;
  timeLimit?: number; // Time limit in minutes for this question
  explanation?: string;
  tags?: string[];
}

export interface Exam {
  id: string;
  title: string;
  description: string;
  duration: number; // in minutes
  questions: Question[];
  createdBy: string;
  createdAt: Date;
  startTime?: Date;
  endTime?: Date;
  isActive: boolean;
  maxAttempts: number;
  passingScore?: number;
  instructions?: string;
  allowQuestionTimeLimit: boolean; // Whether to enforce individual question time limits
  autoAdvance: boolean; // Auto-advance to next question when time expires
}

export interface ExamResult {
  id: string;
  examId: string;
  userId: string;
  userName: string;
  score: number;
  totalPoints: number;
  percentage: number;
  completedAt: Date;
  answers: { questionId: string; answer: string | string[] }[];
}

interface ExamContextType {
  exams: Exam[];
  results: ExamResult[];
  loading: boolean;
  error: string | null;
  isSocketConnected: boolean;
  createExam: (exam: Omit<Exam, 'id' | 'createdAt'>) => Promise<void>;
  updateExam: (id: string, exam: Partial<Exam>) => Promise<void>;
  deleteExam: (id: string) => Promise<void>;
  getExam: (id: string) => Exam | undefined;
  submitExam: (examId: string, answers: { questionId: string; answer: string | string[] }[], userId: string, userName: string) => Promise<void>;
  getResults: () => ExamResult[];
  connectLive: () => void;
  removeExam: (id: string) => Promise<void>;
  deleteResult: (id: string) => Promise<void>;
  reconnectSocket: () => void;
  cleanupOrphanedResults: () => Promise<any>;
}

const ExamContext = createContext<ExamContextType | undefined>(undefined);

export const useExam = () => {
  const context = useContext(ExamContext);
  if (context === undefined) {
    throw new Error('useExam must be used within an ExamProvider');
  }
  return context;
};

interface ExamProviderProps {
  children: ReactNode;
}

export const ExamProvider: React.FC<ExamProviderProps> = ({ children }) => {
  const [exams, setExams] = useState<Exam[]>([]);
  const [results, setResults] = useState<ExamResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [socket, setSocket] = useState<any>(null);
  const [isSocketConnected, setIsSocketConnected] = useState(false);

  const connectLive = () => {
    if (socket) {
      console.log('Socket already exists, skipping connection');
      return;
    }
    
    console.log('Connecting to socket server...');
    const s = io('http://localhost:8081', {
      transports: ['websocket', 'polling'],
      timeout: 10000,
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 2000
    });
    
    s.on('connect', () => {
      console.log('Socket connected successfully:', s.id);
      setIsSocketConnected(true);
      s.emit('join', 'teachers'); // Join teachers room for teacher-specific events
      console.log('Joined teachers room');
    });
    
    s.on('disconnect', (reason) => {
      console.log('Socket disconnected:', reason);
      setIsSocketConnected(false);
      
      // Auto-reconnect if disconnected unexpectedly
      if (reason === 'io server disconnect') {
        // Server initiated disconnect, don't reconnect
        console.log('Server disconnected, not reconnecting');
      } else {
        // Client or network issue, attempt reconnect
        console.log('Attempting to reconnect...');
        setTimeout(() => {
          if (!s.connected) {
            s.connect();
          }
        }, 3000);
      }
    });
    
    s.on('connect_error', (error) => {
      console.error('Socket connection error:', error);
      setIsSocketConnected(false);
    });
    
    s.on('reconnect', (attemptNumber) => {
      console.log('Socket reconnected after', attemptNumber, 'attempts');
      setIsSocketConnected(true);
    });
    
    s.on('reconnect_error', (error) => {
      console.error('Socket reconnection failed:', error);
    });
    
    // Listen for new results
    s.on('result:new', (result: ExamResult) => {
      console.log('Received new result via socket:', result);
      setResults(prev => {
        const exists = prev.find(r => r.id === result.id);
        if (exists) {
          console.log('Result already exists, skipping:', result.id);
          return prev;
        }
        console.log('Adding new result to state:', result.id);
        return [...prev, result];
      });
    });
    
    // Listen for new exams
    s.on('exam:new', (exam: Exam) => {
      console.log('Received new exam via socket:', exam);
      setExams(prev => {
        const exists = prev.find(e => e.id === exam.id);
        return exists ? prev : [...prev, exam];
      });
    });
    
    // Listen for exam updates
    s.on('exam:updated', ({ id, exam }: { id: string; exam: Exam }) => {
      console.log('Received exam update via socket:', { id, exam });
      setExams(prev => prev.map(e => e.id === id ? exam : e));
    });
    
    // Listen for exam deletions
    s.on('exam:deleted', ({ id }: { id: string }) => {
      console.log('Received exam deletion via socket:', id);
      setExams(prev => prev.filter(e => e.id !== id));
    });
    
    // Listen for result deletions
    s.on('result:deleted', ({ id }: { id: string }) => {
      console.log('Received result deletion via socket:', id);
      setResults(prev => prev.filter(r => r.id !== id));
    });
    
    setSocket(s);
  };

  useEffect(() => {
    // Load from backend
    const fetchExams = async () => {
      try {
        console.log('Fetching exams from backend...');
        const res = await fetch('http://localhost:8081/exams');
        const data = await res.json();
        console.log('Fetched exams:', data.exams);
        setExams(data.exams || []);
      } catch (error) {
        console.error('Failed to fetch exams:', error);
      }
    };
    const fetchResults = async () => {
      try {
        console.log('Fetching results from backend...');
        const res = await fetch('http://localhost:8081/results');
        const data = await res.json();
        console.log('Fetched results:', data.results);
        setResults(data.results || []);
      } catch (error) {
        console.error('Failed to fetch results:', error);
      }
    };
    
    const initializeData = async () => {
      await fetchExams();
      await fetchResults();
      
      // Auto-cleanup orphaned results on load
      try {
        console.log('Auto-cleaning up orphaned results...');
        const response = await fetch('http://localhost:8081/cleanup/orphaned-results', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' }
        });
        
        if (response.ok) {
          const result = await response.json();
          if (result.cleaned > 0) {
            console.log(`Auto-cleaned ${result.cleaned} orphaned results`);
            // Refresh results after cleanup
            await fetchResults();
          }
        }
      } catch (error) {
        console.log('Auto-cleanup failed, continuing normally:', error);
      }
    };
    
    initializeData();
    
    // Auto-connect to socket for real-time updates with delay to ensure backend is ready
    const connectWithDelay = setTimeout(() => {
      connectLive();
    }, 1000);
    
    // Cleanup socket on unmount
    return () => {
      clearTimeout(connectWithDelay);
      if (socket) {
        console.log('Cleaning up socket connection');
        socket.disconnect();
        setSocket(null);
        setIsSocketConnected(false);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const createExam = async (examData: Omit<Exam, 'id' | 'createdAt'>) => {
    setLoading(true);
    setError(null);
    
    try {
      await new Promise(resolve => setTimeout(resolve, 500));
      
      const examToSend = {
        ...examData,
        // sensible defaults for new fields if not provided
        maxAttempts: examData.maxAttempts ?? 1,
        passingScore: examData.passingScore ?? 60,
        instructions: examData.instructions ?? '',
        allowQuestionTimeLimit: examData.allowQuestionTimeLimit ?? false,
        autoAdvance: examData.autoAdvance ?? false
      };
      
      // Send to backend first - let backend assign ID to avoid duplicates
      const response = await fetch('http://localhost:8081/exams', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(examToSend)
      });
      
      if (!response.ok) {
        throw new Error('Failed to create exam on server');
      }
      
      const newExam = await response.json();
      
      // Only update local state if not already added by socket
      setExams(prev => {
        const exists = prev.find(e => e.id === newExam.id);
        return exists ? prev : [...prev, newExam];
      });
    } catch (err) {
      setError('Failed to create exam');
    } finally {
      setLoading(false);
    }
  };

  const updateExam = async (id: string, examData: Partial<Exam>) => {
    setLoading(true);
    setError(null);
    
    try {
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // Send update to backend first
      const response = await fetch(`http://localhost:8081/exams/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(examData)
      });
      
      if (!response.ok) {
        throw new Error('Failed to update exam on server');
      }
      
      // Update local state
      setExams(prev => prev.map(exam => 
        exam.id === id ? { ...exam, ...examData } : exam
      ));
    } catch (err) {
      setError('Failed to update exam');
    } finally {
      setLoading(false);
    }
  };

  const deleteExam = async (id: string) => {
    setLoading(true);
    setError(null);
    
    try {
      await new Promise(resolve => setTimeout(resolve, 500));
      
      setExams(prev => prev.filter(exam => exam.id !== id));
    } catch (err) {
      setError('Failed to delete exam');
    } finally {
      setLoading(false);
    }
  };

  const getExam = (id: string) => {
    return exams.find(exam => exam.id === id);
  };

  const submitExam = async (examId: string, answers: { questionId: string; answer: string | string[] }[], userId: string, userName: string) => {
    setLoading(true);
    setError(null);
    
    try {
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const exam = getExam(examId);
      if (!exam) {
        throw new Error('Exam not found');
      }

      let score = 0;
      let totalPoints = 0;

      exam.questions.forEach(question => {
        totalPoints += question.points;
        const userAnswer = answers.find(a => a.questionId === question.id);
        
        if (userAnswer && question.correctAnswer) {
          if (question.type === 'multiple-choice' || question.type === 'true-false') {
            if (userAnswer.answer === question.correctAnswer) {
              score += question.points;
            }
          }
          // For essay questions, manual grading would be needed
        }
      });

      const percentage = totalPoints > 0 ? (score / totalPoints) * 100 : 0;

      const result: ExamResult = {
        id: Date.now().toString(),
        examId,
        userId,
        userName,
        score,
        totalPoints,
        percentage,
        completedAt: new Date(),
        answers
      };

      // Send to backend first for live broadcasting
      const response = await fetch('http://localhost:8081/results', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(result)
      });
      
      if (!response.ok) {
        throw new Error('Failed to submit exam to server');
      }
      
      // Only update local state if not already added by socket
      setResults(prev => {
        const exists = prev.find(r => r.id === result.id);
        return exists ? prev : [...prev, result];
      });
    } catch (err) {
      setError('Failed to submit exam');
    } finally {
      setLoading(false);
    }
  };

  const getResults = () => {
    return results;
  };

  const removeExam = async (id: string) => {
    setLoading(true);
    setError(null);
    try {
      console.log('Deleting exam and related results:', id);
      
      // Send delete request to backend (backend will handle cascade deletion)
      const response = await fetch(`http://localhost:8081/exams/${id}`, { method: 'DELETE' });
      
      if (!response.ok) {
        throw new Error('Failed to delete exam from server');
      }
      
      const responseData = await response.json();
      console.log('Cascade delete response:', responseData);
      
      // Remove exam from local state
      setExams(prev => prev.filter(e => e.id !== id));
      
      // Remove all related results from local state (cascade delete)
      setResults(prev => {
        const filteredResults = prev.filter(result => result.examId !== id);
        const deletedCount = prev.length - filteredResults.length;
        if (deletedCount > 0) {
          console.log(`Removed ${deletedCount} related results for exam ${id}`);
        }
        return filteredResults;
      });
      
    } catch (err) {
      console.error('Failed to delete exam:', err);
      setError('Failed to delete exam');
    } finally {
      setLoading(false);
    }
  };

  const deleteResult = async (id: string) => {
    setLoading(true);
    setError(null);
    try {
      await fetch(`http://localhost:8081/results/${id}`, { method: 'DELETE' });
      setResults(prev => prev.filter(r => r.id !== id));
    } catch (err) {
      setError('Failed to delete result');
    } finally {
      setLoading(false);
    }
  };

  const reconnectSocket = () => {
    console.log('Manual socket reconnection requested');
    if (socket) {
      console.log('Disconnecting existing socket...');
      socket.disconnect();
      setSocket(null);
      setIsSocketConnected(false);
    }
    
    // Wait a moment then reconnect
    setTimeout(() => {
      console.log('Attempting manual reconnection...');
      connectLive();
    }, 1000);
  };

  const cleanupOrphanedResults = async () => {
    setLoading(true);
    try {
      console.log('Cleaning up orphaned results...');
      const response = await fetch('http://localhost:8081/cleanup/orphaned-results', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      
      if (!response.ok) {
        throw new Error('Failed to cleanup orphaned results');
      }
      
      const result = await response.json();
      console.log('Cleanup result:', result);
      
      if (result.cleaned > 0) {
        // Refresh results from backend after cleanup
        const res = await fetch('http://localhost:8081/results');
        const data = await res.json();
        setResults(data.results || []);
        console.log(`Cleaned up ${result.cleaned} orphaned results`);
      }
      
      return result;
    } catch (err) {
      console.error('Failed to cleanup orphaned results:', err);
      setError('Failed to cleanup orphaned results');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const value = {
    exams,
    results,
    loading,
    error,
    isSocketConnected,
    createExam,
    updateExam,
    deleteExam,
    getExam,
    submitExam,
    getResults,
    connectLive,
    removeExam,
    deleteResult,
    reconnectSocket,
    cleanupOrphanedResults
  };

  return (
    <ExamContext.Provider value={value}>
      {children}
    </ExamContext.Provider>
  );
};
