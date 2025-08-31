import React from 'react';
import { Clock, Calendar, Users } from 'lucide-react';

interface ExamScheduleProps {
  startTime?: string;
  endTime?: string;
  maxAttempts: number;
  duration: number;
}

const ExamSchedule: React.FC<ExamScheduleProps> = ({
  startTime,
  endTime,
  maxAttempts,
  duration
}) => {
  return (
    <div className="bg-white rounded-lg shadow p-4">
      <h3 className="text-lg font-medium text-gray-900 mb-4">Exam Schedule</h3>
      <div className="space-y-3">
        <div className="flex items-center space-x-3">
          <Calendar className="h-5 w-5 text-blue-600" />
          <div>
            <p className="text-sm font-medium text-gray-700">Start Time</p>
            <p className="text-sm text-gray-500">
              {startTime ? new Date(startTime).toLocaleString() : 'Not scheduled'}
            </p>
          </div>
        </div>
        
        <div className="flex items-center space-x-3">
          <Calendar className="h-5 w-5 text-red-600" />
          <div>
            <p className="text-sm font-medium text-gray-700">End Time</p>
            <p className="text-sm text-gray-500">
              {endTime ? new Date(endTime).toLocaleString() : 'No end time'}
            </p>
          </div>
        </div>
        
        <div className="flex items-center space-x-3">
          <Clock className="h-5 w-5 text-green-600" />
          <div>
            <p className="text-sm font-medium text-gray-700">Duration</p>
            <p className="text-sm text-gray-500">{duration} minutes</p>
          </div>
        </div>
        
        <div className="flex items-center space-x-3">
          <Users className="h-5 w-5 text-purple-600" />
          <div>
            <p className="text-sm font-medium text-gray-700">Max Attempts</p>
            <p className="text-sm text-gray-500">{maxAttempts} attempt{maxAttempts > 1 ? 's' : ''}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ExamSchedule;
