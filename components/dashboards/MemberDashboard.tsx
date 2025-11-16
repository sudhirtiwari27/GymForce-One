import React, { useState, useCallback, useMemo } from 'react';
import Card from '../ui/Card';
import { ICONS } from '../../constants';
import { getTodaysWorkoutPlan } from '../../services/geminiService';
import { Member, AttendanceLog, WorkoutLog, Role, DietPlan, DietLog, Meal, MembershipPlan, PlanType, PaymentFrequency } from '../../types';
import { marked } from 'marked';
import WorkoutLogModal from '../health/WorkoutLogModal';
import Toast from '../ui/Toast';

// Sanitize HTML to prevent XSS attacks from AI-generated content.
marked.setOptions({
  gfm: true,
  breaks: true,
  sanitize: true,
});

interface MemberDashboardProps {
    member: Member;
    attendance: AttendanceLog[];
    workouts: WorkoutLog[];
    onSaveLog: (log: WorkoutLog) => void;
    activeRole: Role;
    loggedInMemberId: string;
    activeGymId?: string;
    dietPlans: DietPlan[];
    dietLogs: DietLog[];
    setDietLogs: React.Dispatch<React.SetStateAction<DietLog[]>>;
    plans: MembershipPlan[];
}

const MemberDashboard: React.FC<MemberDashboardProps> = ({ member, attendance, workouts, onSaveLog, activeRole, loggedInMemberId, activeGymId, dietPlans, dietLogs, setDietLogs, plans }) => {
    const [plan, setPlan] = useState<string>('');
    const [isLoadingPlan, setIsLoadingPlan] = useState<boolean>(false);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedLog, setSelectedLog] = useState<WorkoutLog | null>(null);
    const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

    const lastWorkout = useMemo(() => {
        if (!workouts || workouts.length === 0) return null;
        return workouts.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0];
    }, [workouts]);

    const handleGetPlan = useCallback(async () => {
        setIsLoadingPlan(true);
        setPlan('');
        const newPlan = await getTodaysWorkoutPlan(lastWorkout?.exercise || 'rest day');
        const htmlPlan = marked(newPlan);
        setPlan(htmlPlan as string);
        setIsLoadingPlan(false);
    }, [lastWorkout]);
    
    const calculateNextDueDate = useCallback((lastPaymentDateStr: string, planName: string): string => {
        const plan = plans.find(p => p.name === planName && p.planType === PlanType.Membership);
        if (!plan || !lastPaymentDateStr) return 'N/A';

        const lastPaymentDate = new Date(lastPaymentDateStr);
        if (isNaN(lastPaymentDate.getTime())) return 'N/A';

        const nextDueDate = new Date(lastPaymentDate);
        const { frequency, customMonths } = plan;

        if (frequency === PaymentFrequency.Monthly) nextDueDate.setMonth(lastPaymentDate.getMonth() + 1);
        else if (frequency === PaymentFrequency.Quarterly) nextDueDate.setMonth(lastPaymentDate.getMonth() + 3);
        else if (frequency === PaymentFrequency.Annually) nextDueDate.setFullYear(lastPaymentDate.getFullYear() + 1);
        else if (frequency === PaymentFrequency.Custom && customMonths && customMonths > 0) {
            nextDueDate.setMonth(lastPaymentDate.getMonth() + customMonths);
        } else {
            // Default or unknown frequency, fallback to monthly
            nextDueDate.setMonth(lastPaymentDate.getMonth() + 1);
        }
        return nextDueDate.toISOString().split('T')[0];
    }, [plans]);

    const nextDueDate = useMemo(() => calculateNextDueDate(member.lastMembershipPaymentDate, member.membershipPlan), [member.lastMembershipPaymentDate, member.membershipPlan, calculateNextDueDate]);
    
    const recentAttendance = useMemo(() => attendance.slice(0, 5), [attendance]);
    
    const recentWorkouts = useMemo(() => {
        return workouts
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
            .slice(0, 10);
    }, [workouts]);

    const todaysPlan = useMemo(() => {
        return dietPlans
            .filter(p => p.status === 'Active')
            .sort((a, b) => new Date(b.creationDate).getTime() - new Date(a.creationDate).getTime())[0];
    }, [dietPlans]);

    const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);

    const handleToggleCompletion = (mealTime: Meal['time'], isCompleted: boolean) => {
        if (!todaysPlan) return;
    
        const existingLogIndex = dietLogs.findIndex(log => 
            log.dietPlanId === todaysPlan.id && 
            log.date === todayStr && 
            log.mealTime === mealTime
        );
    
        if (existingLogIndex > -1) {
            const updatedLogs = [...dietLogs];
            updatedLogs[existingLogIndex] = { ...updatedLogs[existingLogIndex], completed: isCompleted };
            setDietLogs(updatedLogs);
        } else if (isCompleted) {
            const newLog: DietLog = {
                id: `dl_${Date.now()}`,
                memberId: member.id,
                dietPlanId: todaysPlan.id,
                date: todayStr,
                mealTime: mealTime,
                completed: true,
                gymId: member.gymId,
            };
            setDietLogs(prev => [newLog, ...prev]);
        }
    };
    
    const renderPerformance = (log: WorkoutLog) => {
        if (log.exerciseType === 'Strength Training') {
            const weight = log.maxWeight === 0 ? 'BW' : `${log.maxWeight}kg`;
            return `${weight} × ${log.sets || 0}s × ${log.reps || 0}r`;
        }
        if (log.exerciseType === 'Cardio') {
            return `${log.durationMinutes || 0} min / ${log.distanceKm || 0} km`;
        }
        if (log.exerciseType === 'Flexibility' || log.exerciseType === 'Functional') {
            return `${log.durationMinutes || 0} min`;
        }
        // Fallback for old data or unspecified type
        if (log.maxWeight || log.sets || log.reps) {
            return `${log.maxWeight || 0}kg × ${log.sets || 0}s × ${log.reps || 0}r`;
        }
        return 'N/A';
    };

    const handleAddLog = () => {
        setSelectedLog(null);
        setIsModalOpen(true);
    };

    const handleEditLog = (log: WorkoutLog) => {
        setSelectedLog(log);
        setIsModalOpen(true);
    };
    
    const handleSaveWithToast = (log: WorkoutLog) => {
        onSaveLog(log);
        setToast({ type: 'success', message: 'Workout log saved successfully!' });
    };


    return (
        <div className="space-y-8 animate-fade-in">
            {toast && <Toast type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
            <h2 className="text-2xl sm:text-3xl font-bold text-white">Welcome Back, {member.name.split(' ')[0]}!</h2>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Left Column */}
                <div className="lg:col-span-1 space-y-8">
                    <Card title="My Membership" icon={ICONS.creditCard} iconColorClass="text-brand-primary">
                        <div className="mt-4 space-y-3">
                            <div>
                                <p className="text-sm text-gray-400">Current Plan</p>
                                <p className="text-lg font-semibold text-white">{member.membershipPlan}</p>
                            </div>
                            <div>
                                <p className="text-sm text-gray-400">Next Payment Due</p>
                                <p className="text-lg font-semibold text-brand-accent">{nextDueDate}</p>
                            </div>
                            {member.idCardCode && (
                                <div>
                                    <p className="text-sm text-gray-400">ID Card Code</p>
                                    <p className="text-lg font-semibold text-white bg-dark-3 px-3 py-1 rounded-md inline-block">{member.idCardCode}</p>
                                </div>
                            )}
                        </div>
                    </Card>

                    <Card title="Today's Diet Plan" icon={ICONS.leaf} iconColorClass="text-green-400">
                        {todaysPlan ? (
                            <div className="mt-2 space-y-3 max-h-96 overflow-y-auto pr-2">
                                {todaysPlan.meals.map(meal => {
                                     const isCompleted = dietLogs.some(log => 
                                        log.dietPlanId === todaysPlan.id && 
                                        log.date === todayStr && 
                                        log.mealTime === meal.time && 
                                        log.completed
                                    );
                                    return (
                                        <div key={meal.time} className="flex items-start space-x-3">
                                            <input
                                                type="checkbox"
                                                id={`meal-${meal.time}`}
                                                checked={isCompleted}
                                                onChange={(e) => handleToggleCompletion(meal.time, e.target.checked)}
                                                className="form-checkbox h-5 w-5 bg-dark-3 border-dark-1 text-brand-primary focus:ring-brand-primary rounded mt-1 cursor-pointer"
                                            />
                                            <label htmlFor={`meal-${meal.time}`} className="flex-1 cursor-pointer">
                                                <p className={`font-semibold ${isCompleted ? 'text-gray-400 line-through' : 'text-white'}`}>{meal.time}</p>
                                                <p className={`text-sm ${isCompleted ? 'text-gray-500' : 'text-gray-300'}`}>{meal.mealName} ({meal.mealSize})</p>
                                                {meal.remarks && <p className={`text-xs ${isCompleted ? 'text-gray-600' : 'text-gray-400'}`}>{meal.remarks}</p>}
                                            </label>
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                             <div className="flex items-center justify-center h-full text-gray-400 min-h-[120px]">
                                <p>No active diet plan assigned for today.</p>
                            </div>
                        )}
                    </Card>

                    <Card title="My Attendance" icon={ICONS.check} iconColorClass="text-green-400">
                        <ul className="space-y-2 mt-2">
                            {recentAttendance.map(log => (
                                <li key={log.id} className="flex justify-between items-center text-sm">
                                    <span className="text-gray-300">{log.date}</span>
                                    <span className="font-semibold text-green-400">Checked In at {log.checkInTime}</span>
                                </li>
                            ))}
                        </ul>
                         {recentAttendance.length === 0 && <p className="text-gray-400 text-center py-4">No recent check-ins.</p>}
                    </Card>
                </div>

                {/* Right Column */}
                <div className="lg:col-span-2 space-y-8">
                    <Card title="My Workout Hub" icon={ICONS.dumbbell} iconColorClass="text-brand-secondary">
                        <div className="mt-4">
                             <div className="flex justify-between items-center mb-2">
                                <h4 className="text-md font-semibold text-white">Last 10 Workouts</h4>
                                <button onClick={handleAddLog} className="bg-brand-secondary/80 text-white hover:bg-brand-secondary font-bold py-1 px-3 rounded-lg transition-colors duration-300 text-xs flex items-center">
                                    {ICONS.plus} <span className="ml-1">Log Workout</span>
                                </button>
                            </div>
                            <div className="max-h-48 overflow-y-auto pr-2 text-sm space-y-2">
                                {recentWorkouts.map(w => (
                                    <div key={w.id} className="flex justify-between items-center p-2 bg-dark-3 rounded-md">
                                        <div className="flex-1">
                                            <span className="text-gray-300">{w.date}</span>
                                            <span className="font-bold text-white ml-4">{w.exercise}</span>
                                             {w.exerciseType && <span className="ml-2 px-2 py-0.5 text-xs font-semibold rounded-full bg-brand-secondary/20 text-brand-secondary">{w.exerciseType}</span>}
                                        </div>
                                        <div className="flex-1 text-right">
                                            <span className="text-gray-400">{renderPerformance(w)}</span>
                                        </div>
                                        <button onClick={() => handleEditLog(w)} className="ml-3 text-gray-400 hover:text-brand-primary p-1">
                                            {ICONS.edit}
                                        </button>
                                    </div>
                                ))}
                                {recentWorkouts.length === 0 && <p className="text-gray-400 text-center py-4">No workouts logged yet.</p>}
                            </div>

                            <div className="mt-6 pt-4 border-t border-dark-3">
                                <h4 className="text-md font-semibold text-white">AI Workout Recommendation</h4>
                                 <button 
                                    onClick={handleGetPlan} 
                                    disabled={isLoadingPlan}
                                    className="mt-2 w-full bg-brand-secondary text-white font-bold py-2 px-6 rounded-lg hover:bg-opacity-90 transition-all duration-300 disabled:bg-dark-3 disabled:cursor-not-allowed disabled:text-gray-500"
                                >
                                    {isLoadingPlan ? 'Generating...' : "Recommend Today's Workout"}
                                </button>
                                {isLoadingPlan ? (
                                    <div className="flex items-center justify-center h-24">
                                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-secondary"></div>
                                    </div>
                                ) : (
                                    plan && <div className="prose prose-invert prose-sm mt-4 bg-dark-3 p-4 rounded-lg" dangerouslySetInnerHTML={{ __html: plan }} />
                                )}
                            </div>
                        </div>
                    </Card>
                </div>
            </div>
            <WorkoutLogModal 
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onSave={handleSaveWithToast}
                log={selectedLog}
                members={[member]}
                activeRole={activeRole}
                loggedInMemberId={loggedInMemberId}
                activeGymId={activeGymId}
                allWorkoutLogs={workouts}
            />
        </div>
    );
};

export default MemberDashboard;