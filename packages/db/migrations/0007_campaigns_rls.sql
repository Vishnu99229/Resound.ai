ALTER TABLE campaigns ENABLE ROW LEVEL SECURITY;

CREATE POLICY campaigns_isolation ON campaigns
  USING (org_id = current_org_id());

ALTER TABLE email_validations ENABLE ROW LEVEL SECURITY;

CREATE POLICY email_validations_isolation ON email_validations
  USING (org_id = current_org_id());

ALTER TABLE campaign_contacts ENABLE ROW LEVEL SECURITY;

CREATE POLICY campaign_contacts_isolation ON campaign_contacts
  USING (
    campaign_id IN (
      SELECT id FROM campaigns WHERE org_id = current_org_id()
    )
  );

ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY messages_isolation ON messages
  USING (
    campaign_id IN (
      SELECT id FROM campaigns WHERE org_id = current_org_id()
    )
  );
