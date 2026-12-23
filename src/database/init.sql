-- Code Warrior - P6 Member Management System
-- PostgreSQL 16 Initialization Script
-- All data below is 100% synthetic/anonymized for academic demonstration.

CREATE SCHEMA IF NOT EXISTS auth;
CREATE SCHEMA IF NOT EXISTS members;
CREATE SCHEMA IF NOT EXISTS workflows;
CREATE SCHEMA IF NOT EXISTS billing;
CREATE SCHEMA IF NOT EXISTS payments;
CREATE SCHEMA IF NOT EXISTS notifications;
CREATE SCHEMA IF NOT EXISTS notification;

-- C1: auth-service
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

-- C2: registration-service (PR #3 schema — keep until team aligns on a single table name)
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

INSERT INTO members.members (member_id, user_id, full_name, email, phone, organization, tier, status, approved_at, expiry_date)
VALUES
    ('CW-2026-0001', (SELECT id FROM auth.users WHERE email = 'member@codewarrior.org'), 'Dawit Mekonnen', 'member@codewarrior.org', '+251911000001', 'AASTU Software Engineering', 'REGULAR', 'ACTIVE', '2026-12-01T08:00:00Z', '2027-12-01'),
    ('CW-2026-0002', NULL, 'Hana Alemu', 'hana.alemu@synthetic.org', '+251911000002', 'Addis Tech Hub', 'STUDENT', 'PENDING', NULL, NULL),
    ('CW-2026-0003', NULL, 'Yonas Bekele', 'yonas.bekele@synthetic.org', '+251911000003', 'Ethio Cloud Cooperative', 'CORPORATE', 'APPROVED', '2026-12-10T10:30:00Z', '2027-12-10'),
    ('CW-2026-0004', NULL, 'Meron Girma', 'meron.girma@synthetic.org', '+251911000004', 'Sheba Data Lab', 'REGULAR', 'SUSPENDED', '2025-11-15T09:00:00Z', '2026-11-15')
ON CONFLICT (email) DO NOTHING;

-- C2: registration-service (shared profiles table used across downstream services)
CREATE TABLE IF NOT EXISTS members.profiles (
    id SERIAL PRIMARY KEY,
    member_code VARCHAR(32) UNIQUE NOT NULL,
    user_id INTEGER,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(180) UNIQUE NOT NULL,
    phone VARCHAR(40) DEFAULT '',
    organization VARCHAR(140) DEFAULT '',
    tier VARCHAR(32) NOT NULL DEFAULT 'Regular' CHECK (tier IN ('Student', 'Regular', 'Corporate')),
    status VARCHAR(32) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'ACTIVE', 'REJECTED', 'SUSPENDED', 'EXPIRED', 'EXITED')),
    photo_url TEXT DEFAULT '',
    approved_at TIMESTAMPTZ,
    expiry_date DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO members.profiles (member_code, user_id, full_name, email, phone, organization, tier, status, approved_at, expiry_date)
VALUES
    ('CW-2026-0001', 3, 'Dawit Mekonnen', 'member@codewarrior.org', '+251-911-000101', 'AASTU Software Eng', 'Regular', 'ACTIVE', NOW() - INTERVAL '90 days', CURRENT_DATE + INTERVAL '275 days'),
    ('CW-2026-0002', NULL, 'Selamawit Bekele', 'selam.bekele@example.org', '+251-911-000102', 'TechHub Ethiopia', 'Student', 'PENDING', NULL, NULL),
    ('CW-2026-0003', NULL, 'Yohannes Alemu', 'yohannes.a@example.org', '+251-911-000103', 'Addis FinTech Lab', 'Corporate', 'ACTIVE', NOW() - INTERVAL '180 days', CURRENT_DATE + INTERVAL '6 days'),
    ('CW-2026-0004', NULL, 'Tigist Tadesse', 'tigist.t@example.org', '+251-911-000104', 'Sheba Analytics', 'Regular', 'APPROVED', NOW() - INTERVAL '5 days', CURRENT_DATE + INTERVAL '360 days'),
    ('CW-2026-0005', NULL, 'Hanna Girma', 'hanna.g@example.org', '+251-911-000105', 'BlueNile Systems', 'Student', 'SUSPENDED', NOW() - INTERVAL '200 days', CURRENT_DATE - INTERVAL '10 days'),
    ('CW-2026-0006', NULL, 'Biniyam Tesfaye', 'biniyam.t@example.org', '+251-911-000106', 'Zema Digital', 'Regular', 'EXPIRED', NOW() - INTERVAL '380 days', CURRENT_DATE - INTERVAL '15 days')
ON CONFLICT (email) DO NOTHING;

