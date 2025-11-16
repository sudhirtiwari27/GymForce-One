import React from 'react';

/**
 * This file contains all of the core type definitions, interfaces, and enums
 * used throughout the GymForce One application. Centralizing these types
 * ensures consistency and leverages TypeScript's static analysis to prevent
 * bugs related to data shapes.
 */


/**
 * Defines the user roles within the application, determining access levels and permissions.
 * This is primarily for authorization and controlling what UI/features a user can see.
 */
export enum Role {
  AppAdmin = 'Application Administrator', // Super admin, manages gyms
  Admin = 'Gym Administrator',        // Manages a single gym
  Employee = 'Employee',                  // Staff member with limited access
  Member = 'Member',                      // A paying gym client
}

/**
 * Represents a user account for authentication and authorization.
 */
export interface User {
    id: string; // Unique user identifier
    gymId?: string; // The gym this user belongs to. Null for AppAdmin.
    role: Role; // The role assigned to the user
    loginid: string; // The username for logging in
    password?: string; // The user's password (should be hashed in a real app)
    accountStatus: LoginStatus; // Whether the account is active or inactive
    createdAt: string; // ISO String timestamp of account creation
    lastUpdatedAt: string; // ISO String timestamp of the last update
}

/**
 * Represents a single gym branch in the system.
 */
export interface Gym {
  id: string; // Unique gym identifier
  name: string; // Name of the gym
  creationDate: string; // Date the gym was registered (YYYY-MM-DD)
  adminName: string; // Name of the primary administrator for this gym
  adminMobile: string; // Mobile number of the admin
  adminEmail: string; // Email of the admin
  theme: string; // The color theme for this gym's interface (e.g., 'Dark', 'Synthwave')
  timezone: string; // IANA timezone string (e.g., 'Asia/Kolkata') for local time display
}

/**
 * A simplified record for displaying attendance status on the admin dashboard.
 */
export interface AttendanceRecord {
  name: string; // Name of the person
  status: 'Present' | 'Absent'; // Their attendance status
  checkInTime?: string; // Time of check-in if present
}

/**
 * Defines the direction for table sorting.
 */
export type SortDirection = 'ascending' | 'descending';

/**
 * Configuration for sorting a table column.
 */
export interface SortConfig {
    key: string | null; // The key of the object to sort by
    direction: SortDirection; // The direction of the sort
}

/**
 * Defines the structure for a table column in list views.
 */
export interface Column {
    key: keyof Member; // The property key in the Member object
    header: string; // The text to display in the table header
    defaultVisible: boolean; // Whether the column is visible by default
    render?: (member: Member) => React.ReactNode; // Optional custom renderer for the cell
}

/**
 * Defines the login status of a user account.
 */
export enum LoginStatus {
    Active = 'Active', // User can log in
    Inactive = 'Inactive', // User cannot log in
}

/**
 * Represents a gym member's profile.
 */
export interface Member {
  id: string; // Unique identifier for the member profile
  userId: string; // Foreign key linking to the `User` table
  name: string; // Full name
  email?: string; // Optional email address
  gender: 'Male' | 'Female' | 'Other';
  age: number;
  mobile: string; // Mobile number, including country code
  membershipPlan: string; // Name of the primary membership plan
  ptPlan: string | null; // Name of the personal training plan, if any
  memberStatus: 'Active' | 'Inactive' | 'Hold';
  joiningDate: string; // YYYY-MM-DD
  lastMembershipPaymentDate: string; // YYYY-MM-DD
  lastPtPaymentDate: string | null; // YYYY-MM-DD
  dob?: string; // Date of birth (YYYY-MM-DD)
  anniversaryDate?: string; // YYYY-MM-DD
  address?: string;
  emergencyContact?: string;
  emergencyContactName?: string;
  medicalCondition?: string; // Any pre-existing conditions
  docName?: string; // Name of submitted ID document
  docId?: string; // ID of submitted document
  comment?: string; // General comments
  remarks?: string; // Official remarks
  trainerName?: string; // Name of the assigned personal trainer
  gymId?: string; // The gym this member belongs to
  idCardCode?: string; // Unique code from the RFID card
  fingerprintTemplateId?: string; // Unique identifier generated from a fingerprint scan
  profileCode?: string; // Additional optional code from biometric machine
}

/**
 * Defines how often a plan's payment is due.
 */
export enum PaymentFrequency {
    Annually = 'Annually',
    Monthly = 'Monthly',
    Quarterly = 'Quarterly',
    Custom = 'Custom', // For durations like 2, 4, or 6 months
}

/**
 * Distinguishes between membership plans and personal training plans.
 */
export enum PlanType {
    Membership = 'Membership',
    PersonalTraining = 'Personal Training',
}

/**
 * Represents a membership or personal training plan offered by a gym.
 */
