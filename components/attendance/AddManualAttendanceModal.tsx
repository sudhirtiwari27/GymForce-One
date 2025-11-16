import React, { useState, useEffect } from 'react';
import { AttendanceLog, Member, Employee, Role, UserType } from '../../types';

interface AddManualAttendanceModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (log: Omit<AttendanceLog, 'id'>) => void;
    members: Member[];
    employees: Employee[];
    allLogs: AttendanceLog[];
    activeRole: Role;
    activeGymId?: string;
}

const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
    });
};

const AddManualAttendanceModal: React.FC<AddManualAttendanceModalProps> = ({ isOpen, onClose, onSave, members, employees, allLogs, activeRole, activeGymId }) => {
    const [userType, setUserType] = useState<UserType>('Member');
    const [profileId, setProfileId] = useState(''); // Stores member.id or employee.id
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const [status, setStatus] = useState<'Present' | 'Absent'>('Present');
    const [checkInTime, setCheckInTime] = useState(formatTime(new Date()));
    const [remarks, setRemarks] = useState('');
    const [error, setError] = useState('');

    useEffect(() => {
        if (isOpen) {
            const initialUserType = activeRole === Role.Employee ? 'Member' : 'Member';
            setUserType(initialUserType);
            const userList = initialUserType === 'Member' ? members : employees;
            setProfileId(userList.length > 0 ? userList[0].id : '');
            setDate(new Date().toISOString().split('T')[0]);
            setStatus('Present');
            setCheckInTime(formatTime(new Date()));
            setRemarks('');
            setError('');
        }
    }, [isOpen, members, employees, activeRole]);

    useEffect(() => {
        const userList = userType === 'Member' ? members : employees;
        setProfileId(userList.length > 0 ? userList[0].id : '');
    }, [userType, members, employees]);

    useEffect(() => {
        if (profileId && date) {
            const userList = userType === 'Member' ? members : employees;
            const selectedUser = userList.find(u => u.id === profileId);
            if (selectedUser) {
                const isDuplicate = allLogs.some(log => log.userId === selectedUser.userId && log.date === date);
                if (isDuplicate) {
                    setError(`Attendance for ${selectedUser.name} on ${date} is already recorded.`);
                } else {
                    setError('');
                }
            }
        }
    }, [profileId, date, allLogs, members, employees, userType]);


    if (!isOpen) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (error) {
            alert(error);
            return;
        }
        if (!profileId) {
            alert('Please select a user.');
            return;
        }
        
        const userList = userType === 'Member' ? members : employees;
        const selectedUser = userList.find(u => u.id === profileId);
        
        if (!selectedUser) {
            alert('Selected user not found.');
            return;
        }

        onSave({
            userId: selectedUser.userId,
            name: selectedUser.name,
            userType,
            date,
            status,
            checkInTime: status === 'Present' ? checkInTime : undefined,
            remarks,
            gymId: activeGymId,
        });
    };

    const userList = userType === 'Member' ? members : employees;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex items-center justify-center animate-fade-in" onClick={onClose}>
            <div className="bg-dark-2 rounded-2xl shadow-2xl w-full max-w-lg border border-dark-3 m-4 transform animate-slide-up" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-center p-5 border-b border-dark-3">
                    <h2 className="text-xl font-bold text-white">Mark Manual Attendance</h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-white" aria-label="Close modal">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                </div>
                
                <form onSubmit={handleSubmit}>
                    <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
                        {activeRole === Role.Admin && (
                            <div>
                                <label htmlFor="userType" className="block text-sm font-medium text-gray-300 mb-1">User Type</label>
                                <select id="userType" value={userType} onChange={e => setUserType(e.target.value as UserType)} className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary">
                                    <option value="Member">Member</option>
                                    <option value="Employee">Employee</option>
                                </select>
                            </div>
                        )}
                        <div>
                            <label htmlFor="profileId" className="block text-sm font-medium text-gray-300 mb-1">User</label>
                            <select id="profileId" value={profileId} onChange={e => setProfileId(e.target.value)} required className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary">
                                {userList.length === 0 && <option disabled>No users found</option>}
                                {userList.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                            </select>
                        </div>
                        <div>
                            <label htmlFor="date" className="block text-sm font-medium text-gray-300 mb-1">Date</label>
                            <input type="date" id="date" value={date} onChange={e => setDate(e.target.value)} required className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary" />
                        </div>
                         {error && <p className="text-sm text-red-400">{error}</p>}
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label htmlFor="status" className="block text-sm font-medium text-gray-300 mb-1">Status</label>
                                <select id="status" value={status} onChange={e => setStatus(e.target.value as 'Present' | 'Absent')} className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary">
                                    <option value="Present">Present</option>
                                    <option value="Absent">Absent</option>
                                </select>
                            </div>
                            {status === 'Present' && (
                                <div>
                                    <label htmlFor="checkInTime" className="block text-sm font-medium text-gray-300 mb-1">Check-in Time</label>
                                    <input type="text" id="checkInTime" value={checkInTime} onChange={e => setCheckInTime(e.target.value)} placeholder="e.g., 08:05 AM" required className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary" />
                                </div>
                            )}
                        </div>
                        <div>
                            <label htmlFor="remarks" className="block text-sm font-medium text-gray-300 mb-1">Remarks</label>
                            <textarea id="remarks" value={remarks} onChange={e => setRemarks(e.target.value)} rows={3} className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary" />
                        </div>
                    </div>

                    <div className="flex justify-end items-center p-5 bg-dark-1/50 border-t border-dark-3 rounded-b-2xl">
                        <button type="button" onClick={onClose} className="text-gray-300 bg-transparent hover:bg-dark-3 font-semibold py-2 px-5 rounded-lg mr-3">Cancel</button>
                        <button type="submit" disabled={!!error} className="text-dark-1 bg-brand-primary hover:bg-opacity-90 font-bold py-2 px-6 rounded-lg disabled:bg-dark-3 disabled:cursor-not-allowed">Save Attendance</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default AddManualAttendanceModal;