-- C3: approval-service
CREATE TABLE IF NOT EXISTS workflows.history (
    id SERIAL PRIMARY KEY,
    member_id INTEGER NOT NULL,
    member_code VARCHAR(32) DEFAULT '',
    member_name VARCHAR(120) DEFAULT '',
    from_status VARCHAR(32) NOT NULL,
    to_status VARCHAR(32) NOT NULL,
    action VARCHAR(32) NOT NULL,
    reason TEXT DEFAULT '',
    acted_by VARCHAR(120) NOT NULL DEFAULT 'System',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO workflows.history (member_id, member_code, member_name, from_status, to_status, action, reason, acted_by)
SELECT 1, 'CW-2026-0001', 'Dawit Mekonnen', 'PENDING', 'APPROVED', 'APPROVE', 'Initial application verified', 'Abebe Kebede (Admin)'
WHERE NOT EXISTS (SELECT 1 FROM workflows.history);
INSERT INTO workflows.history (member_id, member_code, member_name, from_status, to_status, action, reason, acted_by)
SELECT 1, 'CW-2026-0001', 'Dawit Mekonnen', 'APPROVED', 'ACTIVE', 'ACTIVATE', 'Annual Regular fee paid (sandbox)', 'payment-adapter'
WHERE (SELECT COUNT(*) FROM workflows.history) = 1;
INSERT INTO workflows.history (member_id, member_code, member_name, from_status, to_status, action, reason, acted_by)
SELECT 5, 'CW-2026-0005', 'Hanna Girma', 'ACTIVE', 'SUSPENDED', 'SUSPEND', 'Overdue membership renewal past grace period', 'Abebe Kebede (Admin)'
WHERE (SELECT COUNT(*) FROM workflows.history) = 2;

-- C4: plan-fee-service
CREATE TABLE IF NOT EXISTS billing.plans (
    id SERIAL PRIMARY KEY,
    name VARCHAR(60) UNIQUE NOT NULL,
    tier VARCHAR(32) UNIQUE NOT NULL CHECK (tier IN ('Student', 'Regular', 'Corporate')),
    annual_fee NUMERIC(10, 2) NOT NULL,
    grace_period_days INTEGER NOT NULL DEFAULT 7,
    description TEXT DEFAULT '',
    benefits TEXT[] DEFAULT ARRAY[]::TEXT[],
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO billing.plans (name, tier, annual_fee, grace_period_days, description, benefits)
VALUES
    ('Student Plan', 'Student', 15.00, 7, 'Discounted annual membership for verified students.', ARRAY['Digital QR Member ID', 'Workshop Access', 'Monthly Newsletter']),
    ('Regular Plan', 'Regular', 50.00, 7, 'Standard individual membership for professionals.', ARRAY['Digital QR Member ID', 'Voting Rights', 'Full Events & Directory', 'Priority Support']),
    ('Corporate Plan', 'Corporate', 150.00, 14, 'Organization membership with multi-seat perks.', ARRAY['Digital QR Member ID', 'Team Seat Credits', 'Featured Directory Listing', 'Dedicated Account Support'])
ON CONFLICT (tier) DO NOTHING;

CREATE TABLE IF NOT EXISTS billing.invoices (
    id SERIAL PRIMARY KEY,
    invoice_code VARCHAR(32) UNIQUE NOT NULL,
    member_id INTEGER NOT NULL,
    member_name VARCHAR(120) NOT NULL,
    member_email VARCHAR(180) NOT NULL,
    plan_tier VARCHAR(32) NOT NULL,
    billing_period VARCHAR(40) NOT NULL,
    amount NUMERIC(10, 2) NOT NULL,
    due_date DATE NOT NULL,
    grace_ends_at DATE,
    status VARCHAR(32) NOT NULL DEFAULT 'DUE' CHECK (status IN ('PAID', 'DUE', 'GRACE_PERIOD', 'OVERDUE')),
    paid_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO billing.invoices (invoice_code, member_id, member_name, member_email, plan_tier, billing_period, amount, due_date, grace_ends_at, status, paid_at)
VALUES
    ('INV-2026-0001', 1, 'Dawit Mekonnen', 'member@codewarrior.org', 'Regular', '2026-2027 Annual', 50.00, CURRENT_DATE - INTERVAL '90 days', CURRENT_DATE - INTERVAL '83 days', 'PAID', NOW() - INTERVAL '90 days'),
    ('INV-2026-0002', 3, 'Yohannes Alemu', 'yohannes.a@example.org', 'Corporate', '2026-2027 Renewal', 150.00, CURRENT_DATE + INTERVAL '6 days', CURRENT_DATE + INTERVAL '20 days', 'DUE', NULL),
    ('INV-2026-0003', 4, 'Tigist Tadesse', 'tigist.t@example.org', 'Regular', '2026-2027 Annual', 50.00, CURRENT_DATE + INTERVAL '14 days', CURRENT_DATE + INTERVAL '21 days', 'DUE', NULL),
    ('INV-2026-0004', 5, 'Hanna Girma', 'hanna.g@example.org', 'Student', '2026-2027 Renewal', 15.00, CURRENT_DATE - INTERVAL '10 days', CURRENT_DATE - INTERVAL '3 days', 'OVERDUE', NULL),
    ('INV-2026-0005', 6, 'Biniyam Tesfaye', 'biniyam.t@example.org', 'Regular', '2026-2027 Renewal', 50.00, CURRENT_DATE - INTERVAL '3 days', CURRENT_DATE + INTERVAL '4 days', 'GRACE_PERIOD', NULL)
ON CONFLICT (invoice_code) DO NOTHING;

-- C5: payment-adapter
CREATE TABLE IF NOT EXISTS payments.transactions (
    id SERIAL PRIMARY KEY,
    tx_ref VARCHAR(64) UNIQUE NOT NULL,
    invoice_id INTEGER,
    invoice_code VARCHAR(32) DEFAULT '',
    member_id INTEGER,
    member_name VARCHAR(120) NOT NULL,
    member_email VARCHAR(180) DEFAULT '',
    plan_tier VARCHAR(32) DEFAULT 'Regular',
    gateway VARCHAR(40) NOT NULL CHECK (gateway IN ('CHAPA_SANDBOX', 'STRIPE_TEST', 'LOCAL_MOCK')),
    amount NUMERIC(10, 2) NOT NULL,
    currency VARCHAR(8) NOT NULL DEFAULT 'USD',
    status VARCHAR(24) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'COMPLETED', 'FAILED')),
    sandbox_mode BOOLEAN NOT NULL DEFAULT TRUE,
    paid_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO payments.transactions (tx_ref, invoice_id, invoice_code, member_id, member_name, member_email, plan_tier, gateway, amount, status, paid_at)
VALUES
    ('TXN-SBX-98231', 1, 'INV-2026-0001', 1, 'Dawit Mekonnen', 'member@codewarrior.org', 'Regular', 'CHAPA_SANDBOX', 50.00, 'COMPLETED', NOW() - INTERVAL '90 days'),
    ('TXN-SBX-98245', NULL, 'INV-2025-0088', 3, 'Yohannes Alemu', 'yohannes.a@example.org', 'Corporate', 'STRIPE_TEST', 150.00, 'COMPLETED', NOW() - INTERVAL '180 days'),
    ('TXN-SBX-98270', NULL, 'INV-2025-0092', 6, 'Biniyam Tesfaye', 'biniyam.t@example.org', 'Regular', 'LOCAL_MOCK', 50.00, 'FAILED', NULL)
ON CONFLICT (tx_ref) DO NOTHING;

-- C6: notification-service
CREATE TABLE IF NOT EXISTS notifications.messages (
    id SERIAL PRIMARY KEY,
    recipient_email VARCHAR(180) NOT NULL,
    recipient_role VARCHAR(32) DEFAULT 'ALL',
    event_type VARCHAR(48) NOT NULL,
    title VARCHAR(160) NOT NULL,
    body TEXT NOT NULL,
    channel VARCHAR(32) NOT NULL DEFAULT 'EMAIL_IN_APP',
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    email_sent BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO notifications.messages (recipient_email, recipient_role, event_type, title, body, channel, is_read, email_sent)
SELECT 'member@codewarrior.org', 'MEMBER', 'member.approved', 'Membership Approved', 'Welcome Dawit! Your Regular membership application has been approved.', 'EMAIL_IN_APP', TRUE, TRUE
WHERE NOT EXISTS (SELECT 1 FROM notifications.messages);
INSERT INTO notifications.messages (recipient_email, recipient_role, event_type, title, body, channel, is_read, email_sent)
SELECT 'member@codewarrior.org', 'MEMBER', 'payment.completed', 'Payment Confirmed', 'Sandbox payment TXN-SBX-98231 ($50.00) received for INV-2026-0001.', 'EMAIL_IN_APP', TRUE, TRUE
WHERE (SELECT COUNT(*) FROM notifications.messages) = 1;
INSERT INTO notifications.messages (recipient_email, recipient_role, event_type, title, body, channel, is_read, email_sent)
SELECT 'yohannes.a@example.org', 'ADMIN_APPROVER', 'renewal.due', 'Renewal Reminder (6 Days Left)', 'Corporate membership CW-2026-0003 expires in 6 days. Renew before suspension.', 'EMAIL_IN_APP', FALSE, TRUE
WHERE (SELECT COUNT(*) FROM notifications.messages) = 2;
INSERT INTO notifications.messages (recipient_email, recipient_role, event_type, title, body, channel, is_read, email_sent)
SELECT 'biniyam.t@example.org', 'ADMIN_APPROVER', 'renewal.grace_warning', '7-Day Grace Period Active', 'Member CW-2026-0006 is in grace period. 4 days left to settle $50.00 renewal.', 'EMAIL_IN_APP', FALSE, TRUE
WHERE (SELECT COUNT(*) FROM notifications.messages) = 3;

-- C6: notification-service (in-app notifications written by the service consumer)
CREATE TABLE IF NOT EXISTS notification.notifications (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL,
    type VARCHAR(64) NOT NULL,
    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    read_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notification.notifications (user_id);

-- C7: report-service (read-only queries against members.profiles and billing.invoices; no dedicated table)
