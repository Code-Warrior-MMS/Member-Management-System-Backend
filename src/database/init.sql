-- Code Warrior - P6 Member Management System
-- PostgreSQL 16 Initialization Script

CREATE SCHEMA IF NOT EXISTS auth;
CREATE SCHEMA IF NOT EXISTS notification;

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