export interface MembershipPlan {
    id: string; // Unique plan identifier
    name: string; // Name of the plan (e.g., "Gold Monthly")
    details: string; // Description of the plan
    amount: number; // Cost of the plan
    planType: PlanType; // Type of plan
    frequency?: PaymentFrequency; // How often payment is due
    sessions?: number; // Number of sessions for PT plans
    customMonths?: number; // Number of months for custom frequency plans
    memberCount: number; // A calculated field for how many members are on this plan
    remarks?: string;
    comments?: string;
    includesPt?: boolean; // Whether a membership plan includes PT sessions
    gymId?: string; // The gym this plan belongs to
}

/**
 * Defines the employment status of an employee.
 */
export enum EmploymentStatus {
    Active = 'Active',
    Inactive = 'Inactive',
}

/**
 * Represents a gym employee's profile.
 */
export interface Employee {
    id: string; // Unique identifier for the employee profile
    userId: string; // Foreign key linking to the `User` table
    name: string;
    gender: 'Male' | 'Female' | 'Other';
    mobile: string;
    shiftTimings: string; // e.g., "Morning (6am-2pm)"
    employmentStatus: EmploymentStatus;
    joiningDate: string; // YYYY-MM-DD
    email?: string;
    address?: string;
    alternateContact?: string;
    remarks?: string;
    comments?: string;
    gymId?: string; // The gym this employee belongs to
    availableLeaves?: number; // Number of remaining leave days
    idCardCode?: string; // Unique code from the RFID card
    fingerprintTemplateId?: string; // Unique identifier generated from a fingerprint scan
    profileCode?: string; // Additional optional code from biometric machine
}

/**
 * A type to distinguish between Members and Employees in shared contexts like attendance.
 * Whereas `Role` is about permissions, `UserType` is about the kind of profile a person has.
 */
export type UserType = 'Member' | 'Employee';

/**
 * Represents a single attendance record for a user on a specific date.
 */
export interface AttendanceLog {
    id: string;
    userId: string; // The ID from the `User` table
    name: string; // Denormalized for easy display
    userType: UserType;
    date: string; // YYYY-MM-DD
    status: 'Present' | 'Absent';
    checkInTime?: string; // e.g., "08:30 AM"
    remarks?: string;
    gymId?: string;
}

/**
 * Defines the type of financial transaction (income or expense).
 */
export enum TransactionType {
    Income = 'Income',
    Expense = 'Expense',
}

/**
 * Categories for expense transactions.
 */
export enum ExpenseCategory {
    Rent = 'Rent',
    Utilities = 'Utilities',
    Salaries = 'Salaries',
    Equipment = 'Equipment',
    Marketing = 'Marketing',
    Other = 'Other',
}

/**
 * Categories for income transactions.
 */
export enum IncomeCategory {
    Membership = 'Membership Fees',
    PersonalTraining = 'Personal Training',
    ProductSales = 'Product Sales',
    Other = 'Other',
}

/**
 * Represents a single entry in the gym's financial ledger.
 */
export interface FinancialTransaction {
    id: string;
    type: TransactionType;
    category: ExpenseCategory | IncomeCategory;
    description: string;
    amount: number;
    date: string; // YYYY-MM-DD
    gymId?: string;
}

/**
 * Defines the conversion status of a visitor/lead.
 */
export enum ConversionStatus {
    Pending = 'Pending', // Still a lead
    Converted = 'Converted', // Has become a member
}

/**
 * Represents a visitor or walk-in enquiry (a sales lead).
 */
export interface Visitor {
    id: string;
    name: string;
    gender: 'Male' | 'Female' | 'Other';
    age: number;
    mobile: string;
    email?: string;
    visitDate: string; // YYYY-MM-DD
    remarks?: string;
    dob?: string; // YYYY-MM-DD
    conversionStatus: ConversionStatus;
    conversionDate?: string; // YYYY-MM-DD, date they became a member
    gymId?: string;
}

/**
 * A unified structure for members and visitors used in the Promotions page.
 */
export interface PromotionRecipient {
  id: string; // Unique ID like 'member-m1' or 'visitor-v1'
  name: string;
  gender: 'Male' | 'Female' | 'Other';
  profileType: 'Member' | 'Visitor';
  membershipPlan?: string; // Member only
  memberStatus?: 'Active' | 'Inactive' | 'Hold'; // Member only
  ptStatus?: 'Active' | 'Inactive'; // Member only
  dob?: string;
  anniversaryDate?: string;
  mobile: string;
  email?: string;
}

/**
 * The type of service a payment is for.
 */
export enum PaymentService {
    Membership = 'Membership',
    PersonalTraining = 'Personal Training',
}

/**
 * The method used for a payment.
 */
