import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useExam } from '../contexts/ExamContext';
import { Question, Exam } from '../contexts/ExamContext';
import { Plus, Trash2, Save } from 'lucide-react';

const CreateExam: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { createExam, loading, error } = useExam();
  
  const [examData, setExamData] = useState({
    title: '',
    description: '',
    duration: 60,
    isActive: true,
    startTime: '',
    endTime: '',
    maxAttempts: 1,
    passingScore: 70,
    instructions: ''
  });
  
  const [questions, setQuestions] = useState<Question[]>([
    {
      id: '1',
      text: '',
      type: 'multiple-choice' as const,
      options: ['', '', '', ''],
      correctAnswer: '',
      points: 10,
      explanation: '',
      tags: []
    }
  ]);

  const [questionTemplates] = useState([
    { type: 'multiple-choice', label: 'Multiple Choice', icon: '☑️' },
    { type: 'true-false', label: 'True/False', icon: '✅' },
    { type: 'essay', label: 'Essay', icon: '📝' },
    { type: 'short-answer', label: 'Short Answer', icon: '✍️' },
    { type: 'fill-blank', label: 'Fill in the Blank', icon: '⬜' },
    { type: 'matching', label: 'Matching', icon: '🔗' }
  ]);

  const handleExamDataChange = (field: string, value: string | number | boolean) => {
    setExamData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const addQuestion = (type: string = 'multiple-choice') => {
    const newQuestion: Question = {
      id: (questions.length + 1).toString(),
      text: '',
      type: type as any,
      options: type === 'multiple-choice' ? ['', '', '', ''] : type === 'true-false' ? ['True', 'False'] : [],
      correctAnswer: '',
      points: 10,
      explanation: '',
      tags: []
    };
    setQuestions([...questions, newQuestion]);
  };

  const duplicateQuestion = (index: number) => {
    const questionToDuplicate = questions[index];
    const newQuestion: Question = {
      ...questionToDuplicate,
      id: (questions.length + 1).toString(),
      text: questionToDuplicate.text + ' (Copy)'
    };
    setQuestions([...questions, newQuestion]);
  };

  const removeQuestion = (index: number) => {
    if (questions.length > 1) {
      setQuestions(questions.filter((_, i) => i !== index));
    }
  };

  const updateQuestion = (index: number, field: string, value: any) => {
    const updatedQuestions = [...questions];
    updatedQuestions[index] = {
      ...updatedQuestions[index],
      [field]: value
    };
    setQuestions(updatedQuestions);
  };

  const updateOption = (questionIndex: number, optionIndex: number, value: string) => {
    const updatedQuestions = [...questions];
    updatedQuestions[questionIndex].options![optionIndex] = value;
    setQuestions(updatedQuestions);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user) return;

    const examToCreate: Omit<Exam, 'id' | 'createdAt'> = {
      ...examData,
      questions: questions.filter(q => q.text.trim() !== ''),
      createdBy: user.id,
      allowQuestionTimeLimit: false,
      autoAdvance: false,
      startTime: examData.startTime ? new Date(examData.startTime) : undefined,
      endTime: examData.endTime ? new Date(examData.endTime) : undefined
    };

    await createExam(examToCreate);
    navigate('/dashboard');
  };

  if (user?.role !== 'teacher' && user?.role !== 'admin') {
    return (
      <div className="text-center py-12">
        <h2 className="text-xl font-semibold text-gray-900">Access Denied</h2>
        <p className="text-gray-600 mt-2">You don't have permission to create exams.</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-white rounded-lg shadow p-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Create New Exam</h1>
        
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md mb-6">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Exam Basic Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Exam Title
              </label>
              <input
                type="text"
                required
                value={examData.title}
                onChange={(e) => handleExamDataChange('title', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                placeholder="Enter exam title"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Duration (minutes)
              </label>
              <input
                type="number"
                required
                min="1"
                value={examData.duration}
                onChange={(e) => handleExamDataChange('duration', parseInt(e.target.value))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>

          {/* Exam Schedule */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Start Date & Time
              </label>
              <input
                type="datetime-local"
                value={examData.startTime}
                onChange={(e) => handleExamDataChange('startTime', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                End Date & Time
              </label>
              <input
                type="datetime-local"
                value={examData.endTime}
                onChange={(e) => handleExamDataChange('endTime', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Max Attempts
              </label>
              <input
                type="number"
                min="1"
                max="10"
                value={examData.maxAttempts}
                onChange={(e) => handleExamDataChange('maxAttempts', parseInt(e.target.value))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Description
            </label>
            <textarea
              required
              value={examData.description}
              onChange={(e) => handleExamDataChange('description', e.target.value)}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              placeholder="Enter exam description"
            />
          </div>

          {/* Additional Exam Settings */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Passing Score (%)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={examData.passingScore}
                onChange={(e) => handleExamDataChange('passingScore', parseInt(e.target.value))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                placeholder="70"
              />
            </div>
            
            <div className="flex items-center">
              <input
                type="checkbox"
                id="isActive"
                checked={examData.isActive}
                onChange={(e) => handleExamDataChange('isActive', e.target.checked)}
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
              />
              <label htmlFor="isActive" className="ml-2 block text-sm text-gray-700">
                Exam is active and available to students
              </label>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Instructions (optional)
            </label>
            <textarea
              value={examData.instructions}
              onChange={(e) => handleExamDataChange('instructions', e.target.value)}
              rows={4}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              placeholder="Enter special instructions for students taking this exam..."
            />
          </div>

          {/* Questions */}
          <div className="space-y-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-medium text-gray-900">Questions</h2>
              
              {/* Question Type Templates */}
              <div className="relative group">
                <button
                  type="button"
                  className="inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                  <Plus className="h-4 w-4 mr-1" />
                  Add Question
                </button>
                
                {/* Dropdown for question types */}
                <div className="absolute right-0 top-full mt-1 w-64 bg-white border border-gray-200 rounded-md shadow-lg z-10 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200">
                  <div className="py-2">
                    {questionTemplates.map((template) => (
                      <button
                        key={template.type}
                        type="button"
                        onClick={() => addQuestion(template.type)}
                        className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center"
                      >
                        <span className="mr-2">{template.icon}</span>
                        {template.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {questions.map((question, index) => (
              <div key={question.id} className="border border-gray-200 rounded-lg p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-medium text-gray-900">Question {index + 1}</h3>
                  <div className="flex items-center space-x-2">
                    <button
                      type="button"
                      onClick={() => duplicateQuestion(index)}
                      className="text-blue-600 hover:text-blue-800 p-1"
                      title="Duplicate question"
                    >
                      <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                      </svg>
                    </button>
                    {questions.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeQuestion(index)}
                        className="text-red-600 hover:text-red-800 p-1"
                        title="Delete question"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Question Text
                    </label>
                    <textarea
                      required
                      value={question.text}
                      onChange={(e) => updateQuestion(index, 'text', e.target.value)}
                      rows={3}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Enter your question"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Question Type
                      </label>
                      <select
                        value={question.type}
                        onChange={(e) => updateQuestion(index, 'type', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                      >
                        <option value="multiple-choice">Multiple Choice</option>
                        <option value="true-false">True/False</option>
                        <option value="essay">Essay</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Points
                      </label>
                      <input
                        type="number"
                        required
                        min="1"
                        value={question.points}
                        onChange={(e) => updateQuestion(index, 'points', parseInt(e.target.value))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                  </div>

                                     {/* Options for multiple choice */}
                   {(question.type === 'multiple-choice' || question.type === 'true-false') && (
                     <div className="space-y-3">
                       <label className="block text-sm font-medium text-gray-700">
                         Options
                       </label>
                       {question.options?.map((option, optionIndex) => (
                         <div key={optionIndex} className="flex items-center space-x-3">
                           <input
                             type="text"
                             required
                             value={option}
                             onChange={(e) => updateOption(index, optionIndex, e.target.value)}
                             className="flex-1 px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                             placeholder={`Option ${optionIndex + 1}`}
                           />
                           <input
                             type="radio"
                             name={`correct-${index}`}
                             checked={question.correctAnswer === option}
                             onChange={() => updateQuestion(index, 'correctAnswer', option)}
                             className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
                           />
                         </div>
                       ))}
                     </div>
                   )}

                   {/* Fill in the blank */}
                   {question.type === 'fill-blank' && (
                     <div className="space-y-3">
                       <label className="block text-sm font-medium text-gray-700">
                         Correct Answer
                       </label>
                       <input
                         type="text"
                         required
                         value={question.correctAnswer || ''}
                         onChange={(e) => updateQuestion(index, 'correctAnswer', e.target.value)}
                         className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                         placeholder="Enter the correct answer"
                       />
                       <p className="text-sm text-gray-500">
                         Use ___ for blank spaces in the question text
                       </p>
                     </div>
                   )}

                   {/* Short answer */}
                   {question.type === 'short-answer' && (
                     <div className="space-y-3">
                       <label className="block text-sm font-medium text-gray-700">
                         Possible Answers (comma separated)
                       </label>
                       <input
                         type="text"
                         value={Array.isArray(question.correctAnswer) ? question.correctAnswer.join(', ') : question.correctAnswer || ''}
                         onChange={(e) => updateQuestion(index, 'correctAnswer', e.target.value.split(',').map(s => s.trim()))}
                         className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                         placeholder="answer1, answer2, answer3"
                       />
                     </div>
                   )}

                   {/* True/False options */}
                   {question.type === 'true-false' && (
                     <div className="space-y-3">
                       <label className="block text-sm font-medium text-gray-700">
                         Options
                       </label>
                       {['True', 'False'].map((option, optionIndex) => (
                         <div key={optionIndex} className="flex items-center space-x-3">
                           <input
                             type="text"
                             value={option}
                             readOnly
                             className="flex-1 px-3 py-2 border border-gray-300 rounded-md shadow-sm bg-gray-100 text-gray-600"
                           />
                           <input
                             type="radio"
                             name={`correct-${index}`}
                             checked={question.correctAnswer === option.toLowerCase()}
                             onChange={() => updateQuestion(index, 'correctAnswer', option.toLowerCase())}
                             className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
                           />
                         </div>
                       ))}
                     </div>
                   )}

                   {/* Explanation */}
                   <div>
                     <label className="block text-sm font-medium text-gray-700 mb-2">
                       Explanation (optional)
                     </label>
                     <textarea
                       value={question.explanation || ''}
                       onChange={(e) => updateQuestion(index, 'explanation', e.target.value)}
                       rows={2}
                       className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                       placeholder="Explain the correct answer..."
                     />
                   </div>

                   {/* Tags */}
                   <div>
                     <label className="block text-sm font-medium text-gray-700 mb-2">
                       Tags (optional)
                     </label>
                     <input
                       type="text"
                       value={Array.isArray(question.tags) ? question.tags.join(', ') : ''}
                       onChange={(e) => updateQuestion(index, 'tags', e.target.value.split(',').map(s => s.trim()))}
                       className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                       placeholder="tag1, tag2, tag3"
                     />
                   </div>
                </div>
              </div>
            ))}
          </div>

                     {/* Exam Summary */}
           <div className="bg-gray-50 rounded-lg p-6">
             <h3 className="text-lg font-medium text-gray-900 mb-4">Exam Summary</h3>
             <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
               <div>
                 <span className="font-medium text-gray-700">Total Questions:</span> {questions.filter(q => q.text.trim() !== '').length}
               </div>
               <div>
                 <span className="font-medium text-gray-700">Total Points:</span> {questions.filter(q => q.text.trim() !== '').reduce((sum, q) => sum + q.points, 0)}
               </div>
               <div>
                 <span className="font-medium text-gray-700">Duration:</span> {examData.duration} minutes
               </div>
               <div>
                 <span className="font-medium text-gray-700">Scheduled:</span> {examData.startTime ? new Date(examData.startTime).toLocaleString() : 'Not scheduled'}
               </div>
               <div>
                 <span className="font-medium text-gray-700">Ends:</span> {examData.endTime ? new Date(examData.endTime).toLocaleString() : 'No end time'}
               </div>
               <div>
                 <span className="font-medium text-gray-700">Max Attempts:</span> {examData.maxAttempts}
               </div>
             </div>
           </div>

           {/* Submit Button */}
           <div className="flex justify-end space-x-4">
             <button
               type="button"
               onClick={() => navigate('/dashboard')}
               className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
             >
               Cancel
             </button>
             <button
               type="submit"
               disabled={loading}
               className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
             >
               <Save className="h-4 w-4 mr-2" />
               {loading ? 'Creating...' : 'Create Exam'}
             </button>
           </div>
        </form>
      </div>
    </div>
  );
};

export default CreateExam;
