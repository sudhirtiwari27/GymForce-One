import React, { useState, useEffect } from 'react';
import { SteamBathLog, Member } from '../../types';

interface SteamBathLogModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (log: Omit<SteamBathLog, 'id'>) => void;
    members: Member[];
    activeGymId?: string;
}

const SteamBathLogModal: React.FC<SteamBathLogModalProps> = ({ isOpen, onClose, onSave, members, activeGymId }) => {
    
    const formatTime = (date: Date) => {
        return date.toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: true,
        });
    };
    
    const [memberId, setMemberId] = useState('');
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const [time, setTime] = useState(formatTime(new Date()));
    const [remarks, setRemarks] = useState('');

    useEffect(() => {
        if (isOpen) {
            // Reset form on open
            setMemberId(members.length > 0 ? members[0].id : '');
            setDate(new Date().toISOString().split('T')[0]);
            setTime(formatTime(new Date()));
            setRemarks('');
        }
    }, [isOpen, members]);

    if (!isOpen) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!memberId) {
            alert('Please select a member.');
            return;
        }
        const memberName = members.find(m => m.id === memberId)?.name || 'Unknown Member';
        
        onSave({
            memberId,
            memberName,
            date,
            time,
            remarks,
            gymId: activeGymId,
        });
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex items-center justify-center animate-fade-in" onClick={onClose}>
            <div className="bg-dark-2 rounded-2xl shadow-2xl w-full max-w-md border border-dark-3 m-4 transform animate-slide-up" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-center p-5 border-b border-dark-3">
                    <h2 className="text-xl font-bold text-white">Log Steam Bath Session</h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-white" aria-label="Close modal">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                </div>
                
                <form onSubmit={handleSubmit}>
                    <div className="p-6 space-y-4">
                        <div>
                            <label htmlFor="memberId" className="block text-sm font-medium text-gray-300 mb-1">Member</label>
                            <select id="memberId" value={memberId} onChange={e => setMemberId(e.target.value)} required className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary">
                                {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                            </select>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label htmlFor="date" className="block text-sm font-medium text-gray-300 mb-1">Date</label>
                                <input type="date" id="date" value={date} onChange={e => setDate(e.target.value)} required className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary" />
                            </div>
                            <div>
                                <label htmlFor="time" className="block text-sm font-medium text-gray-300 mb-1">Time</label>
                                <input type="text" id="time" value={time} onChange={e => setTime(e.target.value)} placeholder="e.g., 04:30 PM" className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary" />
                            </div>
                        </div>

                        <div>
                            <label htmlFor="remarks" className="block text-sm font-medium text-gray-300 mb-1">Remarks</label>
                            <textarea id="remarks" value={remarks} onChange={e => setRemarks(e.target.value)} rows={3} className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary" />
                        </div>
                    </div>

                    <div className="flex justify-end items-center p-5 bg-dark-1/50 border-t border-dark-3 rounded-b-2xl">
                        <button type="button" onClick={onClose} className="text-gray-300 bg-transparent hover:bg-dark-3 font-semibold py-2 px-5 rounded-lg mr-3">Cancel</button>
                        <button type="submit" className="text-dark-1 bg-brand-primary hover:bg-opacity-90 font-bold py-2 px-6 rounded-lg">Save Log</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default SteamBathLogModal;
