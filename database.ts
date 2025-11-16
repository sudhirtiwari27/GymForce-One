/**
 * This file outlines the database schema for the GymForce One application.
 * It is intended as a reference for developers to understand the data structure,
 * table relationships, and data types used in the Supabase (PostgreSQL) backend.
 *
 * The application follows a multi-tenant architecture where most data is partitioned
 * by `gymId`. The `users` table serves as the central point for authentication,
 * while separate profile tables (`members`, `employees`) hold specific information.
 *
 * Foreign Key Relationships:
 * - `users.gymId` -> `gyms.id`
 * - `members.userId` -> `users.id`
 * - `employees.userId` -> `users.id`
 * - Most other tables have a `gymId` to link to a specific gym and a `userId` or
 *   `memberId` to link to a specific user/profile.
 *
 * RLS (Row Level Security) Policies in Supabase should be configured based on these
 * relationships to ensure data privacy between gyms and user roles.
 */

/*
-- =============================================================================
-- DATABASE SCHEMA (PostgreSQL for Supabase)
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Table: gyms
-- Description: Stores information about each individual gym branch. This is the top-level
--              table for multi-tenancy.
-- -----------------------------------------------------------------------------
CREATE TABLE gyms (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    creationDate DATE NOT NULL,
    adminName TEXT NOT NULL,
    adminMobile TEXT NOT NULL,
    adminEmail TEXT NOT NULL,
    theme TEXT DEFAULT 'Dark',
    timezone TEXT DEFAULT 'Asia/Kolkata'
);

-- -----------------------------------------------------------------------------
-- Table: users
-- Description: The central authentication table. Each person who can log in,
--              regardless of role, has an entry here.
-- -----------------------------------------------------------------------------
CREATE TABLE users (
    id TEXT PRIMARY KEY,
    gymId TEXT REFERENCES gyms(id) ON DELETE CASCADE, -- Can be NULL for AppAdmin
    role TEXT NOT NULL,
    loginid TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    accountStatus TEXT NOT NULL,
    createdAt TIMESTAMPTZ DEFAULT NOW(),
    lastUpdatedAt TIMESTAMPTZ DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- Table: members
-- Description: Stores the detailed profile for a gym member. Linked to a user account.
-- -----------------------------------------------------------------------------
CREATE TABLE members (
    id TEXT PRIMARY KEY,
    userId TEXT UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    gymId TEXT NOT NULL REFERENCES gyms(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    email TEXT,
    gender TEXT NOT NULL,
    age INTEGER NOT NULL,
    mobile TEXT UNIQUE NOT NULL,
    membershipPlan TEXT NOT NULL,
    ptPlan TEXT,
    memberStatus TEXT NOT NULL,
    joiningDate DATE NOT NULL,
    lastMembershipPaymentDate DATE,
    lastPtPaymentDate DATE,
    dob DATE,
    anniversaryDate DATE,
    address TEXT,
    emergencyContact TEXT,
    emergencyContactName TEXT,
    medicalCondition TEXT,
    docName TEXT,
    docId TEXT,
    comment TEXT,
    remarks TEXT,
    trainerName TEXT,
    idCardCode TEXT UNIQUE,
    fingerprintTemplateId TEXT UNIQUE,
    profileCode TEXT UNIQUE
);

-- -----------------------------------------------------------------------------
-- Table: employees
-- Description: Stores the detailed profile for an employee or administrator.
-- -----------------------------------------------------------------------------
CREATE TABLE employees (
    id TEXT PRIMARY KEY,
    userId TEXT UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    gymId TEXT REFERENCES gyms(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    gender TEXT NOT NULL,
    mobile TEXT UNIQUE NOT NULL,
    shiftTimings TEXT,
    employmentStatus TEXT NOT NULL,
    joiningDate DATE NOT NULL,
    email TEXT UNIQUE,
    address TEXT,
    alternateContact TEXT,
    remarks TEXT,
    comments TEXT,
    availableLeaves INTEGER,
    idCardCode TEXT UNIQUE,
    fingerprintTemplateId TEXT UNIQUE,
    profileCode TEXT UNIQUE
);

-- -----------------------------------------------------------------------------
-- Table: membership_plans
-- Description: Defines the services offered by a gym, including membership and PT.
-- -----------------------------------------------------------------------------
CREATE TABLE membership_plans (
    id TEXT PRIMARY KEY,
    gymId TEXT NOT NULL REFERENCES gyms(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    details TEXT,
    amount NUMERIC NOT NULL,
    planType TEXT NOT NULL,
    frequency TEXT,
    sessions INTEGER,
    customMonths INTEGER,
    remarks TEXT,
    comments TEXT,
    includesPt BOOLEAN DEFAULT FALSE
);

-- -----------------------------------------------------------------------------
-- Table: visitors
-- Description: Tracks walk-in enquiries and sales leads.
-- -----------------------------------------------------------------------------
CREATE TABLE visitors (
    id TEXT PRIMARY KEY,
    gymId TEXT NOT NULL REFERENCES gyms(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    gender TEXT NOT NULL,
    age INTEGER NOT NULL,
    mobile TEXT NOT NULL,
    email TEXT,
    visitDate DATE NOT NULL,
    remarks TEXT,
    dob DATE,
    conversionStatus TEXT NOT NULL,
    conversionDate DATE
);

-- -----------------------------------------------------------------------------
-- Table: attendance_logs
-- Description: Records every check-in for both members and employees.
-- -----------------------------------------------------------------------------
CREATE TABLE attendance_logs (
    id TEXT PRIMARY KEY,
    gymId TEXT NOT NULL REFERENCES gyms(id) ON DELETE CASCADE,
    userId TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL, -- Denormalized for performance
    userType TEXT NOT NULL,
    date DATE NOT NULL,
    status TEXT NOT NULL,
    checkInTime TEXT,
    remarks TEXT,
    UNIQUE(userId, date) -- A user can only have one log per day
);

-- -----------------------------------------------------------------------------
-- Table: health_records
-- Description: Tracks a member's physical measurements over time.
-- -----------------------------------------------------------------------------
CREATE TABLE health_records (
    id TEXT PRIMARY KEY,
    gymId TEXT NOT NULL REFERENCES gyms(id) ON DELETE CASCADE,
    memberId TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    memberName TEXT NOT NULL, -- Denormalized
    captureDate DATE NOT NULL,
    weight NUMERIC NOT NULL,
    bmi NUMERIC NOT NULL,
    bodyFatPercentage NUMERIC,
    musclePercentage NUMERIC,
    photoUrl TEXT,
    remarks TEXT,
    comments TEXT
);

-- -----------------------------------------------------------------------------
-- Table: workout_logs
-- Description: Logs individual workout sessions for members.
-- -----------------------------------------------------------------------------
CREATE TABLE workout_logs (
    id TEXT PRIMARY KEY,
    gymId TEXT NOT NULL REFERENCES gyms(id) ON DELETE CASCADE,
    memberId TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    memberName TEXT NOT NULL, -- Denormalized
    date DATE NOT NULL,
    exercise TEXT NOT NULL,
    exerciseType TEXT,
    bodyPart TEXT,
    equipment TEXT,
    maxWeight NUMERIC,
    sets INTEGER,
    reps INTEGER,
    durationMinutes INTEGER,
    distanceKm NUMERIC,
    caloriesBurned INTEGER,
    mood TEXT,
    notes TEXT,
    remarks TEXT
);

-- -----------------------------------------------------------------------------
-- Table: payment_transactions
-- Description: Records all payments made by members for services.
-- -----------------------------------------------------------------------------
CREATE TABLE payment_transactions (
    id TEXT PRIMARY KEY,
    gymId TEXT NOT NULL REFERENCES gyms(id) ON DELETE CASCADE,
    memberId TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    memberName TEXT NOT NULL, -- Denormalized
    amount NUMERIC NOT NULL,
    service TEXT NOT NULL,
    paymentDate DATE NOT NULL,
    paymentMethod TEXT NOT NULL,
    remarks TEXT
);

-- -----------------------------------------------------------------------------
-- Table: financial_transactions
-- Description: A general ledger for all gym income and expenses.
-- -----------------------------------------------------------------------------
CREATE TABLE financial_transactions (
    id TEXT PRIMARY KEY,
    gymId TEXT NOT NULL REFERENCES gyms(id) ON DELETE CASCADE,
    type TEXT NOT NULL,
    category TEXT NOT NULL,
    description TEXT NOT NULL,
    amount NUMERIC NOT NULL,
    date DATE NOT NULL
);

-- -----------------------------------------------------------------------------
-- Table: diet_plans
-- Description: Stores nutrition plans created for members.
-- -----------------------------------------------------------------------------
CREATE TABLE diet_plans (
    id TEXT PRIMARY KEY,
    gymId TEXT NOT NULL REFERENCES gyms(id) ON DELETE CASCADE,
    memberId TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    memberName TEXT NOT NULL, -- Denormalized
    creatorId TEXT NOT NULL REFERENCES users(id),
    creatorName TEXT NOT NULL, -- Denormalized
    creationDate DATE NOT NULL,
    goal TEXT NOT NULL,
    duration TEXT NOT NULL,
    meals JSONB, -- Array of Meal objects
    status TEXT NOT NULL
);

-- -----------------------------------------------------------------------------
-- Table: diet_logs
-- Description: Tracks member adherence to their diet plans.
-- -----------------------------------------------------------------------------
CREATE TABLE diet_logs (
    id TEXT PRIMARY KEY,
    gymId TEXT NOT NULL REFERENCES gyms(id) ON DELETE CASCADE,
    memberId TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    dietPlanId TEXT NOT NULL REFERENCES diet_plans(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    mealTime TEXT NOT NULL,
    completed BOOLEAN NOT NULL
);

-- -----------------------------------------------------------------------------
-- Table: steam_bath_logs
-- Description: Logs usage of the steam bath service by members.
-- -----------------------------------------------------------------------------
CREATE TABLE steam_bath_logs (
    id TEXT PRIMARY KEY,
    gymId TEXT NOT NULL REFERENCES gyms(id) ON DELETE CASCADE,
    memberId TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    memberName TEXT NOT NULL, -- Denormalized
    date DATE NOT NULL,
    time TEXT,
    remarks TEXT
);

-- -----------------------------------------------------------------------------
-- Table: message_logs
-- Description: Records outgoing promotional messages (Email/WhatsApp).
-- -----------------------------------------------------------------------------
CREATE TABLE message_logs (
    id TEXT PRIMARY KEY,
    gymId TEXT NOT NULL REFERENCES gyms(id) ON DELETE CASCADE,
    timestamp TIMESTAMPTZ DEFAULT NOW(),
    type TEXT NOT NULL,
    recipient TEXT NOT NULL,
    content TEXT,
    status TEXT NOT NULL
);

-- =============================================================================
-- DEFAULT CREDENTIALS
-- =============================================================================

-- The application is seeded with a default super administrator account.
-- Use these credentials for the first login.

-- Role: Application Administrator
-- Login ID: sudhirtiwari
-- Password: GymAdmin@12345

-- =============================================================================
-- SEED DATA (INITIAL SETUP)
-- =============================================================================

-- This script can be run in the Supabase SQL Editor to insert the default
-- Application Administrator. This is required for the first login.

-- 1. Insert the user account
INSERT INTO users (id, role, loginid, password, accountStatus)
VALUES ('user_appadmin_default_sudhir', 'Application Administrator', 'sudhirtiwari', 'GymAdmin@12345', 'Active');

-- 2. Insert the corresponding employee profile
INSERT INTO employees (id, userId, name, gender, mobile, employmentStatus, joiningDate, email, remarks)
VALUES ('e_appadmin_default_sudhir', 'user_appadmin_default_sudhir', 'Sudhir Tiwari', 'Male', '+919971791369', 'Active', '2023-01-01', 'sudhirtiwari27@gmail.com', 'Default Application Administrator');

*/