import React, { useState, useEffect } from 'react';
import { AttendanceLog } from '../../types';

interface ManualAttendanceModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (log: AttendanceLog) => void;
    log: AttendanceLog | null;
    activeGymId?: string;
}

const ManualAttendanceModal: React.FC<ManualAttendanceModalProps> = ({ isOpen, onClose, onSave, log, activeGymId }) => {
    const [status, setStatus] = useState<'Present' | 'Absent'>('Absent');
    const [checkInTime, setCheckInTime] = useState('');
    const [remarks, setRemarks] = useState('');

    useEffect(() => {
        if (log) {
            setStatus(log.status);
            setCheckInTime(log.checkInTime || '');
            setRemarks(log.remarks || '');
        }
    }, [log]);

    if (!isOpen || !log) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave({
            ...log,
            status,
            checkInTime: status === 'Present' ? checkInTime : undefined,
            remarks,
            gymId: log.gymId || activeGymId,
        });
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-40 flex items-center justify-center animate-fade-in" onClick={onClose}>
            <div className="bg-dark-2 rounded-2xl shadow-2xl w-full max-w-md border border-dark-3 m-4 transform animate-slide-up" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-center p-5 border-b border-dark-3">
                    <h2 className="text-xl font-bold text-white">Mark Attendance</h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors" aria-label="Close modal">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                </div>
                
                <form onSubmit={handleSubmit}>
                    <div className="p-6 space-y-4">
                        <div>
                            <p className="text-sm text-gray-400">User</p>
                            <p className="text-lg text-white font-semibold">{log.name}</p>
                        </div>
                        <div>
                            <p className="text-sm text-gray-400">Date</p>
                            <p className="text-lg text-white font-semibold">{log.date}</p>
                        </div>
                        
                        <div>
                            <label htmlFor="status" className="block text-sm font-medium text-gray-300 mb-1">Status</label>
                            <select id="status" value={status} onChange={(e) => setStatus(e.target.value as 'Present' | 'Absent')} className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none">
                                <option value="Present">Present</option>
                                <option value="Absent">Absent</option>
                            </select>
                        </div>

                        {status === 'Present' && (
                             <div>
                                <label htmlFor="checkInTime" className="block text-sm font-medium text-gray-300 mb-1">Login Time</label>
                                <input type="text" id="checkInTime" value={checkInTime} onChange={(e) => setCheckInTime(e.target.value)} placeholder="e.g., 09:15 AM" className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none" />
                            </div>
                        )}

                        <div>
                            <label htmlFor="remarks" className="block text-sm font-medium text-gray-300 mb-1">Remarks</label>
                            <textarea id="remarks" value={remarks} onChange={(e) => setRemarks(e.target.value)} rows={3} className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none" />
                        </div>
                    </div>

                    <div className="flex justify-end items-center p-5 bg-dark-1/50 border-t border-dark-3 rounded-b-2xl">
                        <button type="button" onClick={onClose} className="text-gray-300 bg-transparent hover:bg-dark-3 font-semibold py-2 px-5 rounded-lg mr-3 transition-colors">Cancel</button>
                        <button type="submit" className="text-dark-1 bg-brand-primary hover:bg-opacity-90 font-bold py-2 px-6 rounded-lg transition-colors">Save Attendance</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default ManualAttendanceModal;