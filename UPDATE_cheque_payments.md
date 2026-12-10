# Subscription payments by cheque

Schools can now pay the ZARODA SCHOOL subscription by cheque as well as M-Pesa.

- **School:** the Subscription page has a "Paying by cheque?" card: make it payable to **ZARODA SOLUTIONS** for the total of the
  streams it pays for, with the school's name (and invoice number) on the back. A cheque waiting to clear is shown there, and
  payment history shows cheques as awaiting clearance, cleared or bounced (with the bank's reason). Invoice emails and invoices
  mention the cheque option.
- **ZARODA (owner > Subscription Billing):** **Record a cheque** when it arrives: choose the school, tick the streams (and Pro plan)
  it pays for, and enter the cheque number, bank, date and amount. The amount must equal the price of what is ticked, and the same
  cheque cannot be recorded twice for a school. Then mark it **Cleared** (each stream gets its year, by the same rules as
  M-Pesa; receipt numbered and emailed, showing the cheque) or **Bounced** (with the bank's reason; covers nothing; the school
  is emailed).
- No hold while a cheque clears: until it is marked cleared, the school's streams follow the normal grace and read-only dates.
- Every record, clear and bounce is written to `audit_logs` (`subscription.cheque_recorded/cleared/bounced`).
- Database: new columns on `subscription_payments` (`method`, `cheque_number`, `cheque_bank`, `cheque_date`, `bounce_reason`,
  `recorded_by`, `settled_by`), added automatically on first use like the other billing columns. No manual step.
