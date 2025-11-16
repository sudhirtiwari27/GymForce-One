import {
    User, Gym, Member, Employee, MembershipPlan, Visitor, AttendanceLog, HealthRecord,
    WorkoutLog, PaymentTransaction, FinancialTransaction, MessageLog, DietPlan, DietLog,
    SteamBathLog
} from './types';

// This file contains empty arrays for mock data.
// The application now fetches all data directly from Supabase.
// This file is kept for potential future testing scenarios but is not used in the main application flow.

export const MOCK_USERS: User[] = [];
export const MOCK_EMPLOYEES: Employee[] = [];
export const MOCK_GYMS: Gym[] = [];
export const MOCK_MEMBERS: Member[] = [];
export const MOCK_PLANS: MembershipPlan[] = [];
export const MOCK_VISITORS: Visitor[] = [];
export const MOCK_ATTENDANCE: AttendanceLog[] = [];
export const MOCK_HEALTH_RECORDS: HealthRecord[] = [];
export const MOCK_WORKOUT_LOGS: WorkoutLog[] = [];
export const MOCK_PAYMENTS: PaymentTransaction[] = [];
export const MOCK_FINANCIAL_TRANSACTIONS: FinancialTransaction[] = [];
export const MOCK_MESSAGE_LOGS: MessageLog[] = [];
export const MOCK_DIET_PLANS: DietPlan[] = [];
export const MOCK_DIET_LOGS: DietLog[] = [];
export const MOCK_STEAM_LOGS: SteamBathLog[] = [];
