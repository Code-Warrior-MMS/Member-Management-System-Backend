-- Code Warrior - P6 Member Management System
-- PostgreSQL 16 Initialization Script

CREATE SCHEMA IF NOT EXISTS auth;

CREATE TABLE IF NOT EXISTS auth.users (
    id SERIAL PRIMARY KEY,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(180) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(32) NOT NULL DEFAULT 'MEMBER' CHECK (role IN ('MEMBER', 'ADMIN_APPROVER', 'FINANCE_OFFICER')),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    last_login TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Seed synthetic test users (password for all seeded accounts: "Warrior@2026")
-- Hash generated with bcryptjs (10 rounds)
INSERT INTO auth.users (full_name, email, password_hash, role, is_active)
VALUES
    ('Abebe Kebede (Admin)', 'admin@codewarrior.org', '$2a$10$ZxFKnmD41yRKD6yUkKBap.lgftY1i33bF1zv6KN/WFGuGdBNwqZEa', 'ADMIN_APPROVER', TRUE),
    ('Sara Tadesse (Finance)', 'finance@codewarrior.org', '$2a$10$ZxFKnmD41yRKD6yUkKBap.lgftY1i33bF1zv6KN/WFGuGdBNwqZEa', 'FINANCE_OFFICER', TRUE),
    ('Dawit Mekonnen (Member)', 'member@codewarrior.org', '$2a$10$ZxFKnmD41yRKD6yUkKBap.lgftY1i33bF1zv6KN/WFGuGdBNwqZEa', 'MEMBER', TRUE)
ON CONFLICT (email) DO NOTHING;

-- Member Registration & Digital QR ID Schema (C2 - Member 2)
CREATE SCHEMA IF NOT EXISTS members;

CREATE TABLE IF NOT EXISTS members.members (
    id SERIAL PRIMARY KEY,
    member_id VARCHAR(24) UNIQUE NOT NULL,
    user_id INTEGER REFERENCES auth.users(id) ON DELETE SET NULL,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(180) UNIQUE NOT NULL,
    phone VARCHAR(40),
    organization VARCHAR(120),
    tier VARCHAR(20) NOT NULL CHECK (tier IN ('STUDENT', 'REGULAR', 'CORPORATE')),
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'ACTIVE', 'SUSPENDED', 'EXPIRED', 'EXITED')),
    photo_url TEXT,
    approved_at TIMESTAMPTZ,
    expiry_date DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Seed synthetic member records (no real personal data)
INSERT INTO members.members (member_id, user_id, full_name, email, phone, organization, tier, status, approved_at, expiry_date)
VALUES
    ('CW-2026-0001', (SELECT id FROM auth.users WHERE email = 'member@codewarrior.org'), 'Dawit Mekonnen', 'member@codewarrior.org', '+251911000001', 'AASTU Software Engineering', 'REGULAR', 'ACTIVE', '2026-12-01T08:00:00Z', '2027-12-01'),
    ('CW-2026-0002', NULL, 'Hana Alemu', 'hana.alemu@synthetic.org', '+251911000002', 'Addis Tech Hub', 'STUDENT', 'PENDING', NULL, NULL),
    ('CW-2026-0003', NULL, 'Yonas Bekele', 'yonas.bekele@synthetic.org', '+251911000003', 'Ethio Cloud Cooperative', 'CORPORATE', 'APPROVED', '2026-12-10T10:30:00Z', '2027-12-10'),
    ('CW-2026-0004', NULL, 'Meron Girma', 'meron.girma@synthetic.org', '+251911000004', 'Sheba Data Lab', 'REGULAR', 'SUSPENDED', '2025-11-15T09:00:00Z', '2026-11-15')
ON CONFLICT (email) DO NOTHING;
