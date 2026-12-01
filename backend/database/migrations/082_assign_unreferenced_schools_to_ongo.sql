-- ============================================================
-- ZARODA SALES TEAMS — every school with no ZARODA team member yet goes to ODWUOR ONGO (leader, TEAM ONGO)
-- One-off, chosen by the owner on 2026-12-01: these schools are credited to him and he earns the team's share of
-- their first-year payments, as for a school he signed up himself. Individual (teacher) accounts are left out.
-- The half-hourly sales sync then sends them to the POS. Runs once (tracked in _migrations).
-- ============================================================

UPDATE tenants
   SET sales_agent_ref = '04140e75-78f8-4610-b1d0-7bd21ae236b3'
 WHERE sales_agent_ref IS NULL
   AND COALESCE(account_type, 'school') <> 'individual';
