import React, { useState, useCallback, useMemo, useEffect } from 'react';
import {
    Member, MembershipPlan, PlanType, Role, Visitor, AttendanceLog, HealthRecord, WorkoutLog, PaymentTransaction,
    Employee, FinancialTransaction, PromotionSettings, UserType, LoginStatus, AppSettings, Currency, Gym, MessageLog, User, DietPlan, DietLog, SteamBathLog, DeletableDataKey, EmploymentStatus, IncomeCategory, ExpenseCategory, Meal, PaymentFrequency, ConversionStatus, PaymentMethod, PaymentService
} from './types';
import Layout from './components/ui/Layout';
import AdminDashboard from './components/dashboards/AdminDashboard';
import AppAdminDashboard from './components/dashboards/AppAdminDashboard';
import EmployeeDashboard from './components/dashboards/EmployeeDashboard';
import MemberDashboard from './components/dashboards/MemberDashboard';
import MemberList from './components/members/MemberList';
import MembershipPlanList from './components/members/MembershipPlanList';
import EmployeeList from './components/employees/EmployeeList';
import AttendanceList from './components/attendance/AttendanceList';
import FinancialReports from './components/financial/FinancialReports';
import VisitorList from './components/visitors/VisitorList';
import PromotionsPage from './components/promotions/PromotionsPage';
import PaymentsPage from './components/payments/PaymentsPage';
import GenericPage from './components/ui/GenericPage';
import MessagesPage from './components/messages/MessagesPage';
import HealthTrackingPage from './components/health/HealthTrackingPage';
import WorkoutProgressPage from './components/health/WorkoutProgressPage';
import { ICONS, NAVIGATION_LINKS } from './constants';
import UserManagementPage from './components/usermanagement/UserManagementPage';
import NutritionPage from './components/nutrition/NutritionPage';
import SteamBathPage from './components/services/SteamBathPage';
import DataTemplatesPage from './components/datamanagement/DataTemplatesPage';
import Toast from './components/ui/Toast';

// --- MOCK DATA (formerly from seed.ts) ---
const GYM_1_ID = 'gym_1_downtown';
const GYM_2_ID = 'gym_2_suburbs';

const SEED_GYMS: Gym[] = [
    {
        id: GYM_1_ID,
        name: 'GymForce Downtown',
        creationDate: '2023-01-15',
        adminName: 'Bob Admin',
        adminMobile: '+919876543210',
        adminEmail: 'bob.admin@gymforce.com',
        theme: 'Synthwave',
        timezone: 'America/New_York',
    },
    {
        id: GYM_2_ID,
        name: 'GymForce Suburbs',
        creationDate: '2023-03-20',
        adminName: 'Carol Admin',
        adminMobile: '+919876543211',
        adminEmail: 'carol.admin@gymforce.com',
        theme: 'Forest',
        timezone: 'Asia/Kolkata',
    },
];

const SEED_USERS: User[] = [
    // --- App Admins ---
    { id: 'user_appadmin_default_sudhir', role: Role.AppAdmin, loginid: 'sudhirtiwari', password: 'GymAdmin@12345', accountStatus: LoginStatus.Active, createdAt: '2023-01-01T00:00:00Z', lastUpdatedAt: '2023-01-01T00:00:00Z' },
    { id: 'user_appadmin_2', role: Role.AppAdmin, loginid: 'alicesuper', password: 'Password123', accountStatus: LoginStatus.Active, createdAt: '2023-01-01T00:00:00Z', lastUpdatedAt: '2023-01-01T00:00:00Z' },

    // --- Gym Admins ---
    { id: 'user_admin_1', gymId: GYM_1_ID, role: Role.Admin, loginid: 'bobadmin', password: 'Password123', accountStatus: LoginStatus.Active, createdAt: '2023-01-15T00:00:00Z', lastUpdatedAt: '2023-01-15T00:00:00Z' },
    { id: 'user_admin_2', gymId: GYM_2_ID, role: Role.Admin, loginid: 'caroladmin', password: 'Password123', accountStatus: LoginStatus.Active, createdAt: '2023-03-20T00:00:00Z', lastUpdatedAt: '2023-03-20T00:00:00Z' },
    
    // --- Employees (Trainers/Staff) ---
    { id: 'user_emp_1', gymId: GYM_1_ID, role: Role.Employee, loginid: 'davidtrainer', password: 'Password123', accountStatus: LoginStatus.Active, createdAt: '2023-02-01T00:00:00Z', lastUpdatedAt: '2023-02-01T00:00:00Z' },
    { id: 'user_emp_2', gymId: GYM_1_ID, role: Role.Employee, loginid: 'evastaff', password: 'Password123', accountStatus: LoginStatus.Active, createdAt: '2023-02-10T00:00:00Z', lastUpdatedAt: '2023-02-10T00:00:00Z' },
    { id: 'user_emp_3', gymId: GYM_2_ID, role: Role.Employee, loginid: 'franktrainer', password: 'Password123', accountStatus: LoginStatus.Active, createdAt: '2023-04-01T00:00:00Z', lastUpdatedAt: '2023-04-01T00:00:00Z' },

    // --- Members ---
    { id: 'user_member_1', gymId: GYM_1_ID, role: Role.Member, loginid: 'gracefit', password: 'Password123', accountStatus: LoginStatus.Active, createdAt: '2023-05-10T00:00:00Z', lastUpdatedAt: '2023-05-10T00:00:00Z' },
    { id: 'user_member_2', gymId: GYM_1_ID, role: Role.Member, loginid: 'henrystrong', password: 'Password123', accountStatus: LoginStatus.Active, createdAt: '2023-06-15T00:00:00Z', lastUpdatedAt: '2023-06-15T00:00:00Z' },
    { id: 'user_member_3', gymId: GYM_1_ID, role: Role.Member, loginid: 'inactiveivy', password: 'Password123', accountStatus: LoginStatus.Inactive, createdAt: '2023-07-01T00:00:00Z', lastUpdatedAt: '2023-07-01T00:00:00Z' },
    { id: 'user_member_4', gymId: GYM_2_ID, role: Role.Member, loginid: 'jackmuscle', password: 'Password123', accountStatus: LoginStatus.Active, createdAt: '2023-08-20T00:00:00Z', lastUpdatedAt: '2023-08-20T00:00:00Z' },
    { id: 'user_member_5', gymId: GYM_2_ID, role: Role.Member, loginid: 'karencardio', password: 'Password123', accountStatus: LoginStatus.Active, createdAt: '2023-09-05T00:00:00Z', lastUpdatedAt: '2023-09-05T00:00:00Z' },
];

