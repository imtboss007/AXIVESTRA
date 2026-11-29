-- Defense-in-depth correction: correlate the candidate's company to the profile
-- using the outer row explicitly. Never rely on an unqualified policy column.
DROP POLICY IF EXISTS discovery_candidates_editor_write ON api.discovery_search_candidates;
CREATE POLICY discovery_candidates_editor_write
ON api.discovery_search_candidates
FOR INSERT TO authenticated
WITH CHECK (
  api.has_company_role(company_id, ARRAY['owner','admin','manager','staff'])
  AND EXISTS (
    SELECT 1
    FROM api.discovery_profiles p
    WHERE p.id = discovery_search_candidates.profile_id
      AND p.company_id = discovery_search_candidates.company_id
  )
);
