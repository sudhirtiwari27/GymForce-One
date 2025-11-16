import React, { useState, useEffect } from 'react';
import { WorkoutLog, Member, Role } from '../../types';

interface WorkoutLogModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (log: WorkoutLog) => void;
    log: WorkoutLog | null;
    members: Member[];
    activeRole: Role;
    loggedInMemberId?: string;
    activeGymId?: string;
    allWorkoutLogs: WorkoutLog[];
}

const emptyLog: Omit<WorkoutLog, 'id' | 'memberName'> = {
    memberId: '',
    date: new Date().toISOString().split('T')[0],
    exercise: '',
    exerciseType: 'Strength Training',
    bodyPart: 'Chest',
    equipment: 'Machine',
    maxWeight: undefined,
    sets: undefined,
    reps: undefined,
    durationMinutes: undefined,
    distanceKm: undefined,
    caloriesBurned: undefined,
    mood: 'Good',
    notes: '',
    remarks: '',
};

const EXERCISE_TYPES: WorkoutLog['exerciseType'][] = ['Strength Training', 'Cardio', 'Flexibility', 'Functional'];
const BODY_PARTS: WorkoutLog['bodyPart'][] = ['Full Body', 'Chest', 'Back', 'Legs', 'Shoulders', 'Arms', 'Core'];
const EQUIPMENT: WorkoutLog['equipment'][] = ['Barbell', 'Dumbbell', 'Machine', 'Kettlebell', 'Bodyweight', 'Cables', 'Cardio Machine', 'Other'];
const MOODS: WorkoutLog['mood'][] = ['Excellent', 'Good', 'Okay', 'Tired', 'Injured'];

