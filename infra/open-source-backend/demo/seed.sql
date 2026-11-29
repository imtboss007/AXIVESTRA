-- OPTIONAL disposable fixtures for local E2E tests only.
-- Synthetic lender/customer data. Never run against hosted or production databases.
BEGIN;
INSERT INTO private.app_users (id, keycloak_subject, email, display_name) VALUES
 ('11111111-1111-4111-8111-111111111111','11111111-1111-4111-8111-111111111111','lender.demo@example.invalid','Demo Lender'),
 ('22222222-2222-4222-8222-222222222222','22222222-2222-4222-8222-222222222222','customer.demo@example.invalid','Demo Customer')
ON CONFLICT (id) DO NOTHING;
INSERT INTO api.companies (id,name,created_by) VALUES
 ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','DEMO ONLY — Lender Workspace','11111111-1111-4111-8111-111111111111'),
 ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','DEMO ONLY — Customer Workspace','22222222-2222-4222-8222-222222222222')
ON CONFLICT (id) DO NOTHING;
INSERT INTO api.company_memberships (company_id,user_id,role,created_by,updated_by) VALUES
 ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','11111111-1111-4111-8111-111111111111','owner','11111111-1111-4111-8111-111111111111','11111111-1111-4111-8111-111111111111'),
 ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','22222222-2222-4222-8222-222222222222','owner','22222222-2222-4222-8222-222222222222','22222222-2222-4222-8222-222222222222')
ON CONFLICT (company_id,user_id) DO NOTHING;
INSERT INTO api.company_records (company_id,record_type,record_key,payload,created_by,updated_by) VALUES
 ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','property','SYNTHETIC-LENDER-001','{"demo":true,"label":"Synthetic lender-side asset record — no real person or property"}','11111111-1111-4111-8111-111111111111','11111111-1111-4111-8111-111111111111'),
 ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','contact','SYNTHETIC-CUSTOMER-001','{"demo":true,"label":"Synthetic customer-side intake record — no real person or contact"}','22222222-2222-4222-8222-222222222222','22222222-2222-4222-8222-222222222222')
ON CONFLICT (company_id,record_type,record_key) DO NOTHING;
INSERT INTO api.discovery_profiles (id,company_id,workspace_key,discovery_mode,name,criteria,enabled) VALUES
 ('cccccccc-cccc-4ccc-8ccc-cccccccccccc','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','demo_lender','LENDER','DEMO ONLY — LENDER profile','{"synthetic":true,"purpose":"isolation test"}',true),
 ('dddddddd-dddd-4ddd-8ddd-dddddddddddd','bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','demo_customer','CUSTOMER','DEMO ONLY — CUSTOMER profile','{"synthetic":true,"purpose":"isolation test"}',true)
ON CONFLICT (id) DO NOTHING;
INSERT INTO api.discovery_search_candidates (company_id,profile_id,canonical_url,title,snippet,verification_status,fetch_eligible) VALUES
 ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','cccccccc-cccc-4ccc-8ccc-cccccccccccc','https://example.invalid/demo-lender-candidate','Synthetic lender candidate','No real-world source or person.','unverified_candidate',false),
 ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','dddddddd-dddd-4ddd-8ddd-dddddddddddd','https://example.invalid/demo-customer-candidate','Synthetic customer candidate','No real-world source or person.','unverified_candidate',false)
ON CONFLICT (company_id,profile_id,canonical_url) DO NOTHING;
COMMIT;
