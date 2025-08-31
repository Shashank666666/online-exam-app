import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useExam, ExamResult } from '../contexts/ExamContext';
import { Clock, ArrowLeft, ArrowRight, Check } from 'lucide-react';

const TakeExam: React.FC = () => {
  const { examId } = useParams<{ examId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { getExam, submitExam, loading, error, results } = useExam();
  
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState<{ [key: string]: string | string[] }>({});
  const [timeLeft, setTimeLeft] = useState(0);
  const [examStarted, setExamStarted] = useState(false);
  const [showConfirmSubmit, setShowConfirmSubmit] = useState(false);

  const exam = examId ? getExam(examId) : undefined;

  useEffect(() => {
    if (exam && !examStarted) {
      setTimeLeft(exam.duration * 60); // Convert minutes to seconds
      setExamStarted(true);
    }
  }, [exam, examStarted]);

  useEffect(() => {
    if (!examStarted || timeLeft <= 0 || !exam) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          // Auto-submit when time runs out
          if (user && exam) {
            const answersArray = Object.entries(answers).map(([questionId, answer]) => ({
              questionId,
              answer
            }));
            submitExam(exam.id, answersArray, user.id, user.name).then(() => {
              navigate('/results');
            });
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [examStarted, timeLeft, answers, exam, submitExam, user, navigate]);

  if (!exam) {
    return (
      <div className="text-center py-12">
        <h2 className="text-xl font-semibold text-gray-900">Exam not found</h2>
        <p className="text-gray-600 mt-2">The exam you're looking for doesn't exist.</p>
      </div>
    );
  }

  // Prevent re-taking if result exists for current user
  const hasCompleted = results?.some((r: ExamResult) => r.examId === exam.id && r.userId === (user?.id));
  if (hasCompleted) {
    return (
      <div className="max-w-2xl mx-auto bg-white rounded-lg shadow p-6 text-center">
        <h2 className="text-xl font-semibold text-gray-900 mb-2">Exam already completed</h2>
        <p className="text-gray-600">You have already submitted this exam. You can view your score in the Results page.</p>
      </div>
    );
  }

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleAnswerChange = (questionId: string, answer: string | string[]) => {
    setAnswers(prev => ({
      ...prev,
      [questionId]: answer
    }));
  };

  const handleSubmitExam = async () => {
    if (!user || !exam) return;
    
    const answersArray = Object.entries(answers).map(([questionId, answer]) => ({
      questionId,
      answer
    }));

    await submitExam(exam.id, answersArray, user.id, user.name);
    navigate('/results');
  };

  const currentQuestionData = exam.questions[currentQuestion];
  const isLastQuestion = currentQuestion === exam.questions.length - 1;
  const isFirstQuestion = currentQuestion === 0;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header with timer */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{exam.title}</h1>
            <p className="text-gray-600">{exam.description}</p>
          </div>
          <div className="flex items-center space-x-4">
            <div className="text-right">
              <div className="text-sm text-gray-500">Time Remaining</div>
              <div className={`text-2xl font-bold ${
                timeLeft < 300 ? 'text-red-600' : 'text-gray-900'
              }`}>
                {formatTime(timeLeft)}
              </div>
            </div>
            <Clock className={`h-8 w-8 ${timeLeft < 300 ? 'text-red-600' : 'text-gray-400'}`} />
          </div>
        </div>

        {/* Progress bar */}
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div 
            className="bg-blue-600 h-2 rounded-full transition-all duration-300"
            style={{ width: `${((currentQuestion + 1) / exam.questions.length) * 100}%` }}
          />
        </div>
        
        <div className="flex justify-between text-sm text-gray-500 mt-2">
          <span>Question {currentQuestion + 1} of {exam.questions.length}</span>
          <span>{Object.keys(answers).length} answered</span>
        </div>
      </div>

      {/* Question */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="mb-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            Question {currentQuestion + 1}
          </h2>
          <p className="text-lg text-gray-700 mb-4">{currentQuestionData.text}</p>
          <div className="text-sm text-gray-500">
            Points: {currentQuestionData.points}
          </div>
        </div>

        {/* Question Options */}
        <div className="space-y-4">
          {currentQuestionData.type === 'multiple-choice' && currentQuestionData.options && (
            <div className="space-y-3">
              {currentQuestionData.options.map((option: string, index: number) => (
                <label
                  key={index}
                  className={`flex items-center p-4 border rounded-lg cursor-pointer transition-colors ${
                    answers[currentQuestionData.id] === option
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <input
                    type="radio"
                    name={`question-${currentQuestionData.id}`}
                    value={option}
                    checked={answers[currentQuestionData.id] === option}
                    onChange={(e) => handleAnswerChange(currentQuestionData.id, e.target.value)}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
                  />
                  <span className="ml-3 text-gray-700">{option}</span>
                </label>
              ))}
            </div>
          )}

          {currentQuestionData.type === 'true-false' && (
            <div className="space-y-3">
              {['true', 'false'].map((option) => (
                <label
                  key={option}
                  className={`flex items-center p-4 border rounded-lg cursor-pointer transition-colors ${
                    answers[currentQuestionData.id] === option
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <input
                    type="radio"
                    name={`question-${currentQuestionData.id}`}
                    value={option}
                    checked={answers[currentQuestionData.id] === option}
                    onChange={(e) => handleAnswerChange(currentQuestionData.id, e.target.value)}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
                  />
                  <span className="ml-3 text-gray-700 capitalize">{option}</span>
                </label>
              ))}
            </div>
          )}

          {currentQuestionData.type === 'essay' && (
            <textarea
              value={answers[currentQuestionData.id] as string || ''}
              onChange={(e) => handleAnswerChange(currentQuestionData.id, e.target.value)}
              rows={6}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              placeholder="Type your answer here..."
            />
          )}
        </div>
      </div>

      {/* Navigation */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center justify-between">
          <button
            onClick={() => setCurrentQuestion(prev => Math.max(0, prev - 1))}
            disabled={isFirstQuestion}
            className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Previous
          </button>

          <div className="flex space-x-2">
            {!isLastQuestion ? (
              <button
                onClick={() => setCurrentQuestion(prev => prev + 1)}
                className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                Next
                <ArrowRight className="h-4 w-4 ml-2" />
              </button>
            ) : (
              <button
                onClick={() => setShowConfirmSubmit(true)}
                className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
              >
                <Check className="h-4 w-4 mr-2" />
                Submit Exam
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Question Navigation */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Question Navigation</h3>
        <div className="grid grid-cols-5 md:grid-cols-10 gap-2">
          {exam.questions.map((_: unknown, index: number) => (
            <button
              key={index}
              onClick={() => setCurrentQuestion(index)}
              className={`p-2 text-sm font-medium rounded ${
                index === currentQuestion
                  ? 'bg-blue-600 text-white'
                  : answers[exam.questions[index].id]
                  ? 'bg-green-100 text-green-800 border border-green-300'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {index + 1}
            </button>
          ))}
        </div>
      </div>

      {/* Confirm Submit Modal */}
      {showConfirmSubmit && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Submit Exam</h3>
            <p className="text-gray-600 mb-6">
              Are you sure you want to submit your exam? This action cannot be undone.
            </p>
            <div className="flex justify-end space-x-4">
              <button
                onClick={() => setShowConfirmSubmit(false)}
                className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmitExam}
                disabled={loading}
                className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-red-600 hover:bg-red-700 disabled:opacity-50"
              >
                {loading ? 'Submitting...' : 'Submit Exam'}
              </button>
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md">
          {error}
        </div>
      )}
    </div>
  );
};

export default TakeExam;
