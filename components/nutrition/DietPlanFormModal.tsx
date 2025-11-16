import React, { useState, useEffect } from 'react';
import { DietPlan, Member, Role, User, Meal } from '../../types';

interface DietPlanFormModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (plan: Omit<DietPlan, 'id' | 'memberName'> | DietPlan) => void;
    plan: DietPlan | null;
    members: Member[];
    activeRole: Role;
    currentUser: { id: string, name: string } | null;
    loggedInMemberId?: string;
    activeGymId?: string;
}

const MEAL_TIMES: Meal['time'][] = ['After Wakeup', 'Breakfast', 'Lunch', 'Evening Snacks', 'Dinner', 'Before Sleep'];

const getEmptyMeals = (): Meal[] => MEAL_TIMES.map(time => ({
    time,
    mealSize: '',
    mealName: '',
    remarks: ''
}));


const emptyPlan: Omit<DietPlan, 'id' | 'memberName' | 'creatorId' | 'creatorName'> = {
    memberId: '',
    creationDate: new Date().toISOString().split('T')[0],
    goal: 'Weight Loss',
    duration: 'Daily',
    meals: getEmptyMeals(),
    status: 'Active',
};

const DietPlanFormModal: React.FC<DietPlanFormModalProps> = ({ isOpen, onClose, onSave, plan, members, activeRole, currentUser, loggedInMemberId, activeGymId }) => {
    const [formData, setFormData] = useState(emptyPlan);

    useEffect(() => {
        if (isOpen) {
            if (plan) {
                 // Ensure the plan has all meal slots, even if created with fewer
                const existingMeals = new Map(plan.meals.map(m => [m.time, m]));
                const fullMeals = MEAL_TIMES.map(time => existingMeals.get(time) || { time, mealSize: '', mealName: '', remarks: '' });
                setFormData({...plan, meals: fullMeals });
            } else {
                const initialMemberId = (activeRole === Role.Member && loggedInMemberId) ? loggedInMemberId : (members.length > 0 ? members[0].id : '');
                setFormData({ ...emptyPlan, memberId: initialMemberId, meals: getEmptyMeals() });
            }
        }
    }, [plan, isOpen, activeRole, loggedInMemberId, members]);

    if (!isOpen) return null;

    const handleGeneralChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };
    
    const handleMealChange = (index: number, field: keyof Omit<Meal, 'time'>, value: string) => {
        const updatedMeals = [...formData.meals];
        updatedMeals[index] = { ...updatedMeals[index], [field]: value };
        setFormData(prev => ({ ...prev, meals: updatedMeals }));
    };


    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.memberId) {
            alert('Please select a member.');
            return;
        }
        if (!currentUser) {
            alert('Could not identify the creator. Please try again.');
            return;
        }

        const memberName = members.find(m => m.id === formData.memberId)?.name || 'Unknown';
        
        onSave({
            ...formData,
            id: plan ? plan.id : '',
            memberName,
            creatorId: currentUser.id,
            creatorName: currentUser.name,
            gymId: plan?.gymId || activeGymId,
            meals: formData.meals.filter(m => m.mealName.trim() !== ''), // Only save meals that have a name
        });
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-40 flex items-center justify-center animate-fade-in" onClick={onClose}>
            <div className="bg-dark-2 rounded-2xl shadow-2xl w-full max-w-4xl border border-dark-3 m-4 transform animate-slide-up" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-center p-5 border-b border-dark-3">
                    <h2 className="text-2xl font-bold text-white">{plan ? 'Edit Diet Plan' : 'Create New Diet Plan'}</h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors" aria-label="Close modal"><svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button>
                </div>
                
                <form onSubmit={handleSubmit}>
                    <div className="p-6 max-h-[70vh] overflow-y-auto">
                       <div className="space-y-6">
                            {/* --- HEADER --- */}
                           <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pb-4 border-b border-dark-3">
                               <div>
                                   <label htmlFor="memberId" className="block text-sm font-medium text-gray-300 mb-1">Member <span className="text-brand-accent">*</span></label>
                                   <select id="memberId" name="memberId" value={formData.memberId} onChange={handleGeneralChange} required disabled={!!plan} className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none disabled:bg-dark-1 disabled:text-gray-400">
                                       <option value="" disabled>-- Select Member --</option>
                                       {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                                   </select>
                               </div>
                               <div>
                                   <label htmlFor="goal" className="block text-sm font-medium text-gray-300 mb-1">Goal <span className="text-brand-accent">*</span></label>
                                   <input type="text" id="goal" name="goal" value={formData.goal} onChange={handleGeneralChange} required className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none" />
                               </div>
                               <div>
                                   <label htmlFor="duration" className="block text-sm font-medium text-gray-300 mb-1">Duration</label>
                                   <select id="duration" name="duration" value={formData.duration} onChange={handleGeneralChange} className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none">
                                       <option value="Daily">Daily</option>
                                       <option value="Weekly">Weekly</option>
                                       <option value="Monthly">Monthly</option>
                                   </select>
                               </div>
                               <div>
                                   <label htmlFor="creationDate" className="block text-sm font-medium text-gray-300 mb-1">Start Date <span className="text-brand-accent">*</span></label>
                                   <input type="date" id="creationDate" name="creationDate" value={formData.creationDate} onChange={handleGeneralChange} required className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none" />
                               </div>
                                <div className="lg:col-span-2">
                                   <label htmlFor="status" className="block text-sm font-medium text-gray-300 mb-1">Status</label>
                                   <select id="status" name="status" value={formData.status} onChange={handleGeneralChange} className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none">
                                       <option value="Active">Active</option>
                                       <option value="Completed">Completed</option>
                                       <option value="Archived">Archived</option>
                                   </select>
                               </div>
                           </div>
                           
                           {/* --- MEALS --- */}
                           <div className="space-y-4">
                                {formData.meals.map((meal, index) => (
                                    <div key={meal.time} className="grid grid-cols-12 gap-x-4 gap-y-2 items-end p-3 bg-dark-3/50 rounded-lg border border-dark-3">
                                        <div className="col-span-12 sm:col-span-2">
                                            <label className="block text-sm font-semibold text-brand-secondary">{meal.time}</label>
                                        </div>
                                        <div className="col-span-12 sm:col-span-4">
                                            <label htmlFor={`mealName-${index}`} className="block text-xs font-medium text-gray-400 mb-1">Meal Name</label>
                                            <input type="text" id={`mealName-${index}`} value={meal.mealName} onChange={e => handleMealChange(index, 'mealName', e.target.value)} placeholder="e.g., Oatmeal with berries" className="w-full bg-dark-1 border-dark-3 text-white rounded px-2 py-1 text-sm focus:ring-1 focus:ring-brand-primary focus:outline-none"/>
                                        </div>
                                         <div className="col-span-6 sm:col-span-2">
                                            <label htmlFor={`mealSize-${index}`} className="block text-xs font-medium text-gray-400 mb-1">Meal Size</label>
                                            <input type="text" id={`mealSize-${index}`} value={meal.mealSize} onChange={e => handleMealChange(index, 'mealSize', e.target.value)} placeholder="e.g., 1 bowl" className="w-full bg-dark-1 border-dark-3 text-white rounded px-2 py-1 text-sm focus:ring-1 focus:ring-brand-primary focus:outline-none"/>
                                        </div>
                                        <div className="col-span-6 sm:col-span-4">
                                            <label htmlFor={`remarks-${index}`} className="block text-xs font-medium text-gray-400 mb-1">Remarks</label>
                                            <input type="text" id={`remarks-${index}`} value={meal.remarks} onChange={e => handleMealChange(index, 'remarks', e.target.value)} placeholder="e.g., Low sugar" className="w-full bg-dark-1 border-dark-3 text-white rounded px-2 py-1 text-sm focus:ring-1 focus:ring-brand-primary focus:outline-none"/>
                                        </div>
                                    </div>
                                ))}
                           </div>
                       </div>
                    </div>

                    <div className="flex justify-end items-center p-5 bg-dark-1/50 border-t border-dark-3 rounded-b-2xl">
                        <button type="button" onClick={onClose} className="text-gray-300 bg-transparent hover:bg-dark-3 font-semibold py-2 px-5 rounded-lg mr-3 transition-colors">Cancel</button>
                        <button type="submit" className="text-dark-1 bg-brand-primary hover:bg-opacity-90 font-bold py-2 px-6 rounded-lg transition-colors">Save Plan</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default DietPlanFormModal;