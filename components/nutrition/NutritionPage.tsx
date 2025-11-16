import React, { useState, useMemo } from 'react';
import { marked } from 'marked';
import { DietPlan, Member, Role, SortConfig, SortDirection, User, DietLog, Meal } from '../../types';
import { ICONS } from '../../constants';
import Card from '../ui/Card';
import DietPlanFormModal from './DietPlanFormModal';

interface NutritionPageProps {
    activeRole: Role;
    dietPlans: DietPlan[];
    setDietPlans: React.Dispatch<React.SetStateAction<DietPlan[]>>;
    dietLogs: DietLog[];
    setDietLogs: React.Dispatch<React.SetStateAction<DietLog[]>>;
    members: Member[];
    currentUser: { id: string, name: string } | null;
    activeGymId?: string;
    loggedInMemberId?: string;
    onDeleteDietPlan: (planId: string) => void;
}

// Sanitize HTML to prevent XSS
marked.setOptions({
  gfm: true,
  breaks: true,
  sanitize: true,
});

const MEAL_TIMES: Meal['time'][] = ['After Wakeup', 'Breakfast', 'Lunch', 'Evening Snacks', 'Dinner', 'Before Sleep'];

const getStatusChip = (status: 'Active' | 'Completed' | 'Archived') => {
    const base = "px-2 py-1 text-xs font-semibold rounded-full cursor-help";
    const tooltips = {
        Active: "This plan is currently in use by the member.",
        Completed: "This plan has finished its duration or been manually marked as done.",
        Archived: "This is an old plan kept for records and is hidden from the member's primary view.",
    };

    if (status === 'Active') return <span className={`${base} bg-green-500/20 text-green-300`} title={tooltips.Active}>{status}</span>;
    if (status === 'Completed') return <span className={`${base} bg-blue-500/20 text-blue-300`} title={tooltips.Completed}>{status}</span>;
    return <span className={`${base} bg-gray-500/20 text-gray-400`} title={tooltips.Archived}>{status}</span>;
};

