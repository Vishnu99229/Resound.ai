-- Cursor pagination and search indexes
CREATE INDEX IF NOT EXISTS contacts_org_cursor_idx ON contacts (org_id, updated_at DESC, id ASC);
CREATE INDEX IF NOT EXISTS contacts_org_email_idx ON contacts (org_id, primary_email);
CREATE INDEX IF NOT EXISTS contacts_org_phone_idx ON contacts (org_id, phone);

-- Campaign lookups
CREATE INDEX IF NOT EXISTS campaign_contacts_campaign_idx ON campaign_contacts (campaign_id, status);
CREATE INDEX IF NOT EXISTS messages_campaign_idx ON messages (campaign_id, status);

-- Validation cache
CREATE INDEX IF NOT EXISTS email_validations_org_email_idx ON email_validations (org_id, email);

-- Identity lookups
CREATE INDEX IF NOT EXISTS contact_identities_connection_idx ON contact_identities (connection_id, external_id);

-- Campaign list by org
CREATE INDEX IF NOT EXISTS campaigns_org_idx ON campaigns (org_id, created_at DESC);
