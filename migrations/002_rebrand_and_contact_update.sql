-- GOTHG Church Incorporated (DBA: Grace of the Holy Garden Community)
-- Safe Transactional Migration: Legal Entity Rebrand & Official Contact Update
-- Target: Existing PostgreSQL Production Databases (Run after taking a verified database snapshot)

BEGIN;

ALTER TABLE organizations
  ADD COLUMN IF NOT EXISTS contact_person TEXT NOT NULL DEFAULT 'Bishop Orly Languisan';

ALTER TABLE organizations
  ADD COLUMN IF NOT EXISTS office_address TEXT NOT NULL DEFAULT '8 Mascap Road, Mascap, Rodriguez, Rizal, Philippines';

ALTER TABLE organizations
  ADD COLUMN IF NOT EXISTS contact_email TEXT NOT NULL DEFAULT 'info@gothgchurchincorporated.com';

ALTER TABLE organizations
  ADD COLUMN IF NOT EXISTS mobile_phone TEXT NOT NULL DEFAULT '+63 916 336 0944';

ALTER TABLE organizations
  ADD COLUMN IF NOT EXISTS whatsapp_number TEXT NOT NULL DEFAULT '+63 916 336 0944';

UPDATE organizations
SET
  legal_name = 'GOTHG Church Incorporated',
  operating_name = 'Grace of the Holy Garden Community',
  contact_person = 'Bishop Orly Languisan',
  office_address = '8 Mascap Road, Mascap, Rodriguez, Rizal, Philippines',
  contact_email = 'info@gothgchurchincorporated.com',
  mobile_phone = '+63 916 336 0944',
  whatsapp_number = '+63 916 336 0944',
  updated_at = NOW()
WHERE reg_number = 'CN201503453';

INSERT INTO system_settings (key, value, is_secret, updated_at)
VALUES
  ('organization_legal_name', 'GOTHG Church Incorporated', FALSE, NOW()),
  ('organization_operating_name', 'Grace of the Holy Garden Community', FALSE, NOW()),
  ('organization_reg_number', 'CN201503453', FALSE, NOW()),
  ('organization_contact_person', 'Bishop Orly Languisan', FALSE, NOW()),
  ('organization_office_address', '8 Mascap Road, Mascap, Rodriguez, Rizal, Philippines', FALSE, NOW()),
  ('organization_email', 'info@gothgchurchincorporated.com', FALSE, NOW()),
  ('organization_mobile_phone', '+63 916 336 0944', FALSE, NOW()),
  ('organization_whatsapp_number', '+63 916 336 0944', FALSE, NOW())
ON CONFLICT (key) DO UPDATE SET
  value = EXCLUDED.value,
  updated_at = NOW();

COMMIT;
