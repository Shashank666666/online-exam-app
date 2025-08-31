import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ExamProvider } from './contexts/ExamContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import CreateExam from './pages/CreateExam';
import TakeExam from './pages/TakeExam';
import ExamResults from './pages/ExamResults';
import ManageStudents from './pages/ManageStudents';
import './App.css';

function App() {
  const portal = process.env.REACT_APP_PORTAL;
  return (
    <AuthProvider>
      <ExamProvider>
        <Router>
          <div className="app">
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/" element={<Layout />}>
                <Route index element={<Navigate to="/dashboard" replace />} />
                <Route path="dashboard" element={<Dashboard />} />
                {portal !== 'student' && (
                  <Route path="create-exam" element={<CreateExam />} />
                )}
                {portal !== 'student' && (
                  <Route path="manage-students" element={<ManageStudents />} />
                )}
                {portal !== 'teacher' && (
                  <Route path="take-exam/:examId" element={<TakeExam />} />
                )}
                <Route path="results" element={<ExamResults />} />
              </Route>
            </Routes>
          </div>
        </Router>
      </ExamProvider>
    </AuthProvider>
  );
}

export default App;