const SEED_EMPLOYEES: Employee[] = [
    { id: 'e_appadmin_default_sudhir', userId: 'user_appadmin_default_sudhir', name: 'Sudhir Tiwari', gender: 'Male', mobile: '+919971791369', employmentStatus: EmploymentStatus.Active, joiningDate: '2023-01-01', email: 'sudhirtiwari27@gmail.com', remarks: 'Default Application Administrator', shiftTimings: 'Any' },
    { id: 'emp_appadmin_2', userId: 'user_appadmin_2', name: 'Alice Superadmin', gender: 'Female', mobile: '+919999999999', employmentStatus: EmploymentStatus.Active, joiningDate: '2023-01-01', email: 'alice.super@gymforce.com', shiftTimings: 'Any' },
    { id: 'emp_admin_1', userId: 'user_admin_1', gymId: GYM_1_ID, name: 'Bob Admin', gender: 'Male', mobile: '+919876543210', employmentStatus: EmploymentStatus.Active, joiningDate: '2023-01-15', email: 'bob.admin@gymforce.com', shiftTimings: 'Full Day' },
    { id: 'emp_admin_2', userId: 'user_admin_2', gymId: GYM_2_ID, name: 'Carol Admin', gender: 'Female', mobile: '+919876543211', employmentStatus: EmploymentStatus.Active, joiningDate: '2023-03-20', email: 'carol.admin@gymforce.com', shiftTimings: 'Full Day' },
    { id: 'emp_1', userId: 'user_emp_1', gymId: GYM_1_ID, name: 'David Trainer', gender: 'Male', mobile: '+919876543212', employmentStatus: EmploymentStatus.Active, joiningDate: '2023-02-01', email: 'david.trainer@gymforce.com', shiftTimings: 'Morning (6am-2pm)', availableLeaves: 10 },
    { id: 'emp_2', userId: 'user_emp_2', gymId: GYM_1_ID, name: 'Eva Staff', gender: 'Female', mobile: '+919876543213', employmentStatus: EmploymentStatus.Active, joiningDate: '2023-02-10', email: 'eva.staff@gymforce.com', shiftTimings: 'Evening (2pm-10pm)', availableLeaves: 12 },
    { id: 'emp_3', userId: 'user_emp_3', gymId: GYM_2_ID, name: 'Frank Trainer', gender: 'Male', mobile: '+919876543214', employmentStatus: EmploymentStatus.Active, joiningDate: '2023-04-01', email: 'frank.trainer@gymforce.com', shiftTimings: 'Morning (7am-3pm)', availableLeaves: 8, idCardCode: 'EMP-FT-001' },
];

const SEED_PLANS: MembershipPlan[] = [
    { id: 'plan_1_1', gymId: GYM_1_ID, name: 'Gold Monthly', details: 'Access to all equipment.', amount: 2500, planType: PlanType.Membership, frequency: PaymentFrequency.Monthly, memberCount: 0 },
    { id: 'plan_1_2', gymId: GYM_1_ID, name: 'Platinum Annual (PT Included)', details: 'Full access + 24 PT sessions.', amount: 25000, planType: PlanType.Membership, frequency: PaymentFrequency.Annually, includesPt: true, memberCount: 0 },
    { id: 'plan_1_3', gymId: GYM_1_ID, name: 'PT Package (12 Sessions)', details: '12 personal training sessions.', amount: 8000, planType: PlanType.PersonalTraining, sessions: 12, frequency: PaymentFrequency.Custom, customMonths: 2, memberCount: 0 },
    { id: 'plan_2_1', gymId: GYM_2_ID, name: 'Basic Monthly', details: 'Standard gym access.', amount: 1800, planType: PlanType.Membership, frequency: PaymentFrequency.Monthly, memberCount: 0 },
    { id: 'plan_2_2', gymId: GYM_2_ID, name: 'Pro Quarterly', details: 'Full access + steam room.', amount: 5000, planType: PlanType.Membership, frequency: PaymentFrequency.Quarterly, memberCount: 0 },
    { id: 'plan_2_3', gymId: GYM_2_ID, name: 'Beginner PT (8 Sessions)', details: '8 introductory personal training sessions.', amount: 5500, planType: PlanType.PersonalTraining, sessions: 8, frequency: PaymentFrequency.Monthly, memberCount: 0 },
];

