import React from 'react';
import { AttendanceRecord } from '../../types';

interface DetailedAttendanceViewProps {
  title: string;
  data: AttendanceRecord[];
  onBack: () => void;
}

const DetailedAttendanceView: React.FC<DetailedAttendanceViewProps> = ({ title, data, onBack }) => {
  return (
    <div className="bg-dark-2 p-6 rounded-2xl shadow-lg border border-dark-3 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6 gap-4">
        <h3 className="text-xl sm:text-2xl font-bold text-white">{title}</h3>
        <button
          onClick={onBack}
          className="bg-brand-secondary text-white hover:bg-opacity-80 font-bold py-2 px-4 rounded-lg transition-colors duration-300 flex items-center justify-center"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          Back to Dashboard
        </button>
      </div>
      <div className="overflow-x-auto">
        <div className="min-w-full inline-block align-middle">
            <div className="overflow-hidden border border-dark-3 rounded-lg">
                <table className="min-w-full divide-y divide-dark-3">
                <thead className="bg-dark-3">
                    <tr>
                    <th scope="col" className="py-3.5 pl-4 pr-3 text-left text-sm font-semibold text-white sm:pl-6">
                        Name
                    </th>
                    <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-white">
                        Status
                    </th>
                    <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-white">
                        Check-in Time
                    </th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-dark-3">
                    {data.map((person) => (
                    <tr key={person.name} className="hover:bg-dark-3/50">
                        <td className="whitespace-nowrap py-4 pl-4 pr-3 text-sm font-medium text-white sm:pl-6">
                        {person.name}
                        </td>
                        <td className="whitespace-nowrap px-3 py-4 text-sm">
                        <span
                            className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full
                            ${
                                person.status === 'Present'
                                ? 'bg-green-500/20 text-green-300'
                                : 'bg-red-500/20 text-red-300'
                            }`}
                        >
                            {person.status}
                        </span>
                        </td>
                        <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-400">
                        {person.checkInTime || 'N/A'}
                        </td>
                    </tr>
                    ))}
                </tbody>
                </table>
            </div>
        </div>
      </div>
       {data.length === 0 && (
            <div className="text-center py-10">
                <p className="text-gray-400">No attendance records found.</p>
            </div>
        )}
    </div>
  );
};

export default DetailedAttendanceView;