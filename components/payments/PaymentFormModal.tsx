import React, { useState, useEffect, useMemo } from 'react';
import { PaymentTransaction, Member, PaymentService, PaymentMethod, MembershipPlan, PlanType, AppSettings } from '../../types';
import { formatCurrency } from '../../utils/formatting';

interface PaymentFormModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (payment: PaymentTransaction) => void;
    payment: PaymentTransaction | null;
    members: Member[];
    plans: MembershipPlan[];
    activeGymId?: string;
    appSettings: AppSettings;
}

const emptyPayment: Omit<PaymentTransaction, 'id' | 'memberName'> = {
    memberId: '',
    amount: 0,
    service: PaymentService.Membership,
    paymentMethod: PaymentMethod.Cash,
    paymentDate: new Date().toISOString().split('T')[0],
    remarks: '',
};

const PaymentFormModal: React.FC<PaymentFormModalProps> = ({ isOpen, onClose, onSave, payment, members, plans, activeGymId, appSettings }) => {
    const [formData, setFormData] = useState<Omit<PaymentTransaction, 'id' | 'memberName'> | PaymentTransaction>(emptyPayment);
    const [planAmount, setPlanAmount] = useState<number | null>(null);

    const selectedMember = useMemo(() => {
        if (!formData.memberId) return null;
        return members.find(m => m.id === formData.memberId);
    }, [formData.memberId, members]);

    const membershipPlanDetails = useMemo(() => {
        if (!selectedMember) return null;
        return plans.find(p => p.name === selectedMember.membershipPlan && p.planType === PlanType.Membership);
    }, [selectedMember, plans]);

    const ptPlanDetails = useMemo(() => {
        if (!selectedMember || !selectedMember.ptPlan) return null;
        return plans.find(p => p.name === selectedMember.ptPlan && p.planType === PlanType.PersonalTraining);
    }, [selectedMember, plans]);


    useEffect(() => {
        if (isOpen) {
            if (payment) {
                setFormData(payment);
                 const member = members.find(m => m.id === payment.memberId);
                 if (member) {
                    const planToFind = payment.service === PaymentService.Membership ? member.membershipPlan : member.ptPlan;
                    const planTypeToFind = payment.service === PaymentService.Membership ? PlanType.Membership : PlanType.PersonalTraining;
                    const plan = plans.find(p => p.name === planToFind && p.planType === planTypeToFind);
                    setPlanAmount(plan ? plan.amount : null);
                 }
            } else {
                setFormData({
                    ...emptyPayment,
                    paymentDate: new Date().toISOString().split('T')[0],
                });
                setPlanAmount(null);
            }
        }
    }, [payment, isOpen, members, plans]);

     useEffect(() => {
        if (!isOpen || payment) return; // Only for new payments

        let newAmount = 0;
        let newPlanAmount: number | null = null;
        
        if (formData.service === PaymentService.Membership && membershipPlanDetails) {
            newAmount = membershipPlanDetails.amount;
            newPlanAmount = membershipPlanDetails.amount;
        } else if (formData.service === PaymentService.PersonalTraining && ptPlanDetails) {
            newAmount = ptPlanDetails.amount;
            newPlanAmount = ptPlanDetails.amount;
        }
        
        setFormData(prev => ({ ...prev, amount: newAmount }));
        setPlanAmount(newPlanAmount);

    }, [formData.memberId, formData.service, isOpen, payment, membershipPlanDetails, ptPlanDetails]);


    if (!isOpen) return null;

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: name === 'amount' ? parseFloat(value) || 0 : value }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.memberId) {
            alert('Please select a member.');
            return;
        }
        if (!formData.amount || formData.amount <= 0) {
            alert('Please enter a valid payment amount greater than zero.');
            return;
        }
        
        const memberName = members.find(m => m.id === formData.memberId)?.name || 'Unknown Member';
        
        onSave({
            ...formData,
            id: 'id' in formData ? formData.id : '', // Pass original ID or empty for new
            memberName,
            gymId: payment?.gymId || activeGymId,
        });
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-40 flex items-center justify-center animate-fade-in" onClick={onClose}>
            <div className="bg-dark-2 rounded-2xl shadow-2xl w-full max-w-lg border border-dark-3 m-4 transform animate-slide-up" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-center p-5 border-b border-dark-3">
                    <h2 className="text-2xl font-bold text-white">{payment ? 'Edit Payment' : 'Record New Payment'}</h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors" aria-label="Close modal">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                </div>
                
                <form onSubmit={handleSubmit}>
                    <div className="p-6 max-h-[70vh] overflow-y-auto space-y-4">
                        <div>
                            <label htmlFor="memberId" className="block text-sm font-medium text-gray-300 mb-1">Member</label>
                            <select id="memberId" name="memberId" value={formData.memberId} onChange={handleChange} required disabled={!!payment} className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none disabled:bg-dark-1 disabled:text-gray-400">
                                <option value="" disabled>-- Choose a member --</option>
                                {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                            </select>
                             {selectedMember && (
                                <div className="mt-2 text-xs text-gray-400 bg-dark-1 p-2 rounded-md border border-dark-3">
                                    Current {formData.service} Plan: <span className="font-semibold text-brand-secondary">{formData.service === PaymentService.Membership ? selectedMember.membershipPlan : (selectedMember.ptPlan || 'N/A')}</span>
                                </div>
                            )}
                        </div>
                        <div>
                            <label htmlFor="service" className="block text-sm font-medium text-gray-300 mb-1">Payment For</label>
                            <select id="service" name="service" value={formData.service} onChange={handleChange} className="w-full bg-dark-3 border border-dark-1 rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none">
                               {Object.values(PaymentService).map(s => (
                                    <option 
                                        key={s} 
                                        value={s}
                                        disabled={s === PaymentService.PersonalTraining && !ptPlanDetails}
                                    >
                                        {s}
                                    </option>
                                ))}
                            </select>
                             {formData.service === PaymentService.PersonalTraining && !ptPlanDetails && selectedMember &&
                                <p className="text-xs text-yellow-400 mt-1">This member does not have an active Personal Training plan.</p>
                            }
                        </div>
                        <div>
                            <label htmlFor="amount" className="block text-sm font-medium text-gray-300 mb-1">Amount</label>
                            <input type="number" id="amount" name="amount" value={formData.amount || ''} onChange={handleChange} required min="0.01" step="0.01" className="w-full bg-dark-3 border border-dark-1 rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none" />
                            {planAmount !== null && formData.amount !== planAmount && (
                                <p className="text-xs text-yellow-400 mt-1">
                                    Warning: This amount does not match the member's plan amount of {formatCurrency(planAmount, appSettings.currency)}.
                                </p>
                            )}
                        </div>
                        
                        <div>
                            <label htmlFor="paymentMethod" className="block text-sm font-medium text-gray-300 mb-1">Payment Method</label>
                            <select id="paymentMethod" name="paymentMethod" value={formData.paymentMethod} onChange={handleChange} className="w-full bg-dark-3 border border-dark-1 rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none">
                                {Object.values(PaymentMethod).map(s => <option key={s} value={s}>{s}</option>)}
                            </select>
                        </div>
                        <div>
                            <label htmlFor="paymentDate" className="block text-sm font-medium text-gray-300 mb-1">Payment Date</label>
                            <input type="date" id="paymentDate" name="paymentDate" value={formData.paymentDate} onChange={handleChange} required className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none" />
                        </div>
                        <div>
                            <label htmlFor="remarks" className="block text-sm font-medium text-gray-300 mb-1">Remarks</label>
                            <textarea id="remarks" name="remarks" value={formData.remarks || ''} onChange={handleChange} rows={2} className="w-full bg-dark-3 border border-dark-1 rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none" />
                        </div>
                    </div>
                    <div className="flex justify-end items-center p-5 bg-dark-1/50 border-t border-dark-3 rounded-b-2xl">
                        <button type="button" onClick={onClose} className="text-gray-300 bg-transparent hover:bg-dark-3 font-semibold py-2 px-5 rounded-lg mr-3 transition-colors">Cancel</button>
                        <button type="submit" className="text-dark-1 bg-brand-primary hover:bg-opacity-90 font-bold py-2 px-6 rounded-lg transition-colors">
                            Save Payment
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default PaymentFormModal;