const SEED_MEMBERS: Member[] = [
    { id: 'mem_1', userId: 'user_member_1', gymId: GYM_1_ID, name: 'Grace Fitness', gender: 'Female', age: 28, mobile: '+919123456780', membershipPlan: 'Platinum Annual (PT Included)', ptPlan: null, memberStatus: 'Active', joiningDate: '2023-05-10', lastMembershipPaymentDate: '2023-05-10', lastPtPaymentDate: null, trainerName: 'David Trainer', idCardCode: 'MEM-GF-001', dob: '1996-08-15' },
    { id: 'mem_2', userId: 'user_member_2', gymId: GYM_1_ID, name: 'Henry Strong', gender: 'Male', age: 35, mobile: '+919123456781', membershipPlan: 'Gold Monthly', ptPlan: 'PT Package (12 Sessions)', memberStatus: 'Active', joiningDate: '2023-06-15', lastMembershipPaymentDate: '2024-06-15', lastPtPaymentDate: '2024-06-15', trainerName: 'David Trainer', fingerprintTemplateId: 'FPID-HS-002' },
    { id: 'mem_3', userId: 'user_member_3', gymId: GYM_1_ID, name: 'Inactive Ivy', gender: 'Female', age: 22, mobile: '+919123456782', membershipPlan: 'Gold Monthly', ptPlan: null, memberStatus: 'Inactive', joiningDate: '2023-07-01', lastMembershipPaymentDate: '2023-12-01', lastPtPaymentDate: null },
    { id: 'mem_4', userId: 'user_member_4', gymId: GYM_2_ID, name: 'Jack Muscle', gender: 'Male', age: 45, mobile: '+919123456783', membershipPlan: 'Pro Quarterly', ptPlan: 'Beginner PT (8 Sessions)', memberStatus: 'Active', joiningDate: '2023-08-20', lastMembershipPaymentDate: '2024-05-20', lastPtPaymentDate: '2024-05-20', trainerName: 'Frank Trainer' },
    { id: 'mem_5', userId: 'user_member_5', gymId: GYM_2_ID, name: 'Karen Cardio', gender: 'Female', age: 31, mobile: '+919123456784', membershipPlan: 'Basic Monthly', ptPlan: null, memberStatus: 'Active', joiningDate: '2023-09-05', lastMembershipPaymentDate: '2024-06-05', lastPtPaymentDate: null, dob: '1993-04-25', anniversaryDate: '2020-11-10' },
];

const SEED_VISITORS: Visitor[] = [
    { id: 'vis_1', gymId: GYM_1_ID, name: 'Leo Lead', gender: 'Male', age: 29, mobile: '+918888888801', visitDate: '2024-07-10', conversionStatus: ConversionStatus.Pending, remarks: 'Interested in annual plan.' },
    { id: 'vis_2', gymId: GYM_2_ID, name: 'Mia Prospect', gender: 'Female', age: 24, mobile: '+918888888802', visitDate: '2024-06-25', conversionStatus: ConversionStatus.Converted, conversionDate: '2024-07-01' },
];

const SEED_ATTENDANCE: AttendanceLog[] = [
    { id: 'att_1', gymId: GYM_1_ID, userId: 'user_member_1', name: 'Grace Fitness', userType: 'Member', date: '2024-07-18', status: 'Present', checkInTime: '07:05 AM' },
    { id: 'att_2', gymId: GYM_1_ID, userId: 'user_member_1', name: 'Grace Fitness', userType: 'Member', date: '2024-07-19', status: 'Present', checkInTime: '07:10 AM' },
    { id: 'att_3', gymId: GYM_1_ID, userId: 'user_emp_1', name: 'David Trainer', userType: 'Employee', date: '2024-07-19', status: 'Present', checkInTime: '06:00 AM' },
    { id: 'att_4', gymId: GYM_2_ID, userId: 'user_member_4', name: 'Jack Muscle', userType: 'Member', date: '2024-07-19', status: 'Present', checkInTime: '06:30 PM' },
];

const SEED_PAYMENTS: PaymentTransaction[] = [
    { id: 'pay_1', gymId: GYM_1_ID, memberId: 'mem_2', memberName: 'Henry Strong', amount: 2500, service: PaymentService.Membership, paymentDate: '2024-06-15', paymentMethod: PaymentMethod.UPI },
    { id: 'pay_2', gymId: GYM_2_ID, memberId: 'mem_4', memberName: 'Jack Muscle', amount: 5000, service: PaymentService.Membership, paymentDate: '2024-05-20', paymentMethod: PaymentMethod.CreditCard },
];
// --- End of Mock Data ---