export enum PaymentMethod {
    Cash = 'Cash',
    CreditCard = 'Credit Card',
    DebitCard = 'Debit Card',
    UPI = 'UPI',
    BankTransfer = 'Bank Transfer',
}

/**
 * Represents a single payment transaction made by a member.
 */
export interface PaymentTransaction {
    id: string;
    memberId: string;
    memberName: string; // Denormalized for easy display
    amount: number;
    service: PaymentService;
    paymentDate: string; // YYYY-MM-DD
    paymentMethod: PaymentMethod;
    remarks?: string;
    gymId?: string;
}


/**
 * Represents a health record for a member, tracking physical stats over time.
 */
export interface HealthRecord {
    id: string;
    gymId?: string;
    memberId: string;
    memberName: string; // Denormalized for easy display
    captureDate: string; // YYYY-MM-DD
    weight: number; // in kg
    bmi: number;
    bodyFatPercentage?: number;
    musclePercentage?: number;
    photoUrl?: string;
    remarks?: string;
    comments?: string;
}

/**
 * Represents a single workout session logged by or for a member.
 */
export interface WorkoutLog {
    id: string;
    gymId?: string;
    memberId: string;
    memberName: string; // Denormalized for easy display
    date: string; // YYYY-MM-DD
    exercise: string;
    exerciseType?: 'Strength Training' | 'Cardio' | 'Flexibility' | 'Functional';
    bodyPart?: 'Full Body' | 'Chest' | 'Back' | 'Legs' | 'Shoulders' | 'Arms' | 'Core';
    equipment?: 'Barbell' | 'Dumbbell' | 'Machine' | 'Kettlebell' | 'Bodyweight' | 'Cables' | 'Cardio Machine' | 'Other';
    maxWeight?: number; // in kg
    sets?: number;
    reps?: number;
    durationMinutes?: number;
    distanceKm?: number;
    caloriesBurned?: number;
    mood?: 'Excellent' | 'Good' | 'Okay' | 'Tired' | 'Injured';
    notes?: string; // Member's notes
    remarks?: string; // Trainer's remarks
}

/**
 * Stores settings for promotional communications.
 */
export interface PromotionSettings {
    whatsappNumber: string;
    emailAddress: string;
}

/**
 * Defines the available currency options for the application.
 */
export enum Currency {
    INR = 'INR',
    USD = 'USD',
    EUR = 'EUR',
    GBP = 'GBP',
}

/**
 * Stores global application settings, like currency and country code.
 */
export interface AppSettings {
    currency: Currency;
    countryCode: string;
}

/**
 * Logs an outgoing message sent for promotional or notification purposes.
 */
export interface MessageLog {
    id: string;
    gymId?: string;
    timestamp: string; // ISO string
    type: 'Email' | 'WhatsApp';
    recipient: string;
    content: string;
    status: 'Sent' | 'Failed';
}

/**
 * Represents a single meal within a diet plan.
 */
export interface Meal {
    time: 'After Wakeup' | 'Breakfast' | 'Lunch' | 'Evening Snacks' | 'Dinner' | 'Before Sleep';
    mealName: string;
    mealSize: string;
    remarks?: string;
}

/**
 * Represents a complete diet plan for a member.
 */
export interface DietPlan {
    id: string;
    gymId?: string;
    memberId: string;
    memberName: string; // Denormalized
    creatorId: string; // userId of creator
    creatorName: string; // name of creator
    creationDate: string; // YYYY-MM-DD
    goal: string;
    duration: string; // e.g., 'Daily', 'Weekly'
    meals: Meal[];
    status: 'Active' | 'Completed' | 'Archived';
}

/**
 * Tracks a member's adherence to a specific meal in a diet plan on a given day.
 */
export interface DietLog {
    id: string;
    gymId?: string;
    memberId: string;
    dietPlanId: string;
    date: string; // YYYY-MM-DD
    mealTime: Meal['time'];
    completed: boolean;
}

/**
 * Logs a member's use of the steam bath service.
 */
export interface SteamBathLog {
    id: string;
    gymId?: string;
    memberId: string;
    memberName: string; // Denormalized
    date: string; // YYYY-MM-DD
    time: string; // e.g., "04:30 PM"
    remarks?: string;
}

/**
 * A type representing the keys of data categories that can be deleted in bulk.
 */
export type DeletableDataKey =
    | 'members'
    | 'employees'
    | 'plans'
    | 'attendance'
    | 'payments'
    | 'visitors'
    | 'healthRecords'
    | 'workoutLogs'
    | 'transactions'
    | 'messageLogs'
    | 'dietPlans'
    | 'dietLogs'
    | 'steamBathLogs';

/**
 * A simple structure for admin reminders.
 */
export interface AdminReminder {
    id: string;
    text: string;
    date: string; // YYYY-MM-DD
}
