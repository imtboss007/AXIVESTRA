-- AXIVESTRA Capital Intelligence (Phases 4–6).
-- Additive record-type enablement only. Existing collections, rows and RLS policies remain intact.
-- No hosted migration is applied by this commit.

alter table public.company_records
  drop constraint if exists company_records_record_type_check;
alter table public.company_records
  add constraint company_records_record_type_check
  check (record_type in (
    'property','contact','document_metadata','task','financial','risk',
    'approval','whatsapp_group','audit_event','settings','capital_intelligence'
  ));

alter table public.personal_records
  drop constraint if exists personal_records_record_type_check;
alter table public.personal_records
  add constraint personal_records_record_type_check
  check (record_type in (
    'property','contact','document_metadata','task','financial','risk',
    'approval','whatsapp_group','audit_event','settings','capital_intelligence'
  ));

comment on constraint company_records_record_type_check on public.company_records
  is 'Allows the additive AXIVESTRA capital_intelligence collection under existing company-member RLS and role policies.';
comment on constraint personal_records_record_type_check on public.personal_records
  is 'Allows the additive AXIVESTRA capital_intelligence collection under existing auth.uid() RLS.';