const App: React.FC = () => {
    // --- UI/Navigation State ---
    const [isLoading, setIsLoading] = useState(true);
    const [loadingMessage, setLoadingMessage] = useState('Loading GymForce One...');
    const [activeRole, setActiveRole] = useState<Role>(Role.AppAdmin);
    const [currentPage, setCurrentPage] = useState('Home');
    const [userManagementFilter, setUserManagementFilter] = useState<{ gymId: string; role: 'Member' | 'Employee' } | null>(null);
    const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

    // --- Core Data Models (Now from mock data) ---
    const [users, setUsers] = useState<User[]>(SEED_USERS);
    const [gyms, setGyms] = useState<Gym[]>(SEED_GYMS);
    const [members, setMembers] = useState<Member[]>(SEED_MEMBERS);
    const [visitors, setVisitors] = useState<Visitor[]>(SEED_VISITORS);
    const [plans, setPlans] = useState<MembershipPlan[]>(SEED_PLANS);
    const [attendance, setAttendance] = useState<AttendanceLog[]>(SEED_ATTENDANCE);
    const [healthRecords, setHealthRecords] = useState<HealthRecord[]>([]);
    const [workoutLogs, setWorkoutLogs] = useState<WorkoutLog[]>([]);
    const [payments, setPayments] = useState<PaymentTransaction[]>(SEED_PAYMENTS);
    const [employees, setEmployees] = useState<Employee[]>(SEED_EMPLOYEES);
    const [transactions, setTransactions] = useState<FinancialTransaction[]>([]);
    const [messageLogs, setMessageLogs] = useState<MessageLog[]>([]);
    const [dietPlans, setDietPlans] = useState<DietPlan[]>([]);
    const [dietLogs, setDietLogs] = useState<DietLog[]>([]);
    const [steamBathLogs, setSteamBathLogs] = useState<SteamBathLog[]>([]);
    
    // --- Role Switching State ---
    const [defaultUsers, setDefaultUsers] = useState<{ [key in Role]?: User }>({});
    const loggedInUser = useMemo(() => defaultUsers[activeRole], [defaultUsers, activeRole]);

    // --- Global Application Settings ---
    const [promotionSettings, setPromotionSettings] = useState<PromotionSettings>({ whatsappNumber: '', emailAddress: '' });
    const [appSettings, setAppSettings] = useState<AppSettings>({ currency: Currency.INR, countryCode: '+91' });

    // --- Multi-Gym State Management ---
    const [activeGymId, setActiveGymId] = useState<string | null>(null);

     // --- Bootstrap effect to load mock data ---
    useEffect(() => {
        setLoadingMessage('Loading user profiles...');

        const defaults: { [key in Role]?: User } = {};
        defaults[Role.AppAdmin] = users.find(u => u.role === Role.AppAdmin);
        defaults[Role.Admin] = users.find(u => u.role === Role.Admin);
        defaults[Role.Employee] = users.find(u => u.role === Role.Employee);
        defaults[Role.Member] = users.find(u => u.role === Role.Member);
        
        setDefaultUsers(defaults);
        setActiveRole(Role.AppAdmin); // Start as App Admin
        
        setIsLoading(false);
    }, [users]); // Only re-run if the base users array changes, which it won't.

    // Effect to set a default active gym when switching to a role that needs it
    useEffect(() => {
        if (!loggedInUser) return;

        const isAdminOrEmployee = loggedInUser.role === Role.Admin || loggedInUser.role === Role.Employee;
        const isMember = loggedInUser.role === Role.Member;

        if (isAdminOrEmployee && (!activeGymId || !gyms.some(g => g.id === activeGymId))) {
            const userProfile = employees.find(e => e.userId === loggedInUser.id);
            const firstGym = gyms.length > 0 ? gyms[0].id : null;
            setActiveGymId(userProfile?.gymId || firstGym);
        } else if (isMember) {
            const memberProfile = members.find(m => m.userId === loggedInUser.id);
            if (memberProfile?.gymId) {
                setActiveGymId(memberProfile.gymId);
            }
        } else if (loggedInUser.role === Role.AppAdmin) {
            setActiveGymId(null);
        }

    }, [loggedInUser, gyms, employees, members, activeGymId]);

    const activeGym = useMemo(() => gyms.find(g => g.id === activeGymId), [gyms, activeGymId]);
    const activeGymName = activeGym?.name || 'GymForce One';

    useEffect(() => {
        document.body.className = '';
        const themeName = activeGym?.theme || 'Dark';
        const themeClassName = `theme-${themeName.toLowerCase().replace(/\s+/g, '-')}`;
        document.body.classList.add(themeClassName);
    }, [activeGym]);
    
    const loggedInProfile = useMemo(() => {
        if (!loggedInUser) return null;
        if (loggedInUser.role === Role.Member) return members.find(m => m.userId === loggedInUser.id);
        return employees.find(e => e.userId === loggedInUser.id);
    }, [loggedInUser, members, employees]);

    // --- Filtered Data for Views ---
    const [membersForView, employeesForView, plansForView, visitorsForView, transactionsForView, messageLogsForView, attendanceForView, healthRecordsForView, workoutLogsForView, paymentsForView, dietPlansForView, dietLogsForView, steamBathLogsForView] = useMemo(() => {
        if (!loggedInUser) return [[], [], [], [], [], [], [], [], [], [], [], [], []];
        
        switch (activeRole) {
            case Role.AppAdmin:
                return [members, employees, plans, visitors, transactions, messageLogs, attendance, healthRecords, workoutLogs, payments, dietPlans, dietLogs, steamBathLogs];
            case Role.Admin:
            case Role.Employee:
                if (!activeGymId) return [[], [], [], [], [], [], [], [], [], [], [], [], []];
                return [
                    members.filter(m => m.gymId === activeGymId),
                    employees.filter(e => e.gymId === activeGymId),
                    plans.filter(p => p.gymId === activeGymId),
                    visitors.filter(v => v.gymId === activeGymId),
                    transactions.filter(t => t.gymId === activeGymId),
                    messageLogs.filter(ml => ml.gymId === activeGymId),
                    attendance.filter(a => a.gymId === activeGymId),
                    healthRecords.filter(hr => hr.gymId === activeGymId),
                    workoutLogs.filter(wl => wl.gymId === activeGymId),
                    payments.filter(p => p.gymId === activeGymId),
                    dietPlans.filter(dp => dp.gymId === activeGymId),
                    dietLogs.filter(dl => dl.gymId === activeGymId),
                    steamBathLogs.filter(sl => sl.gymId === activeGymId),
                ];
            case Role.Member:
                 if (!loggedInProfile || !activeGymId) return [[], [], [], [], [], [], [], [], [], [], [], [], []];
                 return [
                    members.filter(m => m.id === loggedInProfile.id),
                    employees.filter(e => e.gymId === activeGymId), // For trainer names
                    plans.filter(p => p.gymId === activeGymId),
                    [], // Members don't see visitors
                    [], // Members don't see financial transactions
                    [], // Members don't see message logs
                    attendance.filter(a => a.userId === loggedInUser.id),
                    healthRecords.filter(hr => hr.memberId === loggedInProfile.id),
                    workoutLogs.filter(wl => wl.memberId === loggedInProfile.id),
                    payments.filter(p => p.memberId === loggedInProfile.id),
                    dietPlans.filter(dp => dp.memberId === loggedInProfile.id),
                    dietLogs.filter(dl => dl.memberId === loggedInProfile.id),
                    steamBathLogs.filter(sl => sl.memberId === loggedInProfile.id),
                 ];
            default:
                return [[], [], [], [], [], [], [], [], [], [], [], [], []];
        }

    }, [activeRole, loggedInUser, loggedInProfile, activeGymId, members, employees, plans, visitors, transactions, messageLogs, attendance, healthRecords, workoutLogs, payments, dietPlans, dietLogs, steamBathLogs]);


    // --- Data Modification Handlers (Local State) ---
    const handleSaveSimple = async <T extends { id: string }>(tableName: string, data: Omit<T, 'id'> | T, stateSetter: React.Dispatch<React.SetStateAction<T[]>>, entityName: string): Promise<T | null> => {
        const isEditing = 'id' in data && data.id;
        if (isEditing) {
            const savedData = data as T;
            stateSetter(prev => prev.map(item => item.id === savedData.id ? savedData : item));
            setToast({ type: 'success', message: `${entityName} updated successfully.` });
            return savedData;
        } else {
            const newId = `${entityName.slice(0, 4)}-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
            const savedData = { ...data, id: newId } as T;
            stateSetter(prev => [savedData, ...prev]);
            setToast({ type: 'success', message: `${entityName} saved successfully.` });
            return savedData;
        }
    };

    const handleDeleteSimple = async <T extends { id: string }>(tableName: string, id: string, stateSetter: React.Dispatch<React.SetStateAction<T[]>>, entityName: string) => {
        if (window.confirm(`Are you sure you want to delete this ${entityName}? This action is irreversible.`)) {
            stateSetter(prev => prev.filter(item => item.id !== id));
            setToast({ type: 'success', message: `${entityName} deleted successfully.` });
        }
    };

    const handleSaveMember = async (memberData: Omit<Member, 'id'> | Member) => {
        if ('id' in memberData && memberData.id) {
            return handleSaveSimple('members', memberData, setMembers, 'member');
        } else {
            const now = new Date().toISOString();
            const userId = `user_m_${Date.now()}`;
            const newUserPayload: User = {
                id: userId, gymId: activeGymId, role: Role.Member, loginid: `${memberData.name.replace(/\s/g, '').toLowerCase()}${Math.floor(Math.random() * 10000)}`,
                password: 'Member@12345', accountStatus: LoginStatus.Active, createdAt: now, lastUpdatedAt: now,
            };
            setUsers(prev => [newUserPayload, ...prev]);
            const newMemberPayload: Omit<Member, 'id'> = { ...(memberData as Omit<Member, 'id'>), userId: newUserPayload.id, gymId: activeGymId };
            return handleSaveSimple('members', newMemberPayload, setMembers, 'member');
        }
    };

    const handleSaveEmployee = async (employeeData: Employee, role: Role) => {
        if ('id' in employeeData && employeeData.id) {
            setEmployees(prev => prev.map(e => e.id === employeeData.id ? employeeData : e));
            const user = users.find(u => u.id === employeeData.userId);
            if (user && user.role !== role) {
                setUsers(prev => prev.map(u => u.id === employeeData.userId ? { ...u, role } : u));
            }
            setToast({type:'success', message:'Employee updated.'});
        } else {
            const now = new Date().toISOString();
            const userId = `user_e_${Date.now()}`;
            const newUserPayload: User = {
                id: userId, gymId: activeGymId, role, loginid: `${employeeData.name.replace(/\s/g, '').toLowerCase()}${Math.floor(Math.random() * 10000)}`,
                password: 'Employee@12345', accountStatus: LoginStatus.Active, createdAt: now, lastUpdatedAt: now,
            };
            setUsers(prev => [newUserPayload, ...prev]);
            const newEmployeePayload: Omit<Employee, 'id'> = { ...employeeData, userId: newUserPayload.id, gymId: activeGymId };
            await handleSaveSimple('employees', newEmployeePayload, setEmployees, 'employee');
        }
    };

    const handleSaveGym = async (gymData: Omit<Gym, 'id'> | Gym) => {
        if ('id' in gymData && gymData.id) {
            setGyms(prev => prev.map(g => g.id === gymData.id ? (gymData as Gym) : g));
            setToast({ type: 'success', message: 'Gym updated successfully.' });
        } else {
            const creationDate = new Date().toISOString().split('T')[0];
            const { name, adminName, adminMobile, adminEmail } = gymData as Omit<Gym, 'id'>;

            const newGymId = `gym_${Date.now()}`;
            const newGymPayload: Gym = {
                id: newGymId, name, creationDate, adminName, adminMobile, adminEmail, theme: 'Dark', timezone: 'Asia/Kolkata',
            };
            
            const now = new Date().toISOString();
            const newUserId = `user_admin_${Date.now()}`;
            const newUserPayload: User = {
                id: newUserId, gymId: newGymId, role: Role.Admin,
                loginid: `${adminName.replace(/\s+/g, '').toLowerCase()}${Math.floor(Math.random() * 10000)}`,
                password: 'GymAdmin@12345', accountStatus: LoginStatus.Active, createdAt: now, lastUpdatedAt: now,
            };
            
            const newEmployeeId = `emp_admin_${Date.now()}`;
            const newAdminPayload: Employee = {
                id: newEmployeeId, userId: newUserId, name: adminName, gender: 'Other', mobile: adminMobile,
                shiftTimings: 'N/A', employmentStatus: EmploymentStatus.Active, joiningDate: creationDate,
                email: adminEmail, gymId: newGymId,
            };
    
            setGyms(prev => [newGymPayload, ...prev]);
            setUsers(prev => [newUserPayload, ...prev]);
            setEmployees(prev => [newAdminPayload, ...prev]);
            setToast({ type: 'success', message: 'Gym and administrator created successfully.' });
        }
    };
    
    const handleDeletePlanAndMigrateMembers = async (planIdToDelete: string, newPlanName?: string) => {
        const planBeingDeleted = plans.find(p => p.id === planIdToDelete);
        if (!planBeingDeleted) return;

        if (newPlanName) {
            const updatedFieldKey = planBeingDeleted.planType === PlanType.Membership ? 'membershipPlan' : 'ptPlan';
            setMembers(prev => prev.map(member => {
                if ((planBeingDeleted.planType === PlanType.Membership && member.membershipPlan === planBeingDeleted.name) ||
                    (planBeingDeleted.planType === PlanType.PersonalTraining && member.ptPlan === planBeingDeleted.name)) {
                    return { ...member, [updatedFieldKey]: newPlanName };
                }
                return member;
            }));
        }
        
        setPlans(prev => prev.filter(p => p.id !== planIdToDelete));
        setToast({ type: 'success', message: 'Plan deleted and members migrated successfully.' });
    };

    const handleDeleteGym = async (gymIdToDelete: string) => {
        if (window.confirm('Are you sure you want to delete this gym? This will also delete ALL associated members, employees, and data. This cannot be undone.')) {
            setGyms(prev => prev.filter(g => g.id !== gymIdToDelete));
            setUsers(prev => prev.filter(u => u.gymId !== gymIdToDelete));
            setMembers(prev => prev.filter(m => m.gymId !== gymIdToDelete));
            setEmployees(prev => prev.filter(e => e.gymId !== gymIdToDelete));
            setPlans(prev => prev.filter(p => p.gymId !== gymIdToDelete));
            setVisitors(prev => prev.filter(v => v.gymId !== gymIdToDelete));
            setAttendance(prev => prev.filter(a => a.gymId !== gymIdToDelete));
            setHealthRecords(prev => prev.filter(h => h.gymId !== gymIdToDelete));
            setWorkoutLogs(prev => prev.filter(w => w.gymId !== gymIdToDelete));
            setPayments(prev => prev.filter(p => p.gymId !== gymIdToDelete));
            setTransactions(prev => prev.filter(t => t.gymId !== gymIdToDelete));
            setMessageLogs(prev => prev.filter(m => m.gymId !== gymIdToDelete));
            setDietPlans(prev => prev.filter(dp => dp.gymId !== gymIdToDelete));
            setDietLogs(prev => prev.filter(dl => dl.gymId !== gymIdToDelete));
            setSteamBathLogs(prev => prev.filter(s => s.gymId !== gymIdToDelete));
            setToast({ type: 'success', message: 'Gym and all associated data deleted.' });
            if (activeGymId === gymIdToDelete) setActiveGymId(null);
        }
    };

    const deleteUserAndProfile = async (userId: string, entityName: 'member' | 'employee') => {
        if (window.confirm(`Are you sure you want to delete this ${entityName}? This will delete their user account and all associated data.`)) {
            const user = users.find(u => u.id === userId);
            if (!user) return;
            
            setUsers(prev => prev.filter(u => u.id !== userId));

            if (user.role === Role.Member) {
                const memberProfile = members.find(m => m.userId === userId);
                if (memberProfile) {
                    setMembers(prev => prev.filter(m => m.userId !== userId));
                    setHealthRecords(prev => prev.filter(h => h.memberId !== memberProfile.id));
                    setWorkoutLogs(prev => prev.filter(w => w.memberId !== memberProfile.id));
                    setPayments(prev => prev.filter(p => p.memberId !== memberProfile.id));
                    setDietPlans(prev => prev.filter(dp => dp.memberId !== memberProfile.id));
                    setDietLogs(prev => prev.filter(dl => dl.memberId !== memberProfile.id));
                    setSteamBathLogs(prev => prev.filter(s => s.memberId !== memberProfile.id));
                }
            } else {
                setEmployees(prev => prev.filter(e => e.userId !== userId));
            }
            
            setAttendance(prev => prev.filter(a => a.userId !== userId));
            setToast({ type: 'success', message: `${entityName} and all associated data deleted.` });
        }
    };

     const handleDeleteData = async (keys: DeletableDataKey[]) => {
        if (!activeGymId) return;
        if (window.confirm(`Are you sure you want to delete all data from ${keys.length} selected categories for this gym? THIS IS PERMANENT.`)) {
            setIsLoading(true);
            const setterMap: { [key in DeletableDataKey]: React.Dispatch<React.SetStateAction<any[]>> } = {
                members: setMembers, employees: setEmployees, plans: setPlans,
                attendance: setAttendance, payments: setPayments, visitors: setVisitors,
                healthRecords: setHealthRecords, workoutLogs: setWorkoutLogs, transactions: setTransactions,
                messageLogs: setMessageLogs, dietPlans: setDietPlans, dietLogs: setDietLogs, steamBathLogs: setSteamBathLogs,
            };
            keys.forEach(key => {
                setterMap[key](prev => prev.filter(item => item.gymId !== activeGymId));
            });
            setToast({ type: 'success', message: 'Selected data has been deleted.' });
            setIsLoading(false);
        }
    };

    const handleNavigate = useCallback((page: string) => {
        if (page !== 'User Management') setUserManagementFilter(null);
        setCurrentPage(page);
    }, []);
  
    const handleRoleChange = useCallback((role: Role) => {
        if (!defaultUsers[role]) {
            setToast({ type: 'error', message: `No user profile available for the '${role}' role to switch to.` });
            return;
        }
        setActiveRole(role);
        setCurrentPage('Home');
    }, [defaultUsers]);
  
    const handleViewUsers = (gymId: string, role: 'Member' | 'Employee') => {
        setUserManagementFilter({ gymId, role });
        setCurrentPage('User Management');
    };

    const currentUser = useMemo(() => {
        if (!loggedInUser || !loggedInProfile) return null;
        return { id: loggedInUser.id, name: loggedInProfile.name };
    }, [loggedInUser, loggedInProfile]);

    const renderPage = () => {
        switch (currentPage) {
            case 'Home':
                if (activeRole === Role.AppAdmin) return <AppAdminDashboard gyms={gyms} setGyms={setGyms} employees={employees} setEmployees={setEmployees} members={members} onViewUsers={handleViewUsers} appSettings={appSettings} users={users} setUsers={setUsers} onDeleteGym={handleDeleteGym} onSaveGym={handleSaveGym} />;
                if (activeRole === Role.Admin) return <AdminDashboard members={membersForView} plans={plansForView} promotionSettings={promotionSettings} attendance={attendanceForView} employees={employeesForView} activeGym={activeGym} />;
                if (activeRole === Role.Employee) return <EmployeeDashboard onNavigate={handleNavigate} members={membersForView} loggedInEmployee={loggedInProfile as Employee} attendance={attendanceForView} plans={plansForView} />;
                if (activeRole === Role.Member) return <MemberDashboard member={loggedInProfile as Member} attendance={attendanceForView} workouts={workoutLogsForView} onSaveLog={(log) => handleSaveSimple('workout_logs', log, setWorkoutLogs, 'workout log')} activeRole={activeRole} loggedInMemberId={loggedInProfile?.id || ''} activeGymId={activeGymId} dietPlans={dietPlansForView} dietLogs={dietLogsForView} setDietLogs={setDietLogs} plans={plans} />;
                return null;
            case 'Member list':
                return <MemberList members={membersForView} setMembers={setMembers} users={users} setUsers={setUsers} plans={plansForView} activeGymId={activeGymId} appSettings={appSettings} allMembers={members} allEmployees={employees} onDeleteMember={(member) => deleteUserAndProfile(member.userId, 'member')} />;
            case 'Membership Plan Type':
                return <MembershipPlanList plans={plansForView} setPlans={setPlans} members={members} setMembers={setMembers} appSettings={appSettings} activeGymId={activeGymId} onConfirmDelete={handleDeletePlanAndMigrateMembers} />;
            case 'Employees':
                return <EmployeeList employees={employeesForView} setEmployees={setEmployees} users={users} setUsers={setUsers} activeGymId={activeGymId} appSettings={appSettings} allEmployees={employees} allMembers={members} onDeleteEmployee={(employee) => deleteUserAndProfile(employee.userId, 'employee')} />;
            case 'Attendance':
                return <AttendanceList activeRole={activeRole} allLogs={attendanceForView} setAllLogs={setAttendance} members={members} employees={employees} loggedInMemberId={loggedInProfile?.id} activeGymId={activeGymId} />;
            case 'Financial Reports':
                return <FinancialReports transactions={transactionsForView} setTransactions={setTransactions} appSettings={appSettings} activeGymId={activeGymId} onDeleteTransaction={(id) => handleDeleteSimple('financial_transactions', id, setTransactions, 'transaction')} />;
            case 'Visitors':
                return <VisitorList visitors={visitorsForView} setVisitors={setVisitors} appSettings={appSettings} activeGymId={activeGymId} allVisitors={visitors} />;
            case 'Promotions':
                return <PromotionsPage members={membersForView} visitors={visitorsForView} promotionSettings={promotionSettings} plans={plansForView} setMessageLogs={setMessageLogs} activeGymId={activeGymId} />;
            case 'Payments':
                return <PaymentsPage activeRole={activeRole} allPayments={paymentsForView} setAllPayments={setPayments} members={members} setMembers={setMembers} plans={plansForView} loggedInMemberId={loggedInProfile?.id} activeGymId={activeGymId} appSettings={appSettings} onDeletePayment={(id) => handleDeleteSimple('payment_transactions', id, setPayments, 'payment record')} />;
            case 'Health Tracking':
                return <HealthTrackingPage activeRole={activeRole} allRecords={healthRecordsForView} setAllRecords={setHealthRecords} members={members} loggedInMemberId={loggedInProfile?.id} activeGymId={activeGymId} />;
            case 'Workout Progress':
                return <WorkoutProgressPage activeRole={activeRole} allLogs={workoutLogsForView} setAllLogs={setWorkoutLogs} members={members} loggedInMemberId={loggedInProfile?.id} activeGymId={activeGymId} />;
            case 'Nutrition':
                return <NutritionPage activeRole={activeRole} dietPlans={dietPlansForView} setDietPlans={setDietPlans} dietLogs={dietLogsForView} setDietLogs={setDietLogs} members={members} currentUser={currentUser} activeGymId={activeGymId} loggedInMemberId={loggedInProfile?.id} onDeleteDietPlan={(id) => handleDeleteSimple('diet_plans', id, setDietPlans, 'diet plan')} />;
            case 'Steam Bath':
                return <SteamBathPage activeRole={activeRole} allLogs={steamBathLogsForView} setAllLogs={setSteamBathLogs} members={members} loggedInMemberId={loggedInProfile?.id} activeGymId={activeGymId} />;
            case 'User Management':
                return <UserManagementPage members={members} employees={employees} setEmployees={setEmployees} users={users} setUsers={setUsers} activeRole={activeRole} gyms={gyms} setGyms={setGyms} initialFilter={userManagementFilter} clearInitialFilter={() => setUserManagementFilter(null)} activeGymId={activeGymId} appSettings={appSettings} setToast={setToast} />;
            case 'Data Templates':
                return <DataTemplatesPage />;
            case 'Messages':
                return <MessagesPage logs={messageLogsForView} setLogs={setMessageLogs} promotionSettings={promotionSettings} appSettings={appSettings} activeGymId={activeGymId} />;
            default:
                const link = NAVIGATION_LINKS.flatMap(l => l.subItems ? l.subItems.map(s => ({name: s, icon: l.icon})) : [{name: l.name, icon: l.icon}]).find(l => l.name === currentPage);
                return <GenericPage pageTitle={currentPage} onNavigate={handleNavigate} icon={link?.icon} />;
        }
    };

    if (isLoading || !loggedInUser) {
        return (
            <div className="theme-dark flex h-screen w-screen items-center justify-center bg-dark-1 text-light-1">
                <div className="flex items-center gap-4">
                    <svg className="animate-spin h-8 w-8 text-brand-primary" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <span className="text-xl font-semibold">{loadingMessage}</span>
                </div>
            </div>
        );
    }
    
    return (
        <>
            {toast && <Toast type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
            <Layout
                activeRole={activeRole}
                setActiveRole={handleRoleChange}
                currentPage={currentPage}
                onNavigate={handleNavigate}
                promotionSettings={promotionSettings}
                setPromotionSettings={setPromotionSettings}
                appSettings={appSettings}
                setAppSettings={setAppSettings}
                onDeleteData={handleDeleteData}
                activeGymName={activeGymName}
                gyms={gyms}
                activeGymId={activeGymId}
                setActiveGymId={setActiveGymId}
                activeGym={activeGym}
                setGyms={setGyms}
                loggedInUser={loggedInUser}
                currentUserName={currentUser?.name}
            >
                {renderPage()}
            </Layout>
        </>
    );
};

export default App;