const DietProgressView: React.FC<{ plan: DietPlan, logs: DietLog[], onBack: () => void }> = ({ plan, logs, onBack }) => {
    const relevantLogs = useMemo(() => logs.filter(log => log.dietPlanId === plan.id), [logs, plan.id]);

    const progressData = useMemo(() => {
        const data: { [date: string]: { [mealTime: string]: boolean } } = {};
        relevantLogs.forEach(log => {
            if (!data[log.date]) data[log.date] = {};
            data[log.date][log.mealTime] = log.completed;
        });
        return data;
    }, [relevantLogs]);

    const sortedDates = useMemo(() => Object.keys(progressData).sort((a, b) => new Date(b).getTime() - new Date(a).getTime()), [progressData]);

    const compliance = useMemo(() => {
        const totalLogged = relevantLogs.length;
        const totalCompleted = relevantLogs.filter(log => log.completed).length;
        return totalLogged > 0 ? Math.round((totalCompleted / totalLogged) * 100) : 0;
    }, [relevantLogs]);
    
    const handleDownload = () => {
        if (sortedDates.length === 0) return;
        const headers = ['Date', ...MEAL_TIMES, 'Daily Compliance'];
        const rows = sortedDates.map(date => {
            let completedCount = 0;
            const mealStatuses = MEAL_TIMES.map(time => {
                const completed = progressData[date][time];
                if(completed) completedCount++;
                return completed ? 'Completed' : 'Skipped';
            });
            const dailyCompliance = `${Math.round((completedCount / MEAL_TIMES.length) * 100)}%`;
            return [date, ...mealStatuses, dailyCompliance].join(',');
        });
        const csv = [headers.join(','), ...rows].join('\n');
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `diet_progress_${plan.memberName}_${plan.creationDate}.csv`;
        link.click();
    };


    return (
        <Card title={`Diet Progress for ${plan.memberName}`} icon={ICONS.chartBar}>
            <div className="my-4 space-y-4">
                 <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                     <div>
                        <p><span className="font-semibold text-gray-300">Plan:</span> {plan.goal}</p>
                        <p><span className="font-semibold text-gray-300">Created:</span> {plan.creationDate}</p>
                     </div>
                     <div className="text-center p-3 bg-dark-3 rounded-lg">
                        <p className="text-sm text-gray-300">Overall Compliance</p>
                        <p className="text-3xl font-bold text-brand-primary">{compliance}%</p>
                     </div>
                     <div className="flex gap-2">
                        <button onClick={onBack} className="bg-dark-3 text-white py-2 px-4 rounded-lg flex items-center">{ICONS.arrowUp} Back to List</button>
                        <button onClick={handleDownload} className="bg-brand-secondary text-white py-2 px-4 rounded-lg flex items-center">{ICONS.download} Download Report</button>
                    </div>
                </div>
                <div className="mt-4 -mx-6 -mb-6 overflow-x-auto">
                    <table className="min-w-full text-sm">
                        <thead className="bg-dark-3">
                            <tr>
                                <th className="p-2 text-left font-semibold text-white">Date</th>
                                {MEAL_TIMES.map(time => <th key={time} className="p-2 text-center font-semibold text-white">{time}</th>)}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-dark-3">
                            {sortedDates.map(date => (
                                <tr key={date}>
                                    <td className="p-2 font-medium text-white">{date}</td>
                                    {MEAL_TIMES.map(time => (
                                        <td key={time} className="p-2 text-center">
                                            {progressData[date][time] === true ? <span className="text-green-400">✔</span> : 
                                            progressData[date][time] === false ? <span className="text-red-400">✖</span> : 
                                            <span className="text-gray-600">-</span>}
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                     {sortedDates.length === 0 && <p className="text-center text-gray-400 p-6">No tracking data available for this plan yet.</p>}
                </div>
            </div>
        </Card>
    );
};


const StaffDietPlanView: React.FC<Omit<NutritionPageProps, 'loggedInMemberId'>> = (props) => {
    const { dietPlans, setDietPlans, dietLogs, members, activeRole, currentUser, activeGymId, onDeleteDietPlan } = props;
    const [view, setView] = useState<'list' | 'progress'>('list');
    const [selectedPlanForProgress, setSelectedPlanForProgress] = useState<DietPlan | null>(null);
    
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedPlanToEdit, setSelectedPlanToEdit] = useState<DietPlan | null>(null);
    const [filters, setFilters] = useState({ memberId: 'all', status: 'all' });
    const [sortConfig, setSortConfig] = useState<SortConfig>({ key: 'creationDate', direction: 'descending' });

    const handleSort = (key: keyof DietPlan) => {
        // FIX: Cast key to string to satisfy SortConfig type
        setSortConfig(prev => ({ key: key as string, direction: prev.key === key && prev.direction === 'ascending' ? 'descending' : 'ascending' }));
    };

    const handleFilterChange = (e: React.ChangeEvent<HTMLSelectElement>) => setFilters(prev => ({ ...prev, [e.target.name]: e.target.value }));

    const filteredAndSortedPlans = useMemo(() => {
        let plans = [...dietPlans];
        if (filters.memberId !== 'all') plans = plans.filter(p => p.memberId === filters.memberId);
        if (filters.status !== 'all') plans = plans.filter(p => p.status === filters.status);

        if (sortConfig.key) {
            plans.sort((a, b) => {
                const aVal = a[sortConfig.key as keyof DietPlan] as any;
                const bVal = b[sortConfig.key as keyof DietPlan] as any;
                if (aVal < bVal) return sortConfig.direction === 'ascending' ? -1 : 1;
                if (aVal > bVal) return sortConfig.direction === 'ascending' ? 1 : -1;
                return 0;
            });
        }
        return plans;
    }, [dietPlans, filters, sortConfig]);

    const handleSavePlan = (planData: Omit<DietPlan, 'id'> | DietPlan) => {
        if ('id' in planData && planData.id) {
            setDietPlans(prev => prev.map(p => p.id === planData.id ? (planData as DietPlan) : p));
        } else {
            setDietPlans(prev => [{ ...planData, id: `dp-${Date.now()}` } as DietPlan, ...prev]);
        }
        setIsModalOpen(false);
    };

    const SortIndicator = ({ columnKey }: { columnKey: keyof DietPlan }) => (sortConfig.key === columnKey ? <span className="ml-1 text-xs">{sortConfig.direction === 'ascending' ? '▲' : '▼'}</span> : null);

    if (view === 'progress' && selectedPlanForProgress) {
        return <DietProgressView plan={selectedPlanForProgress} logs={dietLogs} onBack={() => setView('list')} />
    }

    return (
        <>
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
                <h2 className="text-2xl sm:text-3xl font-bold text-white">Nutrition Management</h2>
                <button onClick={() => { setSelectedPlanToEdit(null); setIsModalOpen(true); }} className="bg-brand-primary text-dark-1 hover:bg-opacity-90 font-bold py-2 px-4 rounded-lg flex items-center justify-center">
                    {ICONS.plus} <span className="ml-2">Create Diet Plan</span>
                </button>
            </div>
            <Card title="All Diet Plans" icon={ICONS.leaf}>
                <div className="my-4 flex flex-wrap gap-4 items-center">
                    <select name="memberId" value={filters.memberId} onChange={handleFilterChange} className="bg-dark-3 border-dark-1 rounded-lg p-2 text-white">
                        <option value="all">All Members</option>
                        {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                    </select>
                    <select name="status" value={filters.status} onChange={handleFilterChange} className="bg-dark-3 border-dark-1 rounded-lg p-2 text-white">
                        <option value="all">All Statuses</option>
                        <option value="Active">Active</option>
                        <option value="Completed">Completed</option>
                        <option value="Archived">Archived</option>
                    </select>
                </div>
                <div className="mt-4 -mx-6 -mb-6 overflow-x-auto">
                    <table className="min-w-full text-sm">
                        <thead className="bg-dark-3">
                            <tr>
                                <th className="py-3 px-3 text-left font-semibold text-white cursor-pointer" onClick={() => handleSort('creationDate')}>Date <SortIndicator columnKey="creationDate" /></th>
                                <th className="py-3 px-3 text-left font-semibold text-white cursor-pointer" onClick={() => handleSort('memberName')}>Member <SortIndicator columnKey="memberName" /></th>
                                <th className="py-3 px-3 text-left font-semibold text-white">Goal</th>
                                <th className="py-3 px-3 text-left font-semibold text-white">Created By</th>
                                <th className="py-3 px-3 text-left font-semibold text-white">Plan Status</th>
                                <th className="py-3 px-3 text-center font-semibold text-white">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-dark-3">
                            {filteredAndSortedPlans.map(plan => (
                                <tr key={plan.id}>
                                    <td className="p-3">{plan.creationDate}</td>
                                    <td className="p-3 font-medium text-white">{plan.memberName}</td>
                                    <td className="p-3">{plan.goal}</td>
                                    <td className="p-3">{plan.creatorName}</td>
                                    <td className="p-3">{getStatusChip(plan.status)}</td>
                                    <td className="p-3 text-center space-x-2">
                                        <button onClick={() => { setSelectedPlanForProgress(plan); setView('progress'); }} className="text-green-400 hover:text-green-300 p-1" title="View Progress">{ICONS.chartBar}</button>
                                        <button onClick={() => { setSelectedPlanToEdit(plan); setIsModalOpen(true); }} className="text-brand-secondary hover:text-brand-primary p-1" title="Edit Plan">{ICONS.edit}</button>
                                        <button onClick={() => onDeleteDietPlan(plan.id)} className="text-gray-400 hover:text-brand-accent p-1" title="Delete Plan">{ICONS.trash}</button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </Card>
            <DietPlanFormModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} onSave={handleSavePlan} plan={selectedPlanToEdit} members={members} activeRole={activeRole} currentUser={currentUser} activeGymId={activeGymId} />
        </>
    );
};

const MemberDietPlanView: React.FC<Pick<NutritionPageProps, 'dietPlans' | 'loggedInMemberId'>> = ({ dietPlans, loggedInMemberId }) => {
    const [openPlanId, setOpenPlanId] = useState<string | null>(null);

    const myPlans = useMemo(() => {
        return dietPlans
            .filter(p => p.memberId === loggedInMemberId)
            .sort((a, b) => new Date(b.creationDate).getTime() - new Date(a.creationDate).getTime());
    }, [dietPlans, loggedInMemberId]);

    const togglePlan = (id: string) => setOpenPlanId(prev => (prev === id ? null : id));
    
    return (
        <>
            <h2 className="text-2xl sm:text-3xl font-bold text-white">My Diet Plans</h2>
            <div className="space-y-4">
                {myPlans.length > 0 ? myPlans.map(plan => (
                    <div key={plan.id} className="bg-dark-2 rounded-lg border border-dark-3 overflow-hidden">
                        <button onClick={() => togglePlan(plan.id)} className="w-full p-4 flex justify-between items-center text-left">
                            <div>
                                <p className="text-lg font-semibold text-white">{plan.goal} <span className="ml-2">{getStatusChip(plan.status)}</span></p>
                                <p className="text-sm text-gray-400">Created on {plan.creationDate} by {plan.creatorName}</p>
                            </div>
                            <span className={`transform transition-transform ${openPlanId === plan.id ? 'rotate-180' : ''}`}>{ICONS.chevronDown}</span>
                        </button>
                        {openPlanId === plan.id && (
                            <div className="p-4 border-t border-dark-3 animate-fade-in -mx-4 -mb-4">
                               <table className="min-w-full text-sm">
                                    <thead className="bg-dark-3/50">
                                        <tr>
                                            <th className="p-2 text-left font-semibold text-white">Time</th>
                                            <th className="p-2 text-left font-semibold text-white">Meal Name</th>
                                            <th className="p-2 text-left font-semibold text-white">Size</th>
                                            <th className="p-2 text-left font-semibold text-white">Remarks</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {plan.meals.map(meal => (
                                            <tr key={meal.time} className="border-b border-dark-3">
                                                <td className="p-2 font-semibold text-brand-secondary">{meal.time}</td>
                                                <td className="p-2 text-white">{meal.mealName}</td>
                                                <td className="p-2 text-gray-300">{meal.mealSize}</td>
                                                <td className="p-2 text-gray-400">{meal.remarks}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                               </table>
                            </div>
                        )}
                    </div>
                )) : (
                    <Card title="No Diet Plans" icon={ICONS.leaf}>
                        <p className="text-center text-gray-400 p-6">You do not have any diet plans. Please contact a gym trainer or nutritionist to get a personalized plan.</p>
                    </Card>
                )}
            </div>
        </>
    );
};

const NutritionPage: React.FC<NutritionPageProps> = (props) => {
    const isStaff = [Role.Admin, Role.Employee, Role.AppAdmin].includes(props.activeRole);

    return (
        <div className="space-y-6">
            {isStaff ? <StaffDietPlanView {...props} /> : <MemberDietPlanView {...props} />}
        </div>
    );
};

export default NutritionPage;