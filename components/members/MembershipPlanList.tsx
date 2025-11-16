import React, { useState, useMemo } from 'react';
import { Member, MembershipPlan, PaymentFrequency, PlanType, AppSettings } from '../../types';
import { ICONS } from '../../constants';
import MembershipPlanFormModal from './MembershipPlanFormModal';
import DeletePlanModal from './DeletePlanModal';
import { formatCurrency } from '../../utils/formatting';

interface MembershipPlanListProps {
    plans: MembershipPlan[];
    setPlans: React.Dispatch<React.SetStateAction<MembershipPlan[]>>;
    members: Member[];
    setMembers: React.Dispatch<React.SetStateAction<Member[]>>;
    appSettings: AppSettings;
    activeGymId?: string;
    onConfirmDelete: (planIdToDelete: string, newPlanName?: string) => void;
}

const MembershipPlanList: React.FC<MembershipPlanListProps> = ({ plans, setPlans, members, setMembers, appSettings, activeGymId, onConfirmDelete }) => {
    const [isFormModalOpen, setIsFormModalOpen] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [selectedPlan, setSelectedPlan] = useState<MembershipPlan | null>(null);
    const [planToDelete, setPlanToDelete] = useState<MembershipPlan | null>(null);
    const [activeTab, setActiveTab] = useState<PlanType>(PlanType.Membership);

    const handleAddPlan = () => {
        setSelectedPlan(null);
        setIsFormModalOpen(true);
    };

    const handleEditPlan = (plan: MembershipPlan) => {
        setSelectedPlan(plan);
        setIsFormModalOpen(true);
    };
    
    const handleDeletePlan = (plan: MembershipPlan) => {
        setPlanToDelete(plan);
        setIsDeleteModalOpen(true);
    };

    const handleConfirmDelete = (planIdToDelete: string, newPlanName?: string) => {
        onConfirmDelete(planIdToDelete, newPlanName);
        setIsDeleteModalOpen(false);
        setPlanToDelete(null);
    };


    const handleSavePlan = (planData: Omit<MembershipPlan, 'id' | 'memberCount' > | MembershipPlan) => {
        if ('id' in planData && planData.id) {
            // This is an edit.
            const oldPlan = plans.find(p => p.id === planData.id);
            const oldPlanName = oldPlan?.name;
            const newPlanName = planData.name;

            // Update the plan itself in the plans list.
            setPlans(prevPlans => prevPlans.map(p => (p.id === planData.id ? (planData as MembershipPlan) : p)));

            // If the name changed, we must update all members on that plan.
            if (oldPlanName && oldPlanName !== newPlanName) {
                setMembers(prevMembers =>
                    prevMembers.map(member => {
                        if (planData.planType === PlanType.Membership && member.membershipPlan === oldPlanName) {
                            return { ...member, membershipPlan: newPlanName };
                        }
                        if (planData.planType === PlanType.PersonalTraining && member.ptPlan === oldPlanName) {
                            return { ...member, ptPlan: newPlanName };
                        }
                        return member;
                    })
                );
            }
        } else {
            // This is adding a new plan.
            const newPlan = { 
                ...planData, 
                id: `p${Date.now()}`, 
                memberCount: 0,
                gymId: activeGymId,
            };
            setPlans(prevPlans => [...prevPlans, newPlan]);
        }
        setIsFormModalOpen(false);
    };
    
    const displayedPlans = useMemo(() => {
        const plansWithCounts = plans.map(plan => {
            const count = members.filter(member => 
                (plan.planType === PlanType.Membership && member.membershipPlan === plan.name) ||
                (plan.planType === PlanType.PersonalTraining && member.ptPlan === plan.name)
            ).length;
            return { ...plan, memberCount: count };
        });
        return plansWithCounts.filter(p => p.planType === activeTab);
    }, [plans, members, activeTab]);


    const getPlanPriceSubtitle = (plan: MembershipPlan) => {
        if (plan.planType === PlanType.PersonalTraining) {
            let subtitle = `/ ${plan.sessions} Sessions`;
            if (plan.frequency) {
                if (plan.frequency === PaymentFrequency.Custom && plan.customMonths) {
                    subtitle += ` for ${plan.customMonths} month(s)`;
                } else if (plan.frequency !== PaymentFrequency.Custom) {
                     subtitle += ` per ${plan.frequency.replace('ly', '')}`; // Annually -> Annual
                }
            }
            return subtitle;
        }
        if (plan.frequency === PaymentFrequency.Custom) {
            return `/ ${plan.customMonths} Month(s)`;
        }
        return `/ ${plan.frequency}`;
    };

    const assignedMembersCount = useMemo(() => {
        if (!planToDelete) return 0;
        if (planToDelete.planType === PlanType.Membership) {
            return members.filter(m => m.membershipPlan === planToDelete.name).length;
        }
        if (planToDelete.planType === PlanType.PersonalTraining) {
            return members.filter(m => m.ptPlan === planToDelete.name).length;
        }
        return 0;
    }, [planToDelete, members]);
    
    const availablePlansForMigration = useMemo(() => {
        if (!planToDelete) return [];
        return plans.filter(p => p.id !== planToDelete.id && p.planType === planToDelete.planType);
    }, [planToDelete, plans]);


    return (
        <div className="space-y-6 animate-fade-in">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
                <h2 className="text-2xl sm:text-3xl font-bold text-white">Membership Plan Types</h2>
                <button
                    onClick={handleAddPlan}
                    className="bg-brand-primary text-dark-1 hover:bg-opacity-90 font-bold py-2 px-4 rounded-lg transition-colors duration-300 flex items-center justify-center sm:w-auto w-full"
                >
                    {ICONS.plus}
                    <span className="ml-2">Add New Plan</span>
                </button>
            </div>
            
            {/* Tabs */}
            <div className="border-b border-dark-3">
                <nav className="-mb-px flex space-x-6" aria-label="Tabs">
                    <button onClick={() => setActiveTab(PlanType.Membership)} className={`whitespace-nowrap py-3 px-1 border-b-2 font-medium text-sm ${activeTab === PlanType.Membership ? 'border-brand-primary text-brand-primary' : 'border-transparent text-gray-400 hover:text-gray-200 hover:border-gray-500'}`}>
                        Membership Plans
                    </button>
                    <button onClick={() => setActiveTab(PlanType.PersonalTraining)} className={`whitespace-nowrap py-3 px-1 border-b-2 font-medium text-sm ${activeTab === PlanType.PersonalTraining ? 'border-brand-primary text-brand-primary' : 'border-transparent text-gray-400 hover:text-gray-200 hover:border-gray-500'}`}>
                        Personal Training Plans
                    </button>
                </nav>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6 animate-fade-in">
                {displayedPlans.map(plan => (
                    <div key={plan.id} className="bg-dark-2 p-6 rounded-2xl shadow-lg border border-dark-3 flex flex-col justify-between transform hover:-translate-y-1 transition-transform duration-300 ease-in-out">
                        <div>
                            <div className="flex justify-between items-start">
                                <div className="flex items-center gap-3">
                                    <h3 className="text-xl font-bold text-white">{plan.name}</h3>
                                    {plan.planType === PlanType.Membership && plan.includesPt && (
                                        <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-brand-accent/20 text-brand-accent">
                                            Includes PT
                                        </span>
                                    )}
                                </div>
                                <div className="flex items-center space-x-2 -mt-1 -mr-1">
                                    <button onClick={() => handleEditPlan(plan)} className="text-gray-400 hover:text-brand-primary p-1">
                                        {ICONS.edit}
                                    </button>
                                     <button onClick={() => handleDeletePlan(plan)} className="text-gray-400 hover:text-brand-accent p-1">
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                        </svg>
                                    </button>
                                </div>
                            </div>
                            <p className="text-sm text-gray-400 mt-2">{plan.details}</p>
                        </div>
                        <div className="mt-6">
                            <div className="flex justify-between items-baseline">
                                <div className="text-3xl font-bold text-brand-primary flex items-baseline">
                                    {formatCurrency(plan.amount, appSettings.currency)}
                                    <span className="text-sm font-medium text-gray-400 ml-1">{getPlanPriceSubtitle(plan)}</span>
                                </div>
                                <div className="text-right">
                                    <p className="font-bold text-lg text-white">{plan.memberCount}</p>
                                    <p className="text-xs text-gray-400">Members</p>
                                </div>
                            </div>
                        </div>
                    </div>
                ))}
                {displayedPlans.length === 0 && (
                     <div className="lg:col-span-2 xl:col-span-3 text-center py-10">
                        <div className="text-5xl text-gray-500 mb-4">{ICONS.puzzle}</div>
                        <p className="text-gray-400">No {activeTab} plans have been created yet.</p>
                        <p className="text-gray-500 text-sm">Click 'Add New Plan' to get started.</p>
                    </div>
                )}
            </div>
            
            <MembershipPlanFormModal
                isOpen={isFormModalOpen}
                onClose={() => setIsFormModalOpen(false)}
                onSave={handleSavePlan}
                plan={selectedPlan}
                planTypeForNew={activeTab}
                activeGymId={activeGymId}
            />

            <DeletePlanModal
                isOpen={isDeleteModalOpen}
                onClose={() => setIsDeleteModalOpen(false)}
                onConfirm={handleConfirmDelete}
                planToDelete={planToDelete}
                assignedMembersCount={assignedMembersCount}
                availablePlans={availablePlansForMigration}
            />
        </div>
    );
};

export default MembershipPlanList;