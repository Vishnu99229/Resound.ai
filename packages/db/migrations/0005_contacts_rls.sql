ALTER TABLE contacts ENABLE ROW LEVEL SECURITY;

CREATE POLICY contacts_isolation ON contacts
  USING (org_id = current_org_id());

ALTER TABLE companies ENABLE ROW LEVEL SECURITY;

CREATE POLICY companies_isolation ON companies
  USING (org_id = current_org_id());

ALTER TABLE contact_identities ENABLE ROW LEVEL SECURITY;

CREATE POLICY contact_identities_isolation ON contact_identities
  USING (contact_id IN (SELECT id FROM contacts WHERE org_id = current_org_id()));

ALTER TABLE contact_activities ENABLE ROW LEVEL SECURITY;

CREATE POLICY contact_activities_isolation ON contact_activities
  USING (contact_id IN (SELECT id FROM contacts WHERE org_id = current_org_id()));
