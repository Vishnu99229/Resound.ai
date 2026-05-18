ALTER TABLE connections ENABLE ROW LEVEL SECURITY;

CREATE POLICY connections_isolation ON connections
  USING (org_id = current_org_id());
