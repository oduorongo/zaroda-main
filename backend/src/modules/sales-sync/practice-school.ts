// ============================================================
// ZARODA SALES TEAMS — practice schools
// The ZARODA POS asks for one practice school per sales team, so members can show schools around a school that
// already has classes, learners, fees and payments. Called server to server with the sales sync key
// (x-sales-sync-key = SALES_SYNC_KEY). A practice school (tenants.practice_team_id set) is free until 2099,
// on the Pro plan, never reported to the POS as a real school and earns no commission. Made-up guardians get no
// phone numbers or emails, so no text or email can reach a real person.
// ============================================================
import { Body, Controller, ForbiddenException, Headers, HttpCode, Injectable, NotFoundException, Post } from '@nestjs/common';
import { DataSource } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { timingSafeEqual } from 'crypto';
import { generateTempPassword } from '../../common/security';
import { FinanceController } from '../stubs.module';

const EMAIL_DOMAIN = 'training.zarodasolutions.app';
const YEAR = '2025/2026';
const TERM = 'term_3';
const FREE_UNTIL = '2099-12-31T09:00:00Z';

const STREAMS = [
  { grade: 'grade_4', name: 'Grade 4 East', teacher: 'Mr. Otieno' },
  { grade: 'grade_4', name: 'Grade 4 West', teacher: 'Mrs. Wanjiru' },
  { grade: 'grade_7', name: 'Grade 7 East', teacher: 'Mr. Kiprono' },
];

const LEARNERS: [string, string, 'male' | 'female', string][] = [
  ['Brian', 'Ochieng', 'male', 'Mary Ochieng'], ['Faith', 'Akinyi', 'female', 'John Odhiambo'], ['Kevin', 'Mutua', 'male', 'Agnes Mutua'],
  ['Mercy', 'Wambui', 'female', 'Peter Kamau'], ['Dennis', 'Kiptoo', 'male', 'Ruth Chebet'], ['Sharon', 'Atieno', 'female', 'Paul Owino'],
  ['Ian', 'Omondi', 'male', 'Lilian Omondi'], ['Joy', 'Nyambura', 'female', 'James Njoroge'], ['Victor', 'Otieno', 'male', 'Grace Otieno'],
  ['Cynthia', 'Achieng', 'female', 'George Ouma'], ['Collins', 'Kibet', 'male', 'Esther Jepkosgei'], ['Esther', 'Moraa', 'female', 'Daniel Nyakundi'],
  ['Felix', 'Onyango', 'male', 'Rose Onyango'], ['Linet', 'Awino', 'female', 'Samuel Okoth'], ['Alex', 'Mwangi', 'male', 'Jane Mwangi'],
  ['Purity', 'Chepkemoi', 'female', 'David Rotich'], ['Samuel', 'Odera', 'male', 'Beatrice Odera'], ['Gloria', 'Adhiambo', 'female', 'Michael Oloo'],
  ['Elvis', 'Wekesa', 'male', 'Caroline Wekesa'], ['Mitchelle', 'Anyango', 'female', 'Joseph Ogola'], ['Hillary', 'Koech', 'male', 'Nancy Koech'],
  ['Tracy', 'Nekesa', 'female', 'Patrick Simiyu'], ['Moses', 'Oduor', 'male', 'Lucy Oduor'], ['Diana', 'Kerubo', 'female', 'Stephen Mogaka'],
];

// Term 3 fees per grade: [name, amount, priority].
const FEES: Record<string, [string, number, number][]> = {
  grade_4: [['Tuition', 9000, 10], ['Lunch', 4500, 20], ['Activity', 1000, 30]],
  grade_7: [['Tuition', 12000, 10], ['Lunch', 4500, 20], ['Activity', 1500, 30]],
};

