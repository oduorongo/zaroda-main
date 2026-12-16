// ─────────────────────────────────────────────────────────────
// SCHOOL BACKUP — one ZIP of the school's own records, for the head teacher to keep on
// their own computer or phone. Readable Excel-friendly sheets on top, then one CSV per
// table under full-data/. Only this school's rows; passwords, keys and tokens never
// leave the database. Every download lands in the access trail (school.exported).
// ─────────────────────────────────────────────────────────────
import {
  Module, Injectable, Controller, Get, UseGuards, Request, Res, ForbiddenException,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { SchoolOnly } from '../../common/decorators/access.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { buildZip } from '../../common/zip';

const BACKUP_ROLES = ['tenant_owner', 'school_admin', 'hoi'];

// The school's own records, grouped into folders. System tables (sign-in tokens, message
// queues, ZARODA billing, sales teams, the access trail itself) and private counselling
// notes and message threads are left out on purpose.
const TABLES: Record<string, string[]> = {
  school: ['schools', 'school_terms', 'financial_years', 'streams', 'users', 'learners', 'learner_subjects',
    'stream_subjects', 'subject_allocations', 'teacher_allocations', 'teacher_stream_subjects', 'learner_promotions'],
  academic: ['exams', 'exam_papers', 'exam_results', 'assessment_results', 'assessment_scores', 'assessment_comments',
    'summative_scores', 'competency_assessments', 'cats', 'cat_questions', 'cat_results', 'cat_scores', 'cat_reflections',
    'report_cards', 'report_card_subjects', 'kjsea_results', 'learner_progress_records', 'learner_progress_entries',
    'senior_selection_forms', 'timetable_periods', 'timetable_slots', 'attendance', 'attendance_sessions', 'attendance_records'],
  teaching: ['schemes_of_work', 'scheme_weeks', 'lesson_plans', 'lesson_notes', 'records_of_work', 'qualification_registers'],
  finance: ['fee_structures', 'fee_items', 'learner_fee_accounts', 'fee_payments', 'payments', 'invoices', 'school_invoices',
    'mpesa_transactions', 'scholarships', 'learner_scholarships', 'expense_categories', 'expenses', 'budgets',
    'cashbook_entries', 'government_fund_receipts', 'government_fund_expenditures', 'payroll_periods', 'staff_payroll'],
  'school-life': ['library_categories', 'library_books', 'library_copies', 'library_loans', 'library_reservations',
    'incident_categories', 'incidents', 'discipline_actions', 'discipline_appeals', 'behaviour_records',
    'guidance_programmes', 'talent_reports', 'internal_competitions', 'internal_fixtures', 'athlete_profiles'],
  communication: ['announcements', 'message_campaigns', 'message_templates'],
};

// Readable sheets: names and classes instead of internal ids.
const READABLE: { file: string; sql: string }[] = [
  { file: '1 Learners.csv', sql: `
    SELECT l.admission_number AS "Admission no", l.upi_number AS "UPI", l.first_name AS "First name",
           COALESCE(l.middle_name, l.other_names) AS "Middle name", l.last_name AS "Last name", l.gender AS "Gender",
           l.grade_level AS "Grade", s.name AS "Class", l.status AS "Status", l.date_of_birth AS "Date of birth",
           l.admission_date AS "Admission date", l.is_boarder AS "Boarder", l.guardian_name AS "Guardian",
           l.guardian_relation AS "Relation", l.guardian_phone AS "Guardian phone", l.guardian_email AS "Guardian email"
      FROM learners l LEFT JOIN streams s ON s.id = l.stream_id
     WHERE l.tenant_id::text = $1 AND l.deleted_at IS NULL
     ORDER BY s.name NULLS LAST, l.last_name, l.first_name` },
  { file: '2 Staff.csv', sql: `
    SELECT first_name AS "First name", last_name AS "Last name", role AS "Role", email AS "Email", phone AS "Phone",
           tsc_number AS "TSC no", stream_name AS "Class", subjects AS "Subjects", status AS "Status"
      FROM users
     WHERE tenant_id::text = $1 AND deleted_at IS NULL AND role NOT IN ('parent', 'learner', 'super_admin')
     ORDER BY role, last_name, first_name` },
  { file: '3 Marks.csv', sql: `
    SELECT l.admission_number AS "Admission no", l.first_name || ' ' || l.last_name AS "Learner", s.name AS "Class",
           ar.school_year AS "Year", ar.term AS "Term", ar.exam_type AS "Exam", ar.subject AS "Subject",
           ar.paper AS "Paper", ar.raw_score AS "Score", ar.max_score AS "Out of", ar.percent AS "Percent",
           ar.level AS "Level", ar.teacher_comment AS "Teacher comment"
      FROM assessment_results ar
      JOIN learners l ON l.id = ar.learner_id
      LEFT JOIN streams s ON s.id = ar.stream_id
     WHERE ar.tenant_id::text = $1
     ORDER BY ar.school_year DESC NULLS LAST, ar.term, s.name, l.last_name, ar.subject` },
  { file: '4 Fee balances.csv', sql: `
    SELECT l.admission_number AS "Admission no", l.first_name || ' ' || l.last_name AS "Learner",
           a.academic_year AS "Year", a.term AS "Term", a.total_billed AS "Billed", a.discounts AS "Discounts",
           a.scholarship_credit AS "Scholarship", a.net_payable AS "Net payable", a.total_paid AS "Paid",
           a.balance_due AS "Balance", a.status AS "Status"
      FROM learner_fee_accounts a JOIN learners l ON l.id = a.learner_id
     WHERE a.tenant_id::text = $1
     ORDER BY a.academic_year DESC, a.term DESC, l.last_name` },
  { file: '5 Fee payments.csv', sql: `
    SELECT p.receipt_number AS "Receipt", p.payment_date AS "Date", l.admission_number AS "Admission no",
           l.first_name || ' ' || l.last_name AS "Learner", p.amount AS "Amount", p.payment_method AS "Method",
           COALESCE(p.mpesa_ref, p.bank_ref, p.cheque_number) AS "Reference", p.academic_year AS "Year",
           p.term AS "Term", p.reversed AS "Reversed", p.narration AS "Narration"
      FROM fee_payments p JOIN learners l ON l.id = p.learner_id
     WHERE p.tenant_id::text = $1
     ORDER BY p.payment_date DESC` },
];

const SECRET = /password|secret|token|api_?key|passkey|consumer_key|private_key|mfa|otp|hash|(^|_)pin($|_)/i;
const isSecret = (k: string) => SECRET.test(k) && k !== 'token_version';

function scrub(v: any): any {
  if (Array.isArray(v)) return v.map(scrub);
  if (v && typeof v === 'object' && !(v instanceof Date)) {
    const out: any = {};
    for (const [k, x] of Object.entries(v)) if (!isSecret(k)) out[k] = scrub(x);
    return out;
  }
  return v;
}

function cell(v: any): string {
  if (v === null || v === undefined) return '';
  let s = v instanceof Date ? v.toISOString() : typeof v === 'object' ? JSON.stringify(scrub(v)) : String(v);
  // Stop spreadsheet formulas from running when a typed value starts with = + - @ (numbers are fine).
  if (/^[=+\-@]/.test(s) && isNaN(Number(s))) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function toCsv(rows: any[], columns?: string[]): string {
  const cols = columns || (rows[0] ? Object.keys(rows[0]) : []);
  const lines = [cols.map(cell).join(',')];
  for (const r of rows) lines.push(cols.map(c => cell(r[c])).join(','));
  return '﻿' + lines.join('\r\n') + '\r\n';
}

@Injectable()
export class BackupService {
  constructor(@InjectDataSource() private ds: DataSource) {}

  async build(tenantId: string) {
    const files: { name: string; data: string }[] = [];
    const notes: string[] = [];
    let records = 0;

    const [school] = await this.ds.query(
      `SELECT name FROM schools WHERE tenant_id::text = $1 ORDER BY created_at LIMIT 1`, [tenantId],
    ).catch(() => []);

    for (const r of READABLE) {
      try {
        const rows = await this.ds.query(r.sql, [tenantId]);
        files.push({ name: r.file, data: toCsv(rows) });
      } catch (e: any) {
        notes.push(`${r.file} could not be made (${e.message}); the same records are in full-data/.`);
      }
    }

    const cols: { table_name: string; column_name: string }[] = await this.ds.query(
      `SELECT table_name, column_name FROM information_schema.columns
        WHERE table_schema = current_schema() AND table_name = ANY($1) ORDER BY table_name, ordinal_position`,
      [Object.values(TABLES).flat()],
    );
    const byTable = new Map<string, string[]>();
    for (const c of cols) byTable.set(c.table_name, [...(byTable.get(c.table_name) || []), c.column_name]);

    for (const [folder, tables] of Object.entries(TABLES)) {
      for (const t of tables) {
        const all = byTable.get(t);
        if (!all?.includes('tenant_id')) continue;
        const keep = all.filter(c => !isSecret(c) && !(t === 'users' && c === 'settings'));
        try {
          const rows = await this.ds.query(
            `SELECT ${keep.map(c => `"${c}"`).join(', ')} FROM "${t}" WHERE tenant_id::text = $1`, [tenantId],
          );
          records += rows.length;
          files.push({ name: `full-data/${folder}/${t}.csv`, data: toCsv(rows, keep) });
        } catch (e: any) {
          notes.push(`full-data/${folder}/${t}.csv could not be made (${e.message}).`);
        }
      }
    }

    const when = new Date().toLocaleString('en-KE', { timeZone: 'Africa/Nairobi' });
    files.unshift({ name: 'READ ME.txt', data: [
      `ZARODA School backup - ${school?.name || 'your school'}`,
      `Made: ${when} (Nairobi time)`,
      '',
      'The numbered files are easy-to-read lists that open in Excel: learners, staff, marks, fee balances and payments.',
      'The full-data folder has every record of your school, one file per table, as it is stored in ZARODA School.',
      'Passwords, keys and sign-in tokens are never included.',
      '',
      'This file holds personal data about learners, parents and staff (Kenya Data Protection Act, 2019).',
      'Keep it on a device with a password, do not share it on WhatsApp or email, and delete old copies you no longer need.',
      ...(notes.length ? ['', 'Notes:', ...notes] : []),
      '',
    ].join('\r\n') });

    const slug = (school?.name || 'school').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase();
    return { zip: buildZip(files), filename: `zaroda-backup-${slug}-${new Date().toISOString().slice(0, 10)}.zip`, records };
  }

  async lastBackup(tenantId: string) {
    const [row] = await this.ds.query(
      `SELECT a.created_at AS "at", u.first_name || ' ' || u.last_name AS "by"
         FROM audit_logs a LEFT JOIN users u ON u.id = a.user_id
        WHERE a.tenant_id::text = $1 AND a.action = 'school.exported'
        ORDER BY a.created_at DESC LIMIT 1`, [tenantId],
    ).catch(() => []);
    return { last: row || null };
  }

  async log(req: any, records: number) {
    const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket?.remoteAddress || null;
    await this.ds.query(
      `INSERT INTO audit_logs (tenant_id, user_id, action, entity_type, record_count, route, ip_address, user_agent)
       VALUES ($1, $2, 'school.exported', 'schools', $3, 'GET /backup/school', $4, $5)`,
      [req.user.tenantId, req.user.id || null, records, ip, req.headers['user-agent']?.slice(0, 500) || null],
    );
  }
}

@Controller('backup')
@SchoolOnly()
@UseGuards(JwtAuthGuard, RolesGuard)
export class BackupController {
  constructor(private svc: BackupService) {}

  @Get('school/last')
  @Roles(...BACKUP_ROLES)
  last(@Request() req: any) {
    return this.svc.lastBackup(req.user.tenantId);
  }

  @Get('school')
  @Roles(...BACKUP_ROLES)
  async download(@Request() req: any, @Res() res: any) {
    // RolesGuard lets the Director of Studies through wherever head teachers may go, except
    // finance; a backup holds the fee books, so DOS is refused here.
    if (!BACKUP_ROLES.includes(req.user.role)) throw new ForbiddenException('Only the head teacher or school admin can download a backup.');
    const { zip, filename, records } = await this.svc.build(req.user.tenantId);
    // The download is recorded before it is sent: no record, no file.
    await this.svc.log(req, records);
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Cache-Control', 'no-store');
    res.send(zip);
  }
}

@Module({
  controllers: [BackupController],
  providers:   [BackupService],
})
export class BackupModule {}
