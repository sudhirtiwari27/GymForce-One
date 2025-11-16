import React from 'react';
import { ICONS } from '../../constants';

interface BiometricIdModalProps {
    isOpen: boolean;
    onClose: () => void;
    user: { 
        name: string; 
        idCardCode?: string; 
        fingerprintTemplateId?: string; 
        profileCode?: string;
    };
}

const BiometricIdModal: React.FC<BiometricIdModalProps> = ({ isOpen, onClose, user }) => {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex items-center justify-center animate-fade-in" onClick={onClose}>
            <div className="bg-dark-2 rounded-2xl shadow-2xl w-full max-w-md border border-dark-3 m-4 transform animate-slide-up" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-center p-5 border-b border-dark-3">
                    <h2 className="text-xl font-bold text-white">Enrollment Details</h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors" aria-label="Close modal">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                </div>
                
                <div className="p-6 space-y-4">
                    <div className="text-center mb-4">
                        <p className="text-sm text-gray-400">Showing ID details for</p>
                        <p className="text-lg font-semibold text-white">{user.name}</p>
                    </div>

                    <div className="space-y-4">
                        <div>
                            <label className="flex items-center text-sm font-medium text-gray-300 mb-1">
                                {ICONS.idCard}
                                <span className="ml-2">RFID Card Code</span>
                            </label>
                            <div className="w-full bg-dark-1 border border-dark-3 text-white rounded-lg px-3 py-2 font-mono text-sm">
                                {user.idCardCode || <span className="text-gray-500 italic">Not Assigned</span>}
                            </div>
                        </div>
                        <div>
                            <label className="flex items-center text-sm font-medium text-gray-300 mb-1">
                                {ICONS.fingerprint}
                                <span className="ml-2">Fingerprint Template ID</span>
                            </label>
                            <div className="w-full bg-dark-1 border border-dark-3 text-white rounded-lg px-3 py-2 font-mono text-sm">
                                {user.fingerprintTemplateId || <span className="text-gray-500 italic">Not Enrolled</span>}
                            </div>
                        </div>
                        <div>
                            <label className="flex items-center text-sm font-medium text-gray-300 mb-1">
                                {ICONS.profile}
                                <span className="ml-2">Profile Code</span>
                            </label>
                            <div className="w-full bg-dark-1 border border-dark-3 text-white rounded-lg px-3 py-2 font-mono text-sm">
                                {user.profileCode || <span className="text-gray-500 italic">Not Assigned</span>}
                            </div>
                        </div>
                    </div>
                </div>

                <div className="flex justify-end items-center p-5 bg-dark-1/50 border-t border-dark-3 rounded-b-2xl">
                    <button type="button" onClick={onClose} className="text-dark-1 bg-brand-primary hover:bg-opacity-90 font-bold py-2 px-6 rounded-lg transition-colors">
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
};

export default BiometricIdModal;