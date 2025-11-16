import React, { useState, useEffect } from 'react';
import { MembershipPlan } from '../../types';

interface DeletePlanModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: (planToDeleteId: string, newPlanName?: string) => void;
    planToDelete: MembershipPlan | null;
    assignedMembersCount: number;
    availablePlans: MembershipPlan[];
}

const DeletePlanModal: React.FC<DeletePlanModalProps> = ({ isOpen, onClose, onConfirm, planToDelete, assignedMembersCount, availablePlans }) => {
    const [selectedNewPlanName, setSelectedNewPlanName] = useState<string>('');

    useEffect(() => {
        // Pre-select the first available plan when the modal opens for migration
        if (isOpen && assignedMembersCount > 0 && availablePlans.length > 0) {
            setSelectedNewPlanName(availablePlans[0].name);
        }
    }, [isOpen, assignedMembersCount, availablePlans]);

    if (!isOpen || !planToDelete) return null;

    const handleConfirmClick = () => {
        if (assignedMembersCount > 0 && !selectedNewPlanName) {
            alert("Please select a plan to migrate members to.");
            return;
        }
        onConfirm(planToDelete.id, assignedMembersCount > 0 ? selectedNewPlanName : undefined);
    };

    const hasMigrationOptions = availablePlans.length > 0;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-40 flex items-center justify-center animate-fade-in" onClick={onClose}>
            <div className="bg-dark-2 rounded-2xl shadow-2xl w-full max-w-lg border border-dark-3 m-4 transform animate-slide-up" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-center p-5 border-b border-dark-3">
                    <h2 className="text-xl font-bold text-white">Delete Plan: {planToDelete.name}</h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors" aria-label="Close modal">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                </div>
                
                <div className="p-6 space-y-4">
                    {assignedMembersCount === 0 ? (
                        <p className="text-gray-300">
                            Are you sure you want to permanently delete the "{planToDelete.name}" plan? This action cannot be undone.
                        </p>
                    ) : (
                        <div>
                            <p className="text-yellow-400 bg-yellow-900/50 border border-yellow-700 p-3 rounded-lg text-sm">
                                <span className="font-bold">Warning:</span> This plan has <span className="font-bold">{assignedMembersCount}</span> member(s) assigned to it.
                                To delete this plan, you must first migrate these members to a new plan.
                            </p>
                            
                            {hasMigrationOptions ? (
                                <div className="mt-4">
                                    <label htmlFor="migrationPlan" className="block text-sm font-medium text-gray-300 mb-1">
                                        Migrate members to:
                                    </label>
                                    <select 
                                        id="migrationPlan" 
                                        value={selectedNewPlanName} 
                                        onChange={(e) => setSelectedNewPlanName(e.target.value)}
                                        className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none"
                                    >
                                        {availablePlans.map(plan => (
                                            <option key={plan.id} value={plan.name}>{plan.name}</option>
                                        ))}
                                    </select>
                                </div>
                            ) : (
                                <p className="text-red-400 mt-4">
                                    There are no other available {planToDelete.planType} plans to migrate members to. Please create a new plan before deleting this one.
                                </p>
                            )}
                        </div>
                    )}
                </div>

                <div className="flex justify-end items-center p-5 bg-dark-1/50 border-t border-dark-3 rounded-b-2xl">
                    <button type="button" onClick={onClose} className="text-gray-300 bg-transparent hover:bg-dark-3 font-semibold py-2 px-5 rounded-lg mr-3 transition-colors">
                        Cancel
                    </button>
                    <button 
                        type="button" 
                        onClick={handleConfirmClick} 
                        disabled={assignedMembersCount > 0 && !hasMigrationOptions}
                        className="text-white bg-red-600 hover:bg-red-700 font-bold py-2 px-6 rounded-lg transition-colors disabled:bg-gray-500 disabled:cursor-not-allowed"
                    >
                        {assignedMembersCount > 0 ? 'Migrate & Delete' : 'Delete Plan'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default DeletePlanModal;