const WorkoutLogModal: React.FC<WorkoutLogModalProps> = ({ isOpen, onClose, onSave, log, members, activeRole, loggedInMemberId, activeGymId, allWorkoutLogs }) => {
    const [formData, setFormData] = useState<Omit<WorkoutLog, 'id' | 'memberName'>>(emptyLog);

    useEffect(() => {
        if (isOpen) {
            if (log) {
                setFormData(log);
            } else {
                 if (activeRole === Role.Member && loggedInMemberId) {
                    setFormData({ ...emptyLog, memberId: loggedInMemberId });
                } else {
                    setFormData(emptyLog);
                }
            }
        }
    }, [log, isOpen, activeRole, loggedInMemberId]);

    if (!isOpen) return null;

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        const isNumeric = ['maxWeight', 'sets', 'reps', 'durationMinutes', 'distanceKm', 'caloriesBurned'].includes(name);
        
        // Allow empty string for optional number fields, otherwise parse it
        const numericValue = value === '' ? undefined : parseFloat(value);
        
        setFormData(prev => ({ ...prev, [name]: isNumeric ? numericValue : value }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.memberId) {
            alert('Please select a member.');
            return;
        }

        // Validation: Prevent logging the *exact same exercise* on the same day.
        // This allows a user to log multiple different exercises for a single day, but not duplicates.
        // It checks against all logs, excluding the one currently being edited.
        const existingLogForExercise = allWorkoutLogs.find(
            l => l.memberId === formData.memberId && 
                 l.date === formData.date && 
                 l.exercise.trim().toLowerCase() === formData.exercise.trim().toLowerCase() &&
                 l.id !== log?.id
        );

        if (existingLogForExercise) {
            alert(`You have already logged "${formData.exercise}" for this date. Please edit the existing log or enter a different exercise.`);
            return;
        }

        const memberName = members.find(m => m.id === formData.memberId)?.name || 'Unknown';
        
        onSave({
            ...formData,
            id: log ? log.id : '',
            memberName,
            gymId: log?.gymId || activeGymId,
        });
    };

    const renderInput = (label: string, name: keyof typeof formData, type: string, required: boolean = false) => (
        <div>
            <label htmlFor={String(name)} className="block text-sm font-medium text-gray-300 mb-1">{label}{required && <span className="text-brand-accent">*</span>}</label>
            <input 
                type={type} id={String(name)} name={String(name)} 
                value={formData[name] as any ?? ''} onChange={handleChange} required={required}
                className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none" 
            />
        </div>
    );

    const renderSelect = (label: string, name: keyof typeof formData, options: (string | undefined)[]) => (
        <div>
            <label htmlFor={String(name)} className="block text-sm font-medium text-gray-300 mb-1">{label}</label>
            <select
                id={String(name)} name={String(name)}
                value={formData[name] as any ?? ''} onChange={handleChange}
                className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none"
            >
                {options.map(opt => <option key={opt} value={opt}>{opt}</option>)}
            </select>
        </div>
    );
    
    const renderTextarea = (label: string, name: keyof typeof formData, rows: number = 2) => (
         <div>
            <label htmlFor={String(name)} className="block text-sm font-medium text-gray-300 mb-1">{label}</label>
            <textarea id={String(name)} name={String(name)} value={formData[name] as string ?? ''} onChange={handleChange} rows={rows} className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none"/>
        </div>
    );

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-40 flex items-center justify-center animate-fade-in" onClick={onClose}>
            <div className="bg-dark-2 rounded-2xl shadow-2xl w-full max-w-3xl border border-dark-3 m-4 transform animate-slide-up" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-center p-5 border-b border-dark-3">
                    <h2 className="text-2xl font-bold text-white">{log ? 'Edit Workout Log' : 'Add New Workout Log'}</h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors" aria-label="Close modal"><svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button>
                </div>
                
                <form onSubmit={handleSubmit}>
                    <div className="p-6 max-h-[70vh] overflow-y-auto">
                       <div className="space-y-6">
                            {/* --- Basic Info --- */}
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div>
                                    <label htmlFor="memberId" className="block text-sm font-medium text-gray-300 mb-1">Member <span className="text-brand-accent">*</span></label>
                                    <select 
                                            id="memberId" name="memberId" value={formData.memberId} onChange={handleChange} required 
                                            disabled={activeRole === Role.Member}
                                            className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none disabled:bg-dark-1 disabled:text-gray-400"
                                        >
                                        <option value="" disabled>-- Select Member --</option>
                                        {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                                    </select>
                                </div>
                                {renderInput('Date', 'date', 'date', true)}
                                {renderInput('Exercise Name', 'exercise', 'text', true)}
                            </div>

                            {/* --- Classification --- */}
                             <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                {renderSelect('Exercise Type', 'exerciseType', EXERCISE_TYPES)}
                                {renderSelect('Body Part', 'bodyPart', BODY_PARTS)}
                                {renderSelect('Equipment Used', 'equipment', EQUIPMENT)}
                            </div>
                            
                            {/* --- Performance Metrics --- */}
                            <div>
                                {formData.exerciseType === 'Strength Training' && (
                                    <div className="p-4 bg-dark-3/50 rounded-lg border border-dark-3 animate-fade-in">
                                        <h3 className="text-md font-semibold text-brand-secondary mb-2">Strength Metrics</h3>
                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                            {renderInput('Max Weight (kg)', 'maxWeight', 'number')}
                                            {renderInput('Sets', 'sets', 'number')}
                                            {renderInput('Reps', 'reps', 'number')}
                                        </div>
                                    </div>
                                )}
                                {formData.exerciseType === 'Cardio' && (
                                     <div className="p-4 bg-dark-3/50 rounded-lg border border-dark-3 animate-fade-in">
                                        <h3 className="text-md font-semibold text-brand-secondary mb-2">Cardio Metrics</h3>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            {renderInput('Duration (minutes)', 'durationMinutes', 'number')}
                                            {renderInput('Distance (km)', 'distanceKm', 'number')}
                                        </div>
                                    </div>
                                )}
                                 {(formData.exerciseType === 'Flexibility' || formData.exerciseType === 'Functional') && (
                                     <div className="p-4 bg-dark-3/50 rounded-lg border border-dark-3 animate-fade-in">
                                        <h3 className="text-md font-semibold text-brand-secondary mb-2">Performance Metric</h3>
                                        {renderInput('Duration (minutes)', 'durationMinutes', 'number')}
                                    </div>
                                )}
                            </div>

                            {/* --- General Tracking --- */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {renderInput('Calories Burned (kcal)', 'caloriesBurned', 'number')}
                                {renderSelect('Workout Mood', 'mood', MOODS)}
                            </div>
                            
                             {/* --- Notes & Remarks --- */}
                             <div className="space-y-4">
                                {renderTextarea('My Notes', 'notes', 3)}
                                {activeRole !== Role.Member && renderTextarea('Trainer Remarks', 'remarks', 2)}
                             </div>
                       </div>
                    </div>

                    <div className="flex justify-end items-center p-5 bg-dark-1/50 border-t border-dark-3 rounded-b-2xl">
                        <button type="button" onClick={onClose} className="text-gray-300 bg-transparent hover:bg-dark-3 font-semibold py-2 px-5 rounded-lg mr-3 transition-colors">Cancel</button>
                        <button type="submit" className="text-dark-1 bg-brand-primary hover:bg-opacity-90 font-bold py-2 px-6 rounded-lg transition-colors">Save Log</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default WorkoutLogModal;
