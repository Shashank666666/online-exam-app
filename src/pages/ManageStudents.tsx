import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useExam } from '../contexts/ExamContext';
import { Users, Mail, Calendar, BookOpen, Trash2, Search, Filter } from 'lucide-react';

interface Student {
  id: string;
  name: string;
  email: string;
  role: string;
  createdAt: string;
  updatedAt?: string;
}

const ManageStudents: React.FC = () => {
  const { user } = useAuth();
  const { results, exams } = useExam();
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<'name' | 'email' | 'createdAt' | 'examsTaken' | 'lastActivity'>('name');
  const [filterBy, setFilterBy] = useState<'all' | 'active' | 'inactive'>('all');

  useEffect(() => {
    fetchStudents();
  }, [results]); // Re-fetch when results change to ensure stats are up to date

  // Force component re-render when results change to update last activity
  useEffect(() => {
    // This will trigger a re-render when results array changes
    // which ensures last activity dates are recalculated
  }, [results.length, results]);

  const fetchStudents = async () => {
    try {
      const response = await fetch('http://localhost:8081/users');
      if (response.ok) {
        const data = await response.json();
        const studentUsers = data.users.filter((u: Student) => u.role === 'student');
        setStudents(studentUsers);
      }
    } catch (error) {
      console.error('Failed to fetch students:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStudentStats = useMemo(() => {
    return (studentId: string) => {
      const studentResults = results.filter(result => result.userId === studentId);
      const examsTaken = studentResults.length;
      const averageScore = examsTaken > 0 
        ? studentResults.reduce((sum, result) => sum + result.percentage, 0) / examsTaken 
        : 0;
      const lastExamDate = examsTaken > 0 
        ? new Date(Math.max(...studentResults.map(r => new Date(r.completedAt).getTime())))
        : null;

      return {
        examsTaken,
        averageScore: Math.round(averageScore * 10) / 10,
        lastExamDate
      };
    };
  }, [results]); // Memoize based on results array

  const handleDeleteStudent = async (studentId: string, studentName: string) => {
    const studentStats = getStudentStats(studentId);
    const confirmMessage = studentStats.examsTaken > 0 
      ? `Are you sure you want to delete student "${studentName}"?\n\nThis will also delete ${studentStats.examsTaken} exam result(s). This action cannot be undone.`
      : `Are you sure you want to delete student "${studentName}"? This action cannot be undone.`;
    
    if (window.confirm(confirmMessage)) {
      try {
        // First delete all student's results
        const studentResults = results.filter(result => result.userId === studentId);
        for (const result of studentResults) {
          await fetch(`http://localhost:8081/results/${result.id}`, {
            method: 'DELETE'
          });
        }

        // Then delete the student user
        const response = await fetch(`http://localhost:8081/users/${studentId}`, {
          method: 'DELETE'
        });

        if (response.ok) {
          setStudents(prev => prev.filter(s => s.id !== studentId));
          alert(`Student "${studentName}" and their exam results have been deleted successfully.`);
        } else {
          throw new Error('Failed to delete student');
        }
      } catch (error) {
        console.error('Error deleting student:', error);
        alert('Failed to delete student. Please try again.');
      }
    }
  };

  const filteredAndSortedStudents = useMemo(() => {
    return students
      .filter(student => {
        const matchesSearch = student.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            student.email.toLowerCase().includes(searchTerm.toLowerCase());
        
        if (filterBy === 'all') return matchesSearch;
        
        const stats = getStudentStats(student.id);
        if (filterBy === 'active') return matchesSearch && stats.examsTaken > 0;
        if (filterBy === 'inactive') return matchesSearch && stats.examsTaken === 0;
        
        return matchesSearch;
      })
      .sort((a, b) => {
        switch (sortBy) {
          case 'name':
            return a.name.localeCompare(b.name);
          case 'email':
            return a.email.localeCompare(b.email);
          case 'createdAt':
            return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
          case 'examsTaken':
            return getStudentStats(b.id).examsTaken - getStudentStats(a.id).examsTaken;
          case 'lastActivity':
            const aLastDate = getStudentStats(a.id).lastExamDate;
            const bLastDate = getStudentStats(b.id).lastExamDate;
            if (!aLastDate && !bLastDate) return 0;
            if (!aLastDate) return 1; // Put students with no activity at the end
            if (!bLastDate) return -1;
            return bLastDate.getTime() - aLastDate.getTime(); // Most recent first
          default:
            return 0;
        }
      });
  }, [students, searchTerm, filterBy, sortBy, results]); // Added results dependency

  if (user?.role !== 'teacher' && user?.role !== 'admin') {
    return (
      <div className="text-center py-12">
        <h2 className="text-xl font-semibold text-gray-900">Access Denied</h2>
        <p className="text-gray-600 mt-2">You don't have permission to manage students.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Manage Students</h1>
            <p className="text-gray-600">View and manage all registered students</p>
          </div>
          <div className="flex items-center space-x-4">
            <div className="text-right">
              <p className="text-sm text-gray-500">Total Students</p>
              <p className="text-2xl font-bold text-blue-600">{students.length}</p>
            </div>
            <Users className="h-12 w-12 text-blue-600" />
          </div>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <Users className="h-8 w-8 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Total Students</p>
              <p className="text-2xl font-semibold text-gray-900">{students.length}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <BookOpen className="h-8 w-8 text-green-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Active Students</p>
              <p className="text-2xl font-semibold text-gray-900">
                {students.filter(s => getStudentStats(s.id).examsTaken > 0).length}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <Calendar className="h-8 w-8 text-purple-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Total Submissions</p>
              <p className="text-2xl font-semibold text-gray-900">{results.length}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <BookOpen className="h-8 w-8 text-orange-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Avg. Score</p>
              <p className="text-2xl font-semibold text-gray-900">
                {results.length > 0 
                  ? Math.round((results.reduce((sum, r) => sum + r.percentage, 0) / results.length) * 10) / 10
                  : 0}%
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters and Search */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
          <div className="flex items-center space-x-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search students..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            
            <div className="flex items-center space-x-2">
              <Filter className="h-4 w-4 text-gray-400" />
              <select
                value={filterBy}
                onChange={(e) => setFilterBy(e.target.value as 'all' | 'active' | 'inactive')}
                className="border border-gray-300 rounded-md py-2 pl-3 pr-8 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="all">All Students</option>
                <option value="active">Active (taken exams)</option>
                <option value="inactive">Inactive (no exams)</option>
              </select>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <span className="text-sm text-gray-500">Sort by:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'name' | 'email' | 'createdAt' | 'examsTaken' | 'lastActivity')}
              className="border border-gray-300 rounded-md py-2 pl-3 pr-8 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="name">Name</option>
              <option value="email">Email</option>
              <option value="createdAt">Registration Date</option>
              <option value="examsTaken">Exams Taken</option>
              <option value="lastActivity">Last Activity</option>
            </select>
          </div>
        </div>
      </div>

      {/* Students List */}
      <div className="bg-white rounded-lg shadow">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-medium text-gray-900">
            Students ({filteredAndSortedStudents.length} of {students.length})
          </h2>
          {(searchTerm || filterBy !== 'all') && (
            <p className="text-sm text-gray-500 mt-1">
              {searchTerm && `Searching for "${searchTerm}"`}
              {searchTerm && filterBy !== 'all' && ' • '}
              {filterBy !== 'all' && `Showing ${filterBy} students`}
            </p>
          )}
        </div>
        <div className="overflow-x-auto">
          {loading ? (
            <div className="p-6 text-center">
              <p className="text-gray-500">Loading students...</p>
            </div>
          ) : filteredAndSortedStudents.length === 0 ? (
            <div className="p-6 text-center">
              <Users className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No students found</h3>
              <p className="mt-1 text-sm text-gray-500">
                {searchTerm || filterBy !== 'all' 
                  ? 'Try adjusting your search term or filters.' 
                  : 'No students have registered yet.'}
              </p>
              {(searchTerm || filterBy !== 'all') && (
                <button
                  onClick={() => {
                    setSearchTerm('');
                    setFilterBy('all');
                  }}
                  className="mt-2 text-sm text-blue-600 hover:text-blue-500 underline"
                >
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Student
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Contact
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Registration
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Exam Performance
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Last Activity
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredAndSortedStudents.map((student) => {
                  const stats = getStudentStats(student.id);
                  return (
                    <tr key={student.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="flex-shrink-0 h-10 w-10">
                            <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center">
                              <span className="text-sm font-medium text-blue-800">
                                {student.name.charAt(0).toUpperCase()}
                              </span>
                            </div>
                          </div>
                          <div className="ml-4">
                            <div className="text-sm font-medium text-gray-900">{student.name}</div>
                            <div className="text-sm text-gray-500">ID: {student.id}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <Mail className="h-4 w-4 text-gray-400 mr-2" />
                          <span className="text-sm text-gray-900">{student.email}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <Calendar className="h-4 w-4 text-gray-400 mr-2" />
                          <span className="text-sm text-gray-900">
                            {new Date(student.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          <div>{stats.examsTaken} exams taken</div>
                          {stats.examsTaken > 0 && (
                            <div className="text-xs text-gray-500">
                              Avg: {stats.averageScore}%
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {stats.lastExamDate ? (
                          <div>
                            <div>{stats.lastExamDate.toLocaleDateString()}</div>
                            <div className="text-xs text-gray-400">
                              {stats.lastExamDate.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                            </div>
                          </div>
                        ) : (
                          <span className="text-gray-400">No activity</span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <button
                          onClick={() => handleDeleteStudent(student.id, student.name)}
                          className="text-red-600 hover:text-red-900 flex items-center"
                          title="Delete student and all their exam results"
                        >
                          <Trash2 className="h-4 w-4 mr-1" />
                          Delete
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};

export default ManageStudents;