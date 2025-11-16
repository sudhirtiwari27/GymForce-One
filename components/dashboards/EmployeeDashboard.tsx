import React, { useMemo, useState } from 'react';
import Card from '../ui/Card';
import { ICONS } from '../../constants';
import { Member, Employee, AttendanceLog, MembershipPlan, PlanType } from '../../types';
import Toast from '../ui/Toast';

interface EmployeeDashboardProps {
    onNavigate: (page: string) => void;
    members: Member[];
    loggedInEmployee: Employee;
    attendance: AttendanceLog[];
    plans: MembershipPlan[];
}

const EmployeeDashboard: React.FC<EmployeeDashboardProps> = ({ onNavigate, members, loggedInEmployee, attendance, plans }) => {
    const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

    const assignedMembers = useMemo(() => {
        return members.filter(member => {
            const membershipPlanDetails = plans.find(p => p.name === member.membershipPlan && p.planType === PlanType.Membership);
            const hasPt = !!member.ptPlan || (!!membershipPlanDetails && !!membershipPlanDetails.includesPt);
            return hasPt && member.trainerName === loggedInEmployee.name;
        });
    }, [members, loggedInEmployee.name, plans]);

    const { todayStatus, checkInTime } = useMemo(() => {
        const todayStr = new Date().toISOString().split('T')[0];
        const todayLog = attendance.find(log => log.userId === loggedInEmployee.userId && log.date === todayStr);
        if (todayLog && todayLog.status === 'Present') {
            return { todayStatus: 'Present', checkInTime: todayLog.checkInTime };
        }
        return { todayStatus: 'Absent', checkInTime: null };
    }, [attendance, loggedInEmployee.userId]);

    const weeklyHours = useMemo(() => {
        const today = new Date();
        const dayOfWeek = today.getDay(); // Sunday - 0, Monday - 1, etc.
        const startOfWeek = new Date(today);
        startOfWeek.setDate(today.getDate() - dayOfWeek);
        startOfWeek.setHours(0, 0, 0, 0);

        const endOfWeek = new Date(startOfWeek);
        endOfWeek.setDate(startOfWeek.getDate() + 6);
        endOfWeek.setHours(23, 59, 59, 999);
        
        const startOfWeekStr = startOfWeek.toISOString().split('T')[0];
        const endOfWeekStr = endOfWeek.toISOString().split('T')[0];

        const presentDaysThisWeek = attendance.filter(log => 
            log.userId === loggedInEmployee.userId &&
            log.date >= startOfWeekStr &&
            log.date <= endOfWeekStr &&
            log.status === 'Present'
        ).length;

        // Assuming an 8-hour workday
        return presentDaysThisWeek * 8;
    }, [attendance, loggedInEmployee.userId]);

    const weeklyHoursPercentage = (weeklyHours / 40) * 100;

    return (
        <div className="space-y-8 animate-fade-in">
             {toast && <Toast type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
            <h2 className="text-2xl sm:text-3xl font-bold text-white">Welcome Back, {loggedInEmployee.name.split(' ')[0]}!</h2>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Left Column */}
                <div className="lg:col-span-1 space-y-8">
                    <Card title="My Attendance Overview" icon={ICONS.check} iconColorClass="text-green-400">
                        <div className="mt-4 space-y-3">
                            <div>
                                <p className="text-sm text-gray-400">Today's Status</p>
                                <p className={`text-lg font-semibold ${todayStatus === 'Present' ? 'text-white' : 'text-red-400'}`}>
                                    {todayStatus}
                                    {checkInTime && <span className="text-sm text-gray-300"> (Checked-in at {checkInTime})</span>}
                                </p>
                            </div>
                             <div>
                                <p className="text-sm text-gray-400">Weekly Hours</p>
                                <div className="w-full bg-dark-3 rounded-full h-2.5 mt-1">
                                    <div className="bg-brand-secondary h-2.5 rounded-full" style={{ width: `${weeklyHoursPercentage}%` }}></div>
                                </div>
                                <p className="text-right text-sm font-bold text-brand-secondary">{weeklyHours} / 40 hours</p>
                            </div>
                             <div>
                                <p className="text-sm text-gray-400">Available Leaves</p>
                                <p className="text-lg font-semibold text-white">{loggedInEmployee.availableLeaves ?? 0} days</p>
                            </div>
                             {loggedInEmployee.idCardCode && (
                                <div>
                                    <p className="text-sm text-gray-400">ID Card Code</p>
                                    <p className="text-lg font-semibold text-white bg-dark-3 px-3 py-1 rounded-md inline-block">{loggedInEmployee.idCardCode}</p>
                                </div>
                            )}
                            <div className="pt-2">
                                <button 
                                    onClick={() => onNavigate('Attendance')}
                                    className="w-full bg-dark-3 hover:bg-dark-1 text-white font-semibold py-2 px-4 rounded-lg transition-colors duration-200"
                                >
                                    View Full Attendance Log
                                </button>
                            </div>
                        </div>
                    </Card>

                    <Card title="Quick Actions" icon={ICONS.puzzle} iconColorClass="text-cyan-400">
                        <div className="mt-4 space-y-3">
                            <button onClick={() => onNavigate('Attendance')} className="w-full text-left p-3 rounded-lg transition-colors duration-200 text-gray-300 hover:bg-dark-3 hover:text-white flex items-center">
                                {ICONS.check} <span className="ml-3">Manage Member Attendance</span>
                            </button>
                            <button onClick={() => onNavigate('Health Tracking')} className="w-full text-left p-3 rounded-lg transition-colors duration-200 text-gray-300 hover:bg-dark-3 hover:text-white flex items-center">
                                {ICONS.heart} <span className="ml-3">Track Health Data</span>
                            </button>
                             <button onClick={() => onNavigate('Workout Progress')} className="w-full text-left p-3 rounded-lg transition-colors duration-200 text-gray-300 hover:bg-dark-3 hover:text-white flex items-center">
                                {ICONS.dumbbell} <span className="ml-3">Log Workouts</span>
                            </button>
                        </div>
                    </Card>
                </div>

                {/* Right Column */}
                <div className="lg:col-span-2">
                    <Card title="Assigned PT Members" icon={ICONS.users} iconColorClass="text-brand-primary">
                        <div className="mt-4 -mx-6 -mb-6 overflow-x-auto">
                            <table className="min-w-full">
                                <thead className="bg-dark-3">
                                    <tr>
                                        <th scope="col" className="py-3.5 pl-4 pr-3 text-left text-sm font-semibold text-white sm:pl-6">Name</th>
                                        <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-white">Plan</th>
                                        <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-white">Status</th>
                                        <th scope="col" className="relative py-3.5 pl-3 pr-4 sm:pr-6">
                                            <span className="sr-only">View Progress</span>
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-dark-3">
                                    {assignedMembers.map(member => (
                                        <tr key={member.id}>
                                            <td className="whitespace-nowrap py-4 pl-4 pr-3 text-sm font-medium text-white sm:pl-6">{member.name}</td>
                                            <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-300">
                                                {member.ptPlan || (
                                                    <span className="italic text-gray-400">Via Membership</span>
                                                )}
                                            </td>
                                            <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-300">
                                                <span className="px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-500/20 text-green-300">
                                                    Active PT
                                                </span>
                                            </td>
                                            <td className="whitespace-nowrap py-4 pl-3 pr-4 text-right text-sm font-medium sm:pr-6">
                                                <button 
                                                    onClick={() => onNavigate('Health Progress')}
                                                    className="text-brand-primary hover:text-opacity-80 font-semibold"
                                                >
                                                    View Progress
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                            {assignedMembers.length === 0 && (
                                <div className="text-center py-10">
                                    <p className="text-gray-400">No members are currently assigned to you for Personal Training.</p>
                                </div>
                            )}
                        </div>
                    </Card>
                </div>
            </div>
        </div>
    );
};

export default EmployeeDashboard;