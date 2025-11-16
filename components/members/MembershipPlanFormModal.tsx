import React, { useState, useEffect } from 'react';
import { MembershipPlan, PaymentFrequency, PlanType } from '../../types';

interface MembershipPlanFormModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (plan: Omit<MembershipPlan, 'id' | 'memberCount' > | MembershipPlan) => void;
    plan: MembershipPlan | null;
    planTypeForNew: PlanType;
    activeGymId?: string; // To tag the plan to a gym
}

const emptyPlan: Omit<MembershipPlan, 'id' | 'memberCount'> = {
    name: '',
    details: '',
    amount: 0,
    planType: PlanType.Membership, // Default, will be overwritten
    frequency: PaymentFrequency.Monthly,
    sessions: 0,
    customMonths: undefined,
    remarks: '',
    comments: '',
    includesPt: false,
};

const MembershipPlanFormModal: React.FC<MembershipPlanFormModalProps> = ({ isOpen, onClose, onSave, plan, planTypeForNew }) => {
    const [formData, setFormData] = useState<Omit<MembershipPlan, 'id' | 'memberCount' | 'gymId'>>(emptyPlan);

    useEffect(() => {
        if (isOpen) {
            if (plan) {
                setFormData(plan);
            } else {
                setFormData({
                    ...emptyPlan,
                    planType: planTypeForNew,
                    sessions: planTypeForNew === PlanType.PersonalTraining ? 1 : undefined,
                });
            }
        }
    }, [plan, isOpen, planTypeForNew]);

    if (!isOpen) return null;

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value, type } = e.target;

        if (type === 'checkbox') {
            const { checked } = e.target as HTMLInputElement;
            setFormData(prev => ({ ...prev, [name]: checked }));
            return;
        }
        
        const isNumericField = ['amount', 'customMonths', 'sessions'].includes(name);

        if (name === 'frequency') {
            setFormData(prev => ({
                ...prev,
                frequency: value as PaymentFrequency,
                customMonths: value === PaymentFrequency.Custom ? (prev.customMonths || 1) : undefined
            }));
        } else {
            setFormData(prev => ({
                ...prev,
                [name]: isNumericField ? (parseInt(value, 10) || 0) : value
            }));
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const dataToSave = {
            ...formData,
            // Ensure irrelevant fields are cleared
            frequency: formData.planType === PlanType.Membership || formData.planType === PlanType.PersonalTraining ? formData.frequency : undefined,
            customMonths: formData.planType === PlanType.Membership && formData.frequency === PaymentFrequency.Custom ? formData.customMonths : undefined,
            sessions: formData.planType === PlanType.PersonalTraining ? formData.sessions : undefined,
            includesPt: formData.planType === PlanType.Membership ? !!formData.includesPt : undefined,
        };

        if (plan) {
            onSave({ ...dataToSave, id: plan.id, memberCount: plan.memberCount, gymId: plan.gymId });
        } else {
            onSave(dataToSave);
        }
    };

    const renderInput = (label: string, name: keyof typeof formData, type: string = 'text', required: boolean = false) => (
        <div>
            <label htmlFor={String(name)} className="block text-sm font-medium text-gray-300 mb-1">{label}{required && <span className="text-brand-accent">*</span>}</label>
            <input 
                type={type} 
                id={String(name)} 
                name={String(name)} 
                value={String(formData[name] ?? '')} 
                onChange={handleChange} 
                required={required} 
                className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none" 
                min={type === 'number' ? 0 : undefined}
            />
        </div>
    );
    
    const renderSelect = (label: string, name: keyof typeof formData, options: string[], required: boolean = false) => (
         <div>
            <label htmlFor={String(name)} className="block text-sm font-medium text-gray-300 mb-1">{label}{required && <span className="text-brand-accent">*</span>}</label>
            <select id={String(name)} name={String(name)} value={String(formData[name])} onChange={handleChange} required={required} className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none">
                {options.map(opt => <option key={opt} value={opt}>{opt}</option>)}
            </select>
        </div>
    );
    
    const renderTextarea = (label: string, name: keyof typeof formData, rows: number = 3) => (
        <div className="md:col-span-2">
            <label htmlFor={String(name)} className="block text-sm font-medium text-gray-300 mb-1">{label}</label>
            <textarea id={String(name)} name={String(name)} value={String(formData[name] || '')} onChange={handleChange} rows={rows} className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none" />
        </div>
    );

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-40 flex items-center justify-center animate-fade-in" onClick={onClose}>
            <div className="bg-dark-2 rounded-2xl shadow-2xl w-full max-w-2xl border border-dark-3 m-4 transform animate-slide-up" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-center p-5 border-b border-dark-3">
                    <h2 className="text-2xl font-bold text-white">{plan ? `Edit ${plan.planType} Plan` : `Add New ${planTypeForNew} Plan`}</h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors" aria-label="Close modal">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                </div>
                
                <form onSubmit={handleSubmit}>
                    <div className="p-6 max-h-[70vh] overflow-y-auto">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {renderInput('Plan Name', 'name', 'text', true)}
                            {renderInput('Plan Amount', 'amount', 'number', true)}

                            {formData.planType === PlanType.Membership ? (
                                <>
                                    {renderSelect('Payment Frequency', 'frequency', Object.values(PaymentFrequency), true)}
                                    {formData.frequency === PaymentFrequency.Custom && (
                                        renderInput('Custom Duration (Months)', 'customMonths', 'number', true)
                                    )}
                                     <div className="md:col-span-2 flex items-start bg-dark-3 p-3 rounded-lg border border-dark-1">
                                        <input
                                            type="checkbox"
                                            id="includesPt"
                                            name="includesPt"
                                            checked={!!formData.includesPt}
                                            onChange={handleChange}
                                            className="form-checkbox h-5 w-5 bg-dark-1 border-dark-3 text-brand-primary focus:ring-brand-primary rounded mt-1"
                                        />
                                        <label htmlFor="includesPt" className="ml-3 text-sm font-medium text-white">
                                            This plan includes Personal Training
                                            <p className="text-xs text-gray-400">Check this if the plan comes with PT sessions as part of the membership.</p>
                                        </label>
                                    </div>
                                </>
                            ) : (
                                <>
                                    {renderInput('Number of Sessions', 'sessions', 'number', true)}
                                    {renderSelect('Payment Frequency', 'frequency', Object.values(PaymentFrequency), true)}
                                </>
                            )}
                            
                            <div className="md:col-span-2">
                               {renderTextarea('Plan Details', 'details', 2)}
                            </div>
                            {renderTextarea('Remarks', 'remarks', 2)}
                            {renderTextarea('Comments', 'comments', 2)}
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

export default MembershipPlanFormModal;