const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString().slice(0, 10);
const pick = <T>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)];
const cleanKey = (v: string) => (v || '').trim().replace(/^["']+|["']+$/g, '').trim();

export const practiceEmail = (teamId: string) => `school.${String(teamId).replace(/-/g, '').slice(0, 6).toLowerCase()}@${EMAIL_DOMAIN}`;

@Injectable()
export class PracticeSchoolService {
  constructor(private readonly ds: DataSource, private readonly finance: FinanceController) {}

  private async find(teamId: string) {
    const rows = await this.ds.query(
      `SELECT t.id::text AS "schoolId", t.name, u.email
         FROM tenants t LEFT JOIN users u ON u.tenant_id::text = t.id::text AND u.role = 'hoi'
        WHERE t.practice_team_id = $1 ORDER BY u.created_at LIMIT 1`,
      [teamId],
    );
    return rows[0] as { schoolId: string; name: string; email: string } | undefined;
  }

  async get(teamId: string, teamName: string, create: boolean) {
    const found = await this.find(teamId);
    if (found || !create) return found ?? null;
    return this.create(teamId, teamName);
  }

  async resetPassword(teamId: string) {
    const found = await this.find(teamId);
    if (!found) throw new NotFoundException('This team has no practice school yet');
    const password = generateTempPassword();
    await this.ds.query(
      `UPDATE users SET password_hash = $2, must_change_password = false, token_version = COALESCE(token_version, 0) + 1, updated_at = NOW()
        WHERE tenant_id::text = $1 AND role = 'hoi'`,
      [found.schoolId, await bcrypt.hash(password, 12)],
    );
    return { ...found, password };
  }

  private async create(teamId: string, teamName: string) {
    const password = generateTempPassword();
    const passwordHash = await bcrypt.hash(password, 12);
    const email = practiceEmail(teamId);
    const name = `Uriri Hills Academy (Practice - ${String(teamName || 'Team').slice(0, 80)})`;

    // One school per team even if two requests arrive together: the lock holds until this transaction ends.
    const made = await this.ds.transaction(async (m) => {
      await m.query(`SELECT pg_advisory_xact_lock(hashtext($1))`, [`practice-school:${teamId}`]);
      const again = await m.query(`SELECT id::text AS id FROM tenants WHERE practice_team_id = $1 LIMIT 1`, [teamId]);
      if (again.length) return null;
      const [tenant] = await m.query(
        `INSERT INTO tenants (name, county, sub_county, status, subscription_tier, plan_tier, trial_ends_at, school_levels, ownership, account_type, practice_team_id, created_at, updated_at)
         VALUES ($1, 'Migori', 'Uriri', 'trial', 'trial', 'pro', $2, '{primary_js}', 'private', 'school', $3, NOW(), NOW()) RETURNING id::text AS id`,
        [name, FREE_UNTIL, teamId],
      );
      const [school] = await m.query(
        `INSERT INTO schools (name, tenant_id, county, sub_county, principal_name, created_at) VALUES ($1, $2, 'Migori', 'Uriri', 'Mrs. Mary Adhiambo', NOW()) RETURNING id::text AS id`,
        [name, tenant.id],
      );
      const [user] = await m.query(
        `INSERT INTO users (email, password_hash, first_name, last_name, role, tenant_id, school_id, is_active, email_verified, must_change_password, created_at, updated_at)
         VALUES ($1, $2, 'Mary', 'Adhiambo', 'hoi', $3, $4, true, true, false, NOW(), NOW()) RETURNING id::text AS id`,
        [email, passwordHash, tenant.id, school.id],
      );
      return { tenantId: tenant.id as string, schoolId: school.id as string, userId: user.id as string };
    });
    if (!made) return { ...(await this.find(teamId))!, password: undefined };

    await this.seed(made);
    return { schoolId: made.tenantId, name, email, password };
  }

  /** Classes, learners, term 3 fees and payments, saved the way the school's own screens save them. */
  private async seed(t: { tenantId: string; schoolId: string; userId: string }) {
    const req = { user: { id: t.userId, tenantId: t.tenantId, schoolId: t.schoolId, role: 'hoi', email: '' } };
    for (const [grade, fees] of Object.entries(FEES)) {
      for (const [fee, amount, priority] of fees) {
        await this.finance.createFeeStructure(req, { name: fee, gradeLevels: [grade], term: TERM, academicYear: YEAR, category: fee === 'Tuition' ? 'tuition' : 'other', amount, priority });
      }
    }
    const short = t.tenantId.replace(/-/g, '').slice(0, 6).toUpperCase();
    let n = 0;
    for (const [i, s] of STREAMS.entries()) {
      const kids = LEARNERS.slice(i * 8, i * 8 + 8);
      const [stream] = await this.ds.query(
        `INSERT INTO streams (name, tenant_id, school_id, grade_level, class_teacher_name, learners_count, academic_year, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, NOW()) RETURNING id::text AS id`,
        [s.name, t.tenantId, t.schoolId, s.grade, s.teacher, kids.length, YEAR],
      );
      const due = FEES[s.grade].reduce((sum, f) => sum + f[1], 0);
      for (const [first, last, gender, guardian] of kids) {
        n++;
        const admissionNumber = `PR-${short}-${String(n).padStart(3, '0')}`;
        const [learner] = await this.ds.query(
          `INSERT INTO learners (tenant_id, school_id, first_name, last_name, admission_number, stream_id, grade_level, academic_year, gender, guardian_name, guardian_relation, admission_date, status, is_active, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'Parent', $11, 'active', true, NOW()) RETURNING id::text AS id`,
          [t.tenantId, t.schoolId, first, last, admissionNumber, stream.id, s.grade, YEAR, gender, guardian, daysAgo(400 + n * 7)],
        );
        // Most families paid something this term: some in full, some part, a few nothing yet.
        const share = n % 5 === 0 ? 0 : n % 3 === 0 ? 1 : pick([0.4, 0.5, 0.6, 0.75]);
        if (!share) continue;
        const instalments = share === 1 ? [0.6, 0.4] : [1];
        for (const [k, part] of instalments.entries()) {
          const amount = Math.round((due * share * part) / 50) * 50;
          const method = pick(['mpesa', 'mpesa', 'cash', 'bank']);
          await this.finance.createAndAllocatePayment(t.tenantId, t.schoolId, {
            learnerId: learner.id, learnerName: `${first} ${last}`, admissionNumber, amount, method,
            reference: method === 'mpesa' ? `PRC${short}${n}${k}` : method === 'bank' ? `SLIP-${n}${k}` : null,
            term: TERM, academicYear: YEAR, paidOn: daysAgo(k === 0 ? 75 - n : 30 - n),
          }, t.userId, 'Mary Adhiambo');
        }
      }
    }
  }
}

@Controller('sales-sync')
export class PracticeSchoolController {
  constructor(private readonly practice: PracticeSchoolService) {}

  private check(given: string | undefined) {
    const key = cleanKey(process.env.SALES_SYNC_KEY || '');
    const got = Buffer.from(cleanKey(given || ''));
    if (key.length < 24 || got.length !== key.length || !timingSafeEqual(got, Buffer.from(key))) throw new ForbiddenException('Wrong sales sync key');
  }

  private teamId(v: unknown) {
    const id = String(v ?? '').trim();
    if (!/^[0-9a-f-]{8,64}$/i.test(id)) throw new ForbiddenException('A team id is needed');
    return id;
  }

  /** The team's practice school (null when it has none); with create, makes it first. A new password is returned only when made. */
  @Post('practice-school')
  @HttpCode(200)
  async get(@Headers('x-sales-sync-key') key: string, @Body() body: { teamId: string; teamName?: string; create?: boolean }) {
    this.check(key);
    return { school: await this.practice.get(this.teamId(body?.teamId), String(body?.teamName ?? ''), body?.create === true) };
  }

  @Post('practice-school/reset-password')
  @HttpCode(200)
  async reset(@Headers('x-sales-sync-key') key: string, @Body() body: { teamId: string }) {
    this.check(key);
    return this.practice.resetPassword(this.teamId(body?.teamId));
  }
}
