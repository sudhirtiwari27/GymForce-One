import React, { useState, useEffect, useMemo } from 'react';
import Card from '../ui/Card';
import { ICONS } from '../../constants';
import DetailedAttendanceView from './DetailedAttendanceView';
import { AttendanceRecord, AdminReminder, Member, PromotionSettings, MembershipPlan, PaymentFrequency, PlanType, AttendanceLog, Employee, Gym } from '../../types';
import usePersistentState from '../../hooks/usePersistentState';
import Toast from '../ui/Toast';

const upcomingHolidays = [
    { name: 'Labor Day', date: 'Monday, Sep 2' },
    { name: 'Thanksgiving', date: 'Thursday, Nov 28' },
    { name: 'Christmas Day', date: 'Wednesday, Dec 25' },
    { name: 'New Year\'s Day', date: 'Wednesday, Jan 1, 2025' },
];

interface AdminDashboardProps {
    members: Member[];
    plans: MembershipPlan[];
    promotionSettings: PromotionSettings;
    attendance: AttendanceLog[];
    employees: Employee[];
    activeGym: Gym | undefined;
}

interface DuesItem {
    name: string;
    mobile: string;
    plan: string;
    serviceType: PlanType;
    lastPaymentDate: string;
    dueDateText: string;
    isOverdue: boolean;
    sortKey: number; // negative for overdue, positive for upcoming
}

const AttendanceProgress: React.FC<{ title: string, attended: number, total: number, colorClass: string }> = ({ title, attended, total, colorClass }) => {
    const percentage = total > 0 ? Math.round((attended / total) * 100) : 0;
    return (
        <div>
            <div className="flex justify-between items-baseline mb-1">
                <span className="font-semibold text-light-1">{title}</span>
                <span className="text-sm text-light-2">{attended} / {total}</span>
            </div>
            <div className="w-full bg-dark-3 rounded-full h-2.5">
                <div className={`${colorClass} h-2.5 rounded-full`} style={{ width: `${percentage}%` }}></div>
            </div>
            <p className={`text-right font-bold text-lg ${colorClass.replace('bg-', 'text-')}`}>{percentage}%</p>
        </div>
    );
};

