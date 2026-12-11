-- Synthetic Seed Data for Receipt Metadata API
-- All seeded users share the plaintext password: Password123!
-- Password hash generated with bcrypt (10 salt rounds)

INSERT INTO users (id, name, email, password_hash)
VALUES
    (
        '11111111-1111-4111-8111-111111111101',
        'USER-101',
        'user101@novamart.example',
        '$2b$10$BcgxzCzmJYEoGT8hg2fgk.cOD6AlZsgjDzaHu1lY5TR3uJHC3fNaW'
    ),
    (
        '11111111-1111-4111-8111-111111111102',
        'USER-102',
        'user102@novamart.example',
        '$2b$10$BcgxzCzmJYEoGT8hg2fgk.cOD6AlZsgjDzaHu1lY5TR3uJHC3fNaW'
    ),
    (
        '11111111-1111-4111-8111-111111111103',
        'USER-103',
        'user103@novamart.example',
        '$2b$10$BcgxzCzmJYEoGT8hg2fgk.cOD6AlZsgjDzaHu1lY5TR3uJHC3fNaW'
    )
ON CONFLICT (email) DO NOTHING;

INSERT INTO receipts (id, receipt_reference, user_id, merchant, amount, currency, purchase_date)
VALUES
    (
        '22222222-2222-4222-8222-222222222001',
        'REC-1001',
        '11111111-1111-4111-8111-111111111101',
        'NovaMart',
        2500.00,
        'INR',
        '2026-12-10'
    ),
    (
        '22222222-2222-4222-8222-222222222002',
        'REC-1002',
        '11111111-1111-4111-8111-111111111101',
        'OrbitGrocer',
        845.50,
        'INR',
        '2026-12-11'
    ),
    (
        '22222222-2222-4222-8222-222222222003',
        'REC-1003',
        '11111111-1111-4111-8111-111111111102',
        'CloudBazaar',
        129.99,
        'USD',
        '2026-12-09'
    ),
    (
        '22222222-2222-4222-8222-222222222004',
        'REC-1004',
        '11111111-1111-4111-8111-111111111103',
        'HyperStationery',
        45.00,
        'EUR',
        '2026-12-08'
    )
ON CONFLICT (user_id, receipt_reference) DO NOTHING;

