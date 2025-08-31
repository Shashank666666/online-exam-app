import React, { useMemo } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useExam, Exam, ExamResult } from '../contexts/ExamContext';
import { Trophy, Clock, CheckCircle, XCircle, Trash2 } from 'lucide-react';
import { useLocation } from 'react-router-dom';

const ExamResults: React.FC = () => {
  const { user } = useAuth();
  const { results, exams, deleteResult } = useExam();
  const location = useLocation();
  
  // Get examId from URL query params if provided (for teacher view)
  const urlParams = new URLSearchParams(location.search);
  const specificExamId = urlParams.get('examId');

  // Filter results based on user role and examId
  const filteredResults = useMemo(() => {
    if (user?.role === 'teacher') {
      if (specificExamId) {
        // Teacher viewing results for a specific exam
        return results.filter((result: ExamResult) => result.examId === specificExamId);
      } else {
        // Teacher viewing all results
        return results;
      }
    } else {
      // Student viewing their own results
      return results.filter((result: ExamResult) => result.userId === user?.id);
    }
  }, [results, user?.id, user?.role, specificExamId]);

  const userResults = filteredResults;
  const isTeacherView = user?.role === 'teacher';
  const examTitle = specificExamId ? exams.find((e: Exam) => e.id === specificExamId)?.title : null;

  const handleDeleteResult = async (resultId: string) => {
    if (window.confirm('Are you sure you want to delete this result? This action cannot be undone.')) {
      await deleteResult(resultId);
    }
  };

  if (userResults.length === 0) {
    return (
      <div className="text-center py-12">
        <Trophy className="mx-auto h-12 w-12 text-gray-400" />
        <h2 className="mt-4 text-lg font-medium text-gray-900">
          {isTeacherView ? 'No results for this exam yet' : 'No exam results yet'}
        </h2>
        <p className="mt-2 text-gray-600">
          {isTeacherView 
            ? 'Results will appear here as students complete the exam.' 
            : 'Complete some exams to see your results here.'
          }
        </p>
      </div>
    );
  }

  const getGradeColor = (percentage: number) => {
    if (percentage >= 90) return 'text-green-600 bg-green-100';
    if (percentage >= 80) return 'text-blue-600 bg-blue-100';
    if (percentage >= 70) return 'text-yellow-600 bg-yellow-100';
    if (percentage >= 60) return 'text-orange-600 bg-orange-100';
    return 'text-red-600 bg-red-100';
  };

  const getGrade = (percentage: number) => {
    if (percentage >= 90) return 'A';
    if (percentage >= 80) return 'B';
    if (percentage >= 70) return 'C';
    if (percentage >= 60) return 'D';
    return 'F';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg shadow p-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">
          {specificExamId ? `Results for "${examTitle}"` : (isTeacherView ? 'All Exam Results' : 'Exam Results')}
        </h1>
        <p className="text-gray-600">
          {specificExamId 
            ? 'View student performance for this exam.' 
            : (isTeacherView 
              ? 'View all student performance across all exams.' 
              : 'View your performance across all completed exams.'
            )
          }
        </p>
      </div>

      {/* Results Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <Trophy className="h-8 w-8 text-yellow-600" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">
                {isTeacherView ? 'Total Submissions' : 'Total Exams'}
              </p>
              <p className="text-2xl font-semibold text-gray-900">
                {userResults.length}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <CheckCircle className="h-8 w-8 text-green-600" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Average Score</p>
              <p className="text-2xl font-semibold text-gray-900">
                {userResults.length > 0 
                  ? (userResults.reduce((acc: number, result: ExamResult) => acc + result.percentage, 0) / userResults.length).toFixed(1)
                  : '0'
                }%
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <Clock className="h-8 w-8 text-blue-600" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Latest Exam</p>
              <p className="text-2xl font-semibold text-gray-900">
                {userResults.length > 0 
                  ? new Date(userResults[userResults.length - 1].completedAt).toLocaleDateString()
                  : 'N/A'
                }
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Detailed Results */}
      <div className="bg-white rounded-lg shadow">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-medium text-gray-900">
            {specificExamId ? 'Student Submissions' : (isTeacherView ? 'All Results' : 'Exam History')}
          </h2>
        </div>
        <div className="p-6">
          <div className="space-y-4">
            {userResults.map((result: ExamResult, index: number) => {
              const exam = exams.find((e: Exam) => e.id === result.examId);
              const gradeColor = getGradeColor(result.percentage);
              const grade = getGrade(result.percentage);

              return (
                <div key={result.id} className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="text-lg font-medium text-gray-900">
                        {isTeacherView ? result.userName : (exam?.title || 'Unknown Exam')}
                      </h3>
                      <p className="text-sm text-gray-500">
                        {isTeacherView 
                          ? `${exam?.title || 'Unknown Exam'} • Submitted on ${new Date(result.completedAt).toLocaleDateString()} at ${new Date(result.completedAt).toLocaleTimeString()}`
                          : `Completed on ${new Date(result.completedAt).toLocaleDateString()} at ${new Date(result.completedAt).toLocaleTimeString()}`
                        }
                      </p>
                    </div>
                    <div className="flex items-center space-x-3">
                      <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${gradeColor}`}>
                        Grade: {grade}
                      </div>
                      {isTeacherView && (
                        <button
                          onClick={() => handleDeleteResult(result.id)}
                          className="inline-flex items-center px-2 py-1 border border-red-300 text-sm leading-4 font-medium rounded-md text-red-700 bg-white hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                          title="Delete result"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                    <div className="text-center">
                      <p className="text-sm font-medium text-gray-500">Score</p>
                      <p className="text-2xl font-bold text-gray-900">
                        {result.score}/{result.totalPoints}
                      </p>
                    </div>
                    <div className="text-center">
                      <p className="text-sm font-medium text-gray-500">Percentage</p>
                      <p className="text-2xl font-bold text-gray-900">
                        {result.percentage.toFixed(1)}%
                      </p>
                    </div>
                    <div className="text-center">
                      <p className="text-sm font-medium text-gray-500">Questions</p>
                      <p className="text-2xl font-bold text-gray-900">
                        {result.answers.length}
                      </p>
                    </div>
                  </div>

                  {/* Question Breakdown */}
                  {exam && (
                    <div className="border-t pt-4">
                      <h4 className="text-sm font-medium text-gray-700 mb-3">Question Breakdown</h4>
                      <div className="space-y-2">
                        {result.answers.map((answer: { questionId: string; answer: string | string[] }, answerIndex: number) => {
                          const question = exam.questions.find((q: any) => q.id === answer.questionId);
                          const isCorrect = question?.correctAnswer === answer.answer;
                          
                          return (
                            <div
                              key={answerIndex}
                              className={`flex items-center justify-between p-3 rounded-lg ${
                                isCorrect ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'
                              }`}
                            >
                              <div className="flex items-center space-x-3">
                                {isCorrect ? (
                                  <CheckCircle className="h-5 w-5 text-green-600" />
                                ) : (
                                  <XCircle className="h-5 w-5 text-red-600" />
                                )}
                                <div>
                                  <p className="text-sm font-medium text-gray-900">
                                    Question {answerIndex + 1}
                                  </p>
                                  <p className="text-xs text-gray-500">
                                    Points: {question?.points || 0}
                                  </p>
                                </div>
                              </div>
                              <div className="text-right">
                                <p className="text-sm text-gray-600">
                                  Your answer: {Array.isArray(answer.answer) ? answer.answer.join(', ') : answer.answer}
                                </p>
                                {!isCorrect && question?.correctAnswer && (
                                  <p className="text-xs text-green-600">
                                    Correct: {question.correctAnswer}
                                  </p>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Performance Chart Placeholder */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-medium text-gray-900 mb-4">Performance Trend</h2>
        <div className="h-64 bg-gray-50 rounded-lg flex items-center justify-center">
          <p className="text-gray-500">Performance chart would be displayed here</p>
        </div>
      </div>
    </div>
  );
};

export default ExamResults;
