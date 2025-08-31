import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useExam } from '../contexts/ExamContext';
import { Clock, Users, FileText, Play, Trash2 } from 'lucide-react';

const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const { exams, results, removeExam, isSocketConnected, reconnectSocket, cleanupOrphanedResults } = useExam();
  const [userStats, setUserStats] = useState({ students: 0, teachers: 0, total: 0 });
  
  useEffect(() => {
    // Fetch user statistics
    const fetchUserStats = async () => {
      try {
        const response = await fetch('http://localhost:8081/users/stats');
        if (response.ok) {
          const stats = await response.json();
          setUserStats(stats);
        }
      } catch (_) {
        // Fallback to default values if backend unavailable
      }
    };
    
    fetchUserStats();
    
    // Refresh stats when results change (real-time updates)
    const interval = setInterval(fetchUserStats, 30000); // Refresh every 30 seconds
    return () => clearInterval(interval);
  }, [results]); // Add results as dependency to refresh when exam results change

  const availableExams = exams.filter(exam => exam.isActive);
  const userResults = results.filter(result => result.userId === user?.id);
  const allResults = results;
  
  // For teachers, show total completed exams across all students
  // For students, show their own completed exams
  const completedExamsCount = user?.role === 'teacher' ? allResults.length : userResults.length;

  const handleDeleteExam = async (examId: string) => {
    const exam = exams.find(e => e.id === examId);
    const relatedResults = allResults.filter(r => r.examId === examId);
    
    const confirmMessage = relatedResults.length > 0 
      ? `Are you sure you want to delete the exam "${exam?.title}"?\n\nThis will also delete ${relatedResults.length} completed result(s) from students. This action cannot be undone.`
      : `Are you sure you want to delete the exam "${exam?.title}"? This action cannot be undone.`;
    
    if (window.confirm(confirmMessage)) {
      console.log(`Deleting exam ${examId} with ${relatedResults.length} related results`);
      await removeExam(examId);
    }
  };

  const handleCleanupOrphanedResults = async () => {
    if (window.confirm('This will remove all exam results that no longer have a corresponding exam. Are you sure you want to continue?')) {
      try {
        const result = await cleanupOrphanedResults();
        if (result.cleaned > 0) {
          alert(`Successfully cleaned up ${result.cleaned} orphaned results.`);
        } else {
          alert('No orphaned results found. Database is clean.');
        }
      } catch (error) {
        alert('Failed to cleanup orphaned results. Please try again.');
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="bg-white rounded-lg shadow p-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">
          Welcome back, {user?.name}!
        </h1>
        <p className="text-gray-600">
          Ready to {user?.role === 'student' ? 'take some exams' : 'create and manage exams'}?
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <FileText className="h-8 w-8 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Available Exams</p>
              <p className="text-2xl font-semibold text-gray-900">
                {availableExams.length}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <Clock className="h-8 w-8 text-green-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Completed Exams</p>
              <p className="text-2xl font-semibold text-gray-900">
                {completedExamsCount}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <Users className="h-8 w-8 text-purple-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Total Students</p>
              <p className="text-2xl font-semibold text-gray-900">
                {userStats.students}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Available Exams */}
      <div className="bg-white rounded-lg shadow">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-medium text-gray-900">
            {user?.role === 'student' ? 'Available Exams' : 'Your Created Exams'}
          </h2>
        </div>
        <div className="p-6">
          {availableExams.length === 0 ? (
            <div className="text-center py-8">
              <FileText className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No exams available</h3>
              <p className="mt-1 text-sm text-gray-500">
                {user?.role === 'student' 
                  ? 'Check back later for new exams.' 
                  : 'Create your first exam to get started.'
                }
              </p>
              {user?.role === 'teacher' && (
                <div className="mt-6">
                  <Link
                    to="/create-exam"
                    className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                  >
                    Create Exam
                  </Link>
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {availableExams.map((exam) => (
                <div key={exam.id} className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-medium text-gray-900">{exam.title}</h3>
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                      Active
                    </span>
                  </div>
                  <p className="text-gray-600 text-sm mb-4">{exam.description}</p>
                  <div className="flex items-center text-sm text-gray-500 mb-4">
                    <Clock className="h-4 w-4 mr-1" />
                    {exam.duration} minutes
                  </div>
                  <div className="flex items-center text-sm text-gray-500 mb-4">
                    <FileText className="h-4 w-4 mr-1" />
                    {exam.questions.length} questions
                  </div>
                  <div className="flex justify-between items-center">
                    {user?.role === 'student' ? (
                      (() => {
                        const hasCompleted = userResults.some(result => result.examId === exam.id);
                        return hasCompleted ? (
                          <span className="inline-flex items-center px-3 py-2 text-sm leading-4 font-medium rounded-md text-green-700 bg-green-100">
                            ✓ Completed
                          </span>
                        ) : (
                          <Link
                            to={`/take-exam/${exam.id}`}
                            className="inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                          >
                            <Play className="h-4 w-4 mr-1" />
                            Start Exam
                          </Link>
                        );
                      })()
                    ) : (
                      <div className="flex items-center space-x-2">
                        <Link
                          to={`/results?examId=${exam.id}`}
                          className="inline-flex items-center px-3 py-2 border border-gray-300 text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                        >
                          View Results
                        </Link>
                        <button
                          onClick={() => handleDeleteExam(exam.id)}
                          className="inline-flex items-center px-3 py-2 border border-red-300 text-sm leading-4 font-medium rounded-md text-red-700 bg-white hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                          title="Delete exam"
                        >
                          <Trash2 className="h-4 w-4 mr-1" />
                          Delete
                        </button>
                      </div>
                    )}
                    <span className="text-xs text-gray-500">
                      {new Date(exam.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Results */}
      {user?.role === 'student' && userResults.length > 0 && (
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-medium text-gray-900">Recent Results</h2>
          </div>
          <div className="p-6">
            <div className="space-y-4">
              {userResults.slice(0, 5).map((result) => {
                const exam = exams.find(e => e.id === result.examId);
                return (
                  <div key={result.id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                    <div>
                      <h3 className="text-sm font-medium text-gray-900">
                        {exam?.title || 'Unknown Exam'}
                      </h3>
                      <p className="text-sm text-gray-500">
                        Completed on {new Date(result.completedAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium text-gray-900">
                        {result.percentage.toFixed(1)}%
                      </p>
                      <p className="text-sm text-gray-500">
                        {result.score}/{result.totalPoints} points
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
            {userResults.length > 5 && (
              <div className="mt-6 text-center">
                <Link
                  to="/results"
                  className="text-sm font-medium text-blue-600 hover:text-blue-500"
                >
                  View all results →
                </Link>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Live Results for Teachers */}
      {user?.role === 'teacher' && (
        <>
          {/* Socket Status Debug Panel */}
          <div className="bg-white rounded-lg shadow p-4 border-l-4 border-blue-500">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <div className={`w-3 h-3 rounded-full ${
                  isSocketConnected ? 'bg-green-500' : 'bg-red-500'
                }`} />
                <span className="text-sm font-medium">
                  Real-time Connection: {isSocketConnected ? 'Connected' : 'Disconnected'}
                </span>
              </div>
              <div className="flex items-center space-x-2">
                {!isSocketConnected && (
                  <button
                    onClick={() => {
                      console.log('Manually reconnecting socket...');
                      reconnectSocket();
                    }}
                    className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700"
                  >
                    Reconnect
                  </button>
                )}
                <button
                  onClick={handleCleanupOrphanedResults}
                  className="px-3 py-1 text-sm bg-yellow-600 text-white rounded hover:bg-yellow-700"
                  title="Clean up orphaned exam results"
                >
                  Cleanup
                </button>
              </div>
            </div>
            <p className="text-xs text-gray-600 mt-1">
              {isSocketConnected 
                ? 'New exam results will appear automatically when students submit.' 
                : 'Connection lost. Click Reconnect to restore real-time updates.'}
            </p>
            <p className="text-xs text-gray-500 mt-1">
              Cleanup removes orphaned results from deleted exams.
            </p>
          </div>
          
          {/* Live Results Section */}
          <div className="bg-white rounded-lg shadow">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <h2 className="text-lg font-medium text-gray-900">Live Results</h2>
              <span className="text-xs text-gray-500">Auto-updates in real time</span>
            </div>
          <div className="p-6">
            {allResults.length === 0 ? (
              <p className="text-sm text-gray-600">No results yet. They will appear here as students submit.</p>
            ) : (
              <div className="space-y-4">
                {allResults.slice(-10).reverse().map((result) => {
                  const exam = exams.find(e => e.id === result.examId);
                  return (
                    <div key={result.id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                      <div>
                        <h3 className="text-sm font-medium text-gray-900">
                          {exam?.title || 'Unknown Exam'}
                        </h3>
                        <p className="text-sm text-gray-500">
                          {result.userName} • {new Date(result.completedAt).toLocaleString()}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium text-gray-900">
                          {result.percentage.toFixed(1)}%
                        </p>
                        <p className="text-sm text-gray-500">
                          {result.score}/{result.totalPoints} points
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
          </div>
        </>
      )}
    </div>
  );
};

export default Dashboard;
