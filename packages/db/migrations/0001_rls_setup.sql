-- Session variable accessor
CREATE OR REPLACE FUNCTION current_org_id() RETURNS uuid AS $$
  SELECT NULLIF(current_setting('app.current_org_id', true), '')::uuid;
$$ LANGUAGE sql STABLE;

-- RLS on organization_members (tenant-scoped via org_id)
ALTER TABLE organization_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY org_members_isolation ON organization_members
  USING (org_id = current_org_id());

-- organizations and users themselves are NOT tenant-scoped in this model;
-- access to them is controlled by membership joins in application code.
-- Every NEW tenant-scoped table from Phase 1 onward MUST follow the pattern:
--   1. Include `org_id uuid not null references organizations(id) on delete cascade`
--   2. Enable RLS
--   3. Add an isolation policy using current_org_id()