const AdminDashboard: React.FC<AdminDashboardProps> = ({ members, plans, promotionSettings, attendance, employees, activeGym }) => {
    const [view, setView] = useState<'dashboard' | 'employee_attendance' | 'member_attendance'>('dashboard');
    const [reminders, setReminders] = usePersistentState<AdminReminder[]>('gymforce_admin_reminders', []);
    const [newReminderText, setNewReminderText] = useState('');
    const [newReminderDate, setNewReminderDate] = useState(new Date().toISOString().split('T')[0]);
    const [bulkMessage, setBulkMessage] = useState('');
    const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
    const [isSending, setIsSending] = useState(false);
    
    const activeGymName = activeGym?.name || 'GymForce One';
    
    const [currentTime, setCurrentTime] = useState(new Date());
    
    useEffect(() => {
        const timerId = setInterval(() => {
            setCurrentTime(new Date());
        }, 1000);
        return () => clearInterval(timerId);
    }, [activeGym?.timezone]);

    const formattedDate = useMemo(() => {
        const timeZone = activeGym?.timezone || 'Asia/Kolkata';
        try {
            const dateString = currentTime.toLocaleDateString('en-US', {
                weekday: 'long', month: 'long', day: 'numeric', timeZone,
            });
            const timeString = currentTime.toLocaleTimeString('en-US', {
                hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true, timeZone,
            });
            return { dateString, timeString };
        } catch (e) {
            console.error("Invalid timezone, falling back:", timeZone);
            return {
                 dateString: currentTime.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }),
                 timeString: currentTime.toLocaleTimeString('en-US')
            };
        }
    }, [currentTime, activeGym?.timezone]);


    const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);

    const todaysAttendanceLogs = useMemo(() => {
        return attendance.filter(log => log.date === todayStr);
    }, [attendance, todayStr]);

    const attendanceData = useMemo(() => {
        const presentMembers = todaysAttendanceLogs.filter(log => log.userType === 'Member' && log.status === 'Present').length;
        const presentEmployees = todaysAttendanceLogs.filter(log => log.userType === 'Employee' && log.status === 'Present').length;

        const totalActiveMembers = members.filter(m => m.memberStatus === 'Active').length;
        const totalActiveEmployees = employees.filter(e => e.employmentStatus === 'Active').length;

        return {
            employees: { attended: presentEmployees, total: totalActiveEmployees },
            members: { attended: presentMembers, total: totalActiveMembers },
        };
    }, [todaysAttendanceLogs, members, employees]);

    const allEmployeesDataForToday: AttendanceRecord[] = useMemo(() => {
        const activeEmployees = employees.filter(e => e.employmentStatus === 'Active');
        const todaysPresentLogs = todaysAttendanceLogs.filter(log => log.userType === 'Employee' && log.status === 'Present');
        
        return activeEmployees.map(employee => {
            const log = todaysPresentLogs.find(l => l.userId === employee.id);
            return {
                name: employee.name,
                status: log ? 'Present' : 'Absent',
                checkInTime: log?.checkInTime,
            };
        });
    }, [employees, todaysAttendanceLogs]);

    const allMembersDataForToday: AttendanceRecord[] = useMemo(() => {
        const activeMembers = members.filter(m => m.memberStatus === 'Active');
        const todaysPresentLogs = todaysAttendanceLogs.filter(log => log.userType === 'Member' && log.status === 'Present');

        return activeMembers.map(member => {
            const log = todaysPresentLogs.find(l => l.userId === member.id);
            return {
                name: member.name,
                status: log ? 'Present' : 'Absent',
                checkInTime: log?.checkInTime,
            };
        });
    }, [members, todaysAttendanceLogs]);
    
    const paymentDuesData = useMemo(() => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const sevenDaysFromNow = new Date(today);
        sevenDaysFromNow.setDate(today.getDate() + 7);

        const activeMembers = members.filter(m => m.memberStatus === 'Active');
        const dues: DuesItem[] = [];
        
        const getDueDate = (lastPaymentDateStr: string, plan: MembershipPlan): Date | null => {
            const lastPaymentDate = new Date(lastPaymentDateStr);
            if (isNaN(lastPaymentDate.getTime())) return null;

            const nextDueDate = new Date(lastPaymentDate);
            const frequency = plan.frequency;

            if (frequency === PaymentFrequency.Monthly) nextDueDate.setMonth(lastPaymentDate.getMonth() + 1);
            else if (frequency === PaymentFrequency.Quarterly) nextDueDate.setMonth(lastPaymentDate.getMonth() + 3);
            else if (frequency === PaymentFrequency.Annually) nextDueDate.setFullYear(lastPaymentDate.getFullYear() + 1);
            else if (frequency === PaymentFrequency.Custom && plan.customMonths && plan.customMonths > 0) {
                 nextDueDate.setMonth(lastPaymentDate.getMonth() + plan.customMonths);
            } else {
                return null;
            }
            return nextDueDate;
        };

        activeMembers.forEach(member => {
            // Check Membership Dues
            const membershipPlan = plans.find(p => p.name === member.membershipPlan && p.planType === PlanType.Membership);
            if (membershipPlan) {
                const nextDueDate = getDueDate(member.lastMembershipPaymentDate, membershipPlan);
                if (nextDueDate) {
                    if (nextDueDate < today) { // Overdue
                        const diffTime = today.getTime() - nextDueDate.getTime();
                        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                        dues.push({ name: member.name, mobile: member.mobile, plan: member.membershipPlan, serviceType: PlanType.Membership, lastPaymentDate: member.lastMembershipPaymentDate, dueDateText: `Overdue by ${diffDays} day(s)`, isOverdue: true, sortKey: -diffDays });
                    } else if (nextDueDate <= sevenDaysFromNow) { // Upcoming
                        const diffTime = nextDueDate.getTime() - today.getTime();
                        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                        dues.push({ name: member.name, mobile: member.mobile, plan: member.membershipPlan, serviceType: PlanType.Membership, lastPaymentDate: member.lastMembershipPaymentDate, dueDateText: diffDays === 0 ? 'Today' : `In ${diffDays} day(s)`, isOverdue: false, sortKey: diffDays });
                    }
                }
            }

            // Check PT Dues
            const ptPlan = plans.find(p => p.name === member.ptPlan && p.planType === PlanType.PersonalTraining);
            if (ptPlan && member.lastPtPaymentDate) {
                 const nextDueDate = getDueDate(member.lastPtPaymentDate, ptPlan);
                 if (nextDueDate) {
                     if (nextDueDate < today) { // Overdue
                        const diffTime = today.getTime() - nextDueDate.getTime();
                        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                        dues.push({ name: member.name, mobile: member.mobile, plan: ptPlan.name, serviceType: PlanType.PersonalTraining, lastPaymentDate: member.lastPtPaymentDate, dueDateText: `Overdue by ${diffDays} day(s)`, isOverdue: true, sortKey: -diffDays });
                    } else if (nextDueDate <= sevenDaysFromNow) { // Upcoming
                        const diffTime = nextDueDate.getTime() - today.getTime();
                        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                        dues.push({ name: member.name, mobile: member.mobile, plan: ptPlan.name, serviceType: PlanType.PersonalTraining, lastPaymentDate: member.lastPtPaymentDate, dueDateText: diffDays === 0 ? 'Today' : `In ${diffDays} day(s)`, isOverdue: false, sortKey: diffDays });
                    }
                 }
            }
        });
        
        dues.sort((a, b) => a.sortKey - b.sortKey);
        return dues;
    }, [members, plans]);

    const sortedReminders = useMemo(() => {
        return [...reminders].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    }, [reminders]);

    const handleSendReminder = (name: string) => {
        // In a real app, this would trigger an email or SMS
        alert(`Reminder sent to ${name}!`);
    };
    
    const handleSendBulkMessage = () => {
        if (isSending) return;

        if (!promotionSettings.whatsappNumber) {
            setToast({ type: 'error', message: 'Please configure a WhatsApp number in Settings first.' });
            return;
        }

        if (!bulkMessage.trim()) {
            setToast({ type: 'error', message: 'Please write a message to send.' });
            return;
        }
        
        const activeMembers = members.filter(m => m.memberStatus === 'Active');
        if (activeMembers.length === 0) {
             setToast({ type: 'error', message: 'There are no active members to message.' });
            return;
        }
        
        setIsSending(true);

        const fullMessage = `Message from GymForce One (Contact: ${promotionSettings.whatsappNumber}):\n\n${bulkMessage}`;
        const whatsappLink = `https://wa.me/?text=${encodeURIComponent(fullMessage)}`;
        
        window.open(whatsappLink, '_blank');
        
        setTimeout(() => {
            setIsSending(false);
            setToast({ type: 'success', message: 'WhatsApp opened. Paste your message and select a group/contact.' });
        }, 500);
    };
    
    const handleAddReminder = (e: React.FormEvent) => {
        e.preventDefault();
        if (newReminderText.trim()) {
            const newReminderObj: AdminReminder = {
                id: `rem-${Date.now()}`,
                text: newReminderText.trim(),
                date: newReminderDate,
            };
            setReminders(prev => [newReminderObj, ...prev]);
            setNewReminderText('');
        }
    };
    
    const handleDeleteReminder = (idToDelete: string) => {
        setReminders(prev => prev.filter(reminder => reminder.id !== idToDelete));
    };

    if (view === 'employee_attendance') {
        return <DetailedAttendanceView title="Today's Employee Attendance" data={allEmployeesDataForToday} onBack={() => setView('dashboard')} />;
    }
    if (view === 'member_attendance') {
        return <DetailedAttendanceView title="Today's Member Attendance" data={allMembersDataForToday} onBack={() => setView('dashboard')} />;
    }

    const timeZoneForDisplay = activeGym?.timezone || 'Asia/Kolkata';

  return (
    <div className="space-y-8">
      {toast && <Toast type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
      <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2">
          <h2 className="text-2xl sm:text-3xl font-bold text-light-1">{activeGymName}</h2>
          <p className="text-lg text-light-2">Administrator Dashboard</p>
      </div>
      
      {/* Stat Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card 
            title={
                <div className="flex items-baseline gap-2">
                    <span>Live Clock</span>
                    <span className="text-xs font-normal normal-case text-light-2 tracking-normal">
                        ({timeZoneForDisplay.replace(/_/g, ' ')})
                    </span>
                </div>
            } 
            icon={ICONS.clock} 
            iconColorClass="text-cyan-400" 
            className="lg:col-span-1"
        >
            <div className="flex flex-col mt-2">
                <p className="text-2xl font-semibold text-light-2">
                    {formattedDate.dateString}
                </p>
                <p className="text-5xl font-bold text-light-1 tabular-nums mt-1">
                    {formattedDate.timeString}
                </p>
            </div>
        </Card>

        <Card title="Today's Attendance" icon={ICONS.check} iconColorClass="text-green-400" className="lg:col-span-2">
            <div className="space-y-4 mt-2">
                <div 
                    className="p-2 -m-2 rounded-lg hover:bg-dark-3/50 transition-colors duration-200 cursor-pointer"
                    onClick={() => setView('employee_attendance')}
                >
                    <AttendanceProgress title="Employees" attended={attendanceData.employees.attended} total={attendanceData.employees.total} colorClass="bg-brand-secondary"/>
                </div>
                <div 
                    className="p-2 -m-2 rounded-lg hover:bg-dark-3/50 transition-colors duration-200 cursor-pointer"
                    onClick={() => setView('member_attendance')}
                >
                    <AttendanceProgress title="Members" attended={attendanceData.members.attended} total={attendanceData.members.total} colorClass="bg-brand-primary"/>
                </div>
            </div>
        </Card>
      </div>
      
      {/* Upcoming Payments */}
      <Card title="Upcoming & Overdue Payments" icon={ICONS.revenue}>
        <div className="mt-4 -mx-6 -mb-6 overflow-x-auto">
            <table className="min-w-full">
                <thead className="bg-dark-3">
                    <tr>
                        <th scope="col" className="py-3.5 pl-4 pr-3 text-left text-sm font-semibold text-light-1 sm:pl-6">Name</th>
                        <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-light-1">Mobile Number</th>
                        <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-light-1">Plan</th>
                        <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-light-1">Service Type</th>
                        <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-light-1">Last Payment Date</th>
                        <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-light-1">Due Status</th>
                        <th scope="col" className="relative py-3.5 pl-3 pr-4 sm:pr-6"><span className="sr-only">Send Reminder</span></th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-dark-3">
                    {paymentDuesData.length > 0 ? (
                        paymentDuesData.map((person, index) => (
                            <tr key={`${person.name}-${person.serviceType}-${index}`}>
                                <td className="whitespace-nowrap py-4 pl-4 pr-3 text-sm sm:pl-6">
                                    <div className="font-medium text-light-1">{person.name}</div>
                                </td>
                                <td className="whitespace-nowrap px-3 py-4 text-sm text-light-2">{person.mobile}</td>
                                <td className="whitespace-nowrap px-3 py-4 text-sm text-light-2">{person.plan}</td>
                                <td className="whitespace-nowrap px-3 py-4 text-sm text-light-2">
                                    <span className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${
                                        person.serviceType === 'Membership' 
                                        ? 'bg-brand-secondary/20 text-brand-secondary' 
                                        : 'bg-brand-accent/20 text-brand-accent'
                                    }`}>
                                        {person.serviceType}
                                    </span>
                                </td>
                                <td className="whitespace-nowrap px-3 py-4 text-sm text-light-2">{person.lastPaymentDate}</td>
                                <td className={`whitespace-nowrap px-3 py-4 text-sm font-semibold ${person.isOverdue ? 'text-red-400' : 'text-brand-accent'}`}>
                                    {person.dueDateText}
                                </td>
                                <td className="whitespace-nowrap py-4 pl-3 pr-4 text-right text-sm font-medium sm:pr-6">
                                    <button 
                                        onClick={() => handleSendReminder(person.name)}
                                        className="bg-brand-secondary/80 text-white hover:bg-brand-secondary font-bold py-2 px-3 rounded-lg transition-colors duration-300 text-xs"
                                    >
                                        Send Reminder
                                    </button>
                                </td>
                            </tr>
                        ))
                    ) : (
                        <tr>
                            <td colSpan={7} className="text-center py-10 text-light-2">
                                No overdue or upcoming payments.
                            </td>
                        </tr>
                    )}
                </tbody>
            </table>
        </div>
      </Card>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card title="Upcoming Holidays" icon={ICONS.calendar} iconColorClass="text-yellow-400">
            <ul className="space-y-3 mt-2 text-light-2">
                {upcomingHolidays.map((holiday) => (
                    <li key={holiday.name} className="flex justify-between items-center py-1">
                        <span className="font-medium text-light-1">{holiday.name}</span>
                        <span className="text-sm text-light-2 font-medium">{holiday.date}</span>
                    </li>
                ))}
            </ul>
        </Card>
        <Card title="Bulk Communication" icon={ICONS.mail} iconColorClass="text-blue-400">
            <div className="mt-2 flex flex-col h-full space-y-4">
                <textarea
                    rows={5}
                    value={bulkMessage}
                    onChange={(e) => setBulkMessage(e.target.value)}
                    placeholder="Write your announcement or promotion here..."
                    className="w-full bg-dark-3 border border-dark-1 text-light-1 rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none flex-grow"
                />
                 <button
                    onClick={handleSendBulkMessage}
                    disabled={isSending || !bulkMessage.trim()}
                    className="bg-brand-primary text-dark-1 font-bold py-3 px-6 rounded-lg hover:bg-opacity-90 transition-all duration-300 w-full disabled:bg-dark-3 disabled:cursor-not-allowed disabled:text-gray-500"
                >
                    {isSending ? 'Opening WhatsApp...' : 'Send Message to All Members'}
                </button>
                 <p className="text-xs text-center text-light-2">
                    This will open WhatsApp with your message pre-filled. You can then send it to a member group or broadcast list.
                </p>
            </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-8">
        <Card title="Reminders for Admin" icon={ICONS.bell} iconColorClass="text-yellow-400">
            <div className="mt-2 flex flex-col">
                <div className="overflow-y-auto max-h-48 -mx-6 -mb-2">
                    <table className="min-w-full">
                        <thead className="bg-dark-3 sticky top-0">
                            <tr>
                                <th scope="col" className="py-3 pl-4 pr-3 text-left text-sm font-semibold text-light-1 sm:pl-6">Reminder</th>
                                <th scope="col" className="px-3 py-3 text-left text-sm font-semibold text-light-1">Reminder Date</th>
                                <th scope="col" className="relative py-3 pl-3 pr-4 sm:pr-6"><span className="sr-only">Actions</span></th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-dark-3 bg-dark-2">
                            {sortedReminders.length > 0 ? (
                                sortedReminders.map((reminder) => (
                                    <tr key={reminder.id} className="group hover:bg-dark-3/50">
                                        <td className="whitespace-normal py-3 pl-4 pr-3 text-sm text-light-2 sm:pl-6 break-words">{reminder.text}</td>
                                        <td className="whitespace-nowrap px-3 py-3 text-sm text-light-2">{reminder.date}</td>
                                        <td className="relative whitespace-nowrap py-3 pl-3 pr-4 text-right text-sm font-medium sm:pr-6">
                                            <button
                                                onClick={() => handleDeleteReminder(reminder.id)}
                                                className="text-gray-500 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
                                                aria-label="Delete reminder"
                                            >
                                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                </svg>
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={3} className="text-center py-8 text-light-2">
                                        No reminders set. Add one below!
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
                
                <form onSubmit={handleAddReminder} className="mt-4 flex flex-col sm:flex-row gap-2 border-t border-dark-3 pt-4">
                    <input
                        type="text"
                        value={newReminderText}
                        onChange={(e) => setNewReminderText(e.target.value)}
                        placeholder="Add a new reminder..."
                        className="flex-grow bg-dark-3 border border-dark-1 text-light-1 rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none"
                    />
                     <input
                        type="date"
                        value={newReminderDate}
                        onChange={(e) => setNewReminderDate(e.target.value)}
                        className="bg-dark-3 border border-dark-1 text-light-1 rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none"
                    />
                    <button type="submit" className="bg-brand-primary text-dark-1 font-bold py-2 px-4 rounded-lg hover:bg-opacity-90 transition-all">
                        Add
                    </button>
                </form>
            </div>
        </Card>
      </div>
    </div>
  );
};

export default AdminDashboard;