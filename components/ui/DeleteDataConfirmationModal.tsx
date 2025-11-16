import React, { useState } from 'react';
import { DeletableDataKey } from '../../types';

interface DeleteDataConfirmationModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: (keys: DeletableDataKey[]) => void;
}

const DATA_CATEGORIES: { key: DeletableDataKey; label: string; description: string }[] = [
    { key: 'members', label: 'Members', description: 'All member profiles and information.' },
    { key: 'employees', label: 'Employees', description: 'All employee profiles and information.' },
    { key: 'plans', label: 'Membership Plan Types', description: 'All membership and PT plan types.' },
    { key: 'visitors', label: 'Visitors', description: 'All visitor enquiry records.' },
    { key: 'attendance', label: 'Attendance Logs', description: 'Check-in history for all users.' },
    { key: 'payments', label: 'Payments', description: 'All payment transaction history.' },
    { key: 'healthRecords', label: 'Health Records', description: 'All member health & progress data.' },
    { key: 'workoutLogs', label: 'Workout Logs', description: 'All logged member workouts.' },
    { key: 'transactions', label: 'Financial Transactions', description: 'All income/expense records.' },
    { key: 'messageLogs', label: 'Message Logs', description: 'History of all sent messages.' },
];

const DeleteDataConfirmationModal: React.FC<DeleteDataConfirmationModalProps> = ({ isOpen, onClose, onConfirm }) => {
    const [selectedKeys, setSelectedKeys] = useState<Set<DeletableDataKey>>(new Set());

    if (!isOpen) return null;

    const handleCheckboxChange = (key: DeletableDataKey) => {
        setSelectedKeys(prev => {
            const newSet = new Set(prev);
            if (newSet.has(key)) {
                newSet.delete(key);
            } else {
                newSet.add(key);
            }
            return newSet;
        });
    };

    const handleConfirmClick = () => {
        if (selectedKeys.size > 0) {
            onConfirm(Array.from(selectedKeys));
        }
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-70 z-50 flex items-center justify-center animate-fade-in" onClick={onClose}>
            <div className="bg-dark-2 rounded-2xl shadow-2xl w-full max-w-2xl border border-red-500/50 m-4 transform animate-slide-up" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-center p-5 border-b border-dark-3 bg-red-900/30 rounded-t-2xl">
                    <div className="flex items-center">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 mr-3 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                        </svg>
                        <h2 className="text-xl font-bold text-white">Confirm Data Deletion</h2>
                    </div>
                    <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors" aria-label="Close modal">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                </div>
                
                <div className="p-6">
                    <p className="text-gray-300 mb-4">
                        This action is <span className="font-bold text-red-400">permanent and cannot be undone</span>. Please select the data tables below to permanently delete all their records.
                    </p>

                    <div className="space-y-3 max-h-64 overflow-y-auto bg-dark-1 p-4 rounded-lg border border-dark-3">
                        {DATA_CATEGORIES.map(({ key, label, description }) => (
                            <label key={key} className="flex items-start p-3 rounded-md hover:bg-dark-3 cursor-pointer transition-colors">
                                <input
                                    type="checkbox"
                                    checked={selectedKeys.has(key)}
                                    onChange={() => handleCheckboxChange(key)}
                                    className="form-checkbox h-5 w-5 bg-dark-3 border-dark-1 text-brand-primary focus:ring-brand-primary mt-0.5"
                                />
                                <div className="ml-3">
                                    <span className="font-semibold text-white">{label}</span>
                                    <p className="text-xs text-gray-400">{description}</p>
                                </div>
                            </label>
                        ))}
                    </div>
                </div>

                <div className="flex justify-end items-center p-5 bg-dark-1/50 border-t border-dark-3 rounded-b-2xl">
                    <button type="button" onClick={onClose} className="text-gray-300 bg-transparent hover:bg-dark-3 font-semibold py-2 px-5 rounded-lg mr-3 transition-colors">
                        Cancel
                    </button>
                    <button 
                        type="button" 
                        onClick={handleConfirmClick}
                        disabled={selectedKeys.size === 0}
                        className="text-white bg-red-600 hover:bg-red-700 font-bold py-2 px-6 rounded-lg transition-colors disabled:bg-gray-500 disabled:cursor-not-allowed"
                    >
                        Delete {selectedKeys.size > 0 ? `(${selectedKeys.size})` : ''} Selected Data
                    </button>
                </div>
            </div>
        </div>
    );
};

export default DeleteDataConfirmationModal;