-- ============================================================
-- ZARODA SALES TEAMS — practice schools
-- Each sales team on the ZARODA POS gets one practice school (sample classes, learners, fees and payments) to
-- show schools around. practice_team_id is the POS team's id; a school with one is never billed, never
-- reported to the POS as a real school, and earns no commission. Idempotent.
-- ============================================================

ALTER TABLE tenants ADD COLUMN IF NOT EXISTS practice_team_id TEXT;
CREATE INDEX IF NOT EXISTS tenants_practice_team_id_idx ON tenants (practice_team_id) WHERE practice_team_id IS NOT NULL;
