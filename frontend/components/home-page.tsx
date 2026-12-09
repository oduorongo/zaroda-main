// components/home-page.tsx — Public marketing homepage (feature showcase)
'use client';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import {
  BookOpen, DollarSign, MessageSquare, FileText, Library,
  Trophy, Scale, Zap, Sparkles, ShieldCheck, MapPin,
  ArrowRight, Check, Phone, PlayCircle, Quote, Star, GraduationCap,
  Receipt, Smartphone, Landmark, Wallet, ListChecks, Users,
} from 'lucide-react';
import { useAuth, homePathForRole } from '@/lib/hooks/useAuth';
import apiClient from '@/lib/api/client';

const MODULES = [
  { icon: BookOpen,      title: 'Academic Core',        desc: 'Teachers enter marks online — mark lists and CBC report cards generate automatically, with real-time analytics. Learners, streams, attendance, and the KICD-compliant timetable generator across all grade bands.', color: 'bg-[#1a2e5a]' },
  { icon: PlayCircle,    title: 'Rubric Learning Videos', desc: 'Selected CBC sub-strands in the digital assessment books link to matching learning videos — accessed from the assessment books themselves — giving teachers and learners targeted teaching and learning materials.', color: 'bg-rose-600' },
  { icon: DollarSign,    title: 'Finance & Fees',       desc: 'Fee structures by vote head, invoices and receipts, M-Pesa collection with auto-reconciliation, a full cash book and ledger, expenses, and payroll with statutory deductions. See everything below.', color: 'bg-green-600' },
  { icon: Sparkles,      title: 'AI Professional Records', desc: 'Generate KICD-aligned Schemes of Work, Lesson Plans, and Lesson Notes in seconds, powered by ZARODA AI. HOI approval built in.', color: 'bg-purple-600' },
  { icon: MessageSquare, title: 'Communication',        desc: 'SMS via Africa\'s Talking, email, WhatsApp, and push notifications. Personalised bulk fee reminders to parents.', color: 'bg-blue-600' },
  { icon: Library,       title: 'Library',              desc: 'Full catalogue with borrowing, returns and late-return reminders.', color: 'bg-cyan-600' },
  { icon: Trophy,        title: 'Sports & Championships', desc: 'School teams, athlete profiles, and a bridge to ZARODA Sports for cross-school championships — free.', color: 'bg-amber-500' },
  { icon: Scale,         title: 'Discipline & Guidance', desc: 'Incident recording, confidential counselling, behaviour assessments, and QASO-ready reports.', color: 'bg-red-500' },
  { icon: Zap,           title: 'Easy Self-Onboarding', desc: 'No IT team needed — a class teacher can onboard a single stream and start enjoying the service in minutes. The rest of the school follows at its own pace.', color: 'bg-[#f5820a]' },
];

// Everything the Finance module does, grouped the way a bursar works.
// `pro` marks the one part that needs the Pro plan (see PLAN_FEATURES below).
const FINANCE_CAPABILITIES = [
  {
    icon: ListChecks, color: 'bg-green-600', title: 'Fee structures & vote heads',
    points: [
      'Set fees per grade: tuition, transport, boarding, meals and activity',
      'Put vote heads in payment-priority order, so each payment fills them in the order you choose',
      'Print the fee structure for parents or the board',
    ],
  },
  {
    icon: Receipt, color: 'bg-[#1a2e5a]', title: 'Invoices & fee statements',
    points: [
      'An invoice for every learner, or print a whole class at once',
      'Download all invoices shown as a single PDF',
      'Live totals: billed, collected, outstanding, fully paid and unpaid',
      'A fee statement for each learner showing their full account',
    ],
  },
  {
    icon: Wallet, color: 'bg-[#f5820a]', title: 'Recording payments & receipts',
    points: [
      'Record cash, M-Pesa and bank or cheque payments, by term or not term-specific',
      'Each payment is split across vote heads automatically, or adjust the split by hand',
      'Overpayments are kept as credit on the learner\'s account',
      'Numbered, printable receipts, plus edit or remove a payment with its history kept',
    ],
  },
  {
    icon: Smartphone, color: 'bg-emerald-600', title: 'M-Pesa collection',
    points: [
      'Send an M-Pesa prompt (STK push) straight to a parent\'s phone',
      'Connect your own paybill through Safaricom Daraja, or use Tuma',
      'Paybill payments are recorded automatically as parents pay',
      'Anything that can\'t be matched to a learner goes to an Unmatched list for you to assign',
      'An activity log of every M-Pesa transaction',
    ],
  },
  {
    icon: Landmark, color: 'bg-indigo-600', title: 'Accounting & reports',
    points: [
      'Analysed cash book: receipts and payments, cash versus bank, by vote head',
      'Vote head ledger: voted, spent and balance for each',
      'Trial balance, cash flow statement, and income & expenditure',
      'Financial years with opening balances, carried forward at year end',
      'One-click fix for payments that weren\'t applied to the right vote head',
    ],
  },
  {
    icon: FileText, color: 'bg-rose-600', title: 'Expenses',
    points: [
      'Record school spending by category',
      'Charge each expense to a vote head, so the ledger shows what\'s left in every vote head',
    ],
  },
  {
    icon: Users, color: 'bg-purple-600', title: 'Payroll', pro: true,
    points: [
      'Monthly payroll runs for every school-paid staff member',
      'PAYE, NSSF, SHA and Housing Levy calculated for you',
      'Staff loans and advances deducted automatically',
      'Remedial lesson pay included in the month\'s run',
      'Printable payslips, and an annual PAYE summary per staff member (P9-style)',
    ],
  },
  {
    icon: ShieldCheck, color: 'bg-amber-500', title: 'Access control & parents',
    points: [
      'Only the right people collect fees and see reports: HOI, bursar and accounts staff in public schools; owner and bursar in private schools',
      'Public schools can allow class teachers to collect fees for their own class only',
      'Private-school owners decide whether the HOI can view finance reports',
      'Parents see their child\'s fee balance and payments in the parent portal',
      'Email fee reminders to every parent with an outstanding balance',
    ],
  },
];

const PRICING = [
  { tier: 'Primary / Junior', grades: 'Grade 1–9', price: '2,400', per: 'per stream / year', highlight: false },
  { tier: 'Senior School',    grades: 'Grade 10–12', price: '3,360', per: 'per stream / year', highlight: true },
];

// Every school starts on Essential — full fee recording plus the rest of the
// core modules. Pro is one flat add-on per school (not per stream) that unlocks
// the deeper, admin-facing modules.
const PLAN_FEATURES = {
  essential: [
    'Fee structures, invoices, receipts & M-Pesa collection',
    'Accounting: cash book, vote head ledger, trial balance & expenses',
    'Academic: marks, report cards & mark lists',
    'Detailed school-wide analytics & reports',
    'Communication, Library, Sports & Discipline',
  ],
  proOnly: [
    'Payroll — PAYE, NSSF, SHA, Housing Levy, staff loans, payslips & P9-style summary',
    'HR — staff records, appraisals & recruitment',
    'Student Transport — routes, vehicles & fee billing',
  ],
};

const TRUST = [
  { icon: MapPin,      label: 'Built for Kenya', sub: 'All 47 counties' },
  { icon: BookOpen,    label: 'CBC / CBE aligned', sub: 'KICD curriculum' },
  { icon: ShieldCheck, label: 'Secure', sub: 'Per-school data isolation' },
];

export default function HomePage() {
  const { user } = useAuth();
  const [testimonials, setTestimonials] = useState<any[]>([]);
  // Lets a visitor manually drag/swipe through the auto-scrolling testimonial row —
  // pause the animation the moment they touch it so a manual scroll doesn't fight
  // the transform running on the same element every frame.
  const [marqueeHeld, setMarqueeHeld] = useState(false);
  useEffect(() => {
    apiClient.get('/public/testimonials').then(r => setTestimonials(Array.isArray(r.data) ? r.data : [])).catch(() => {});
  }, []);

  // The homepage is always the first page for everyone.
  // Logged-in users simply see a "Go to Dashboard" button in the nav.

  return (
    <div className="min-h-screen bg-white">
      {/* ───── Nav ───── */}
      <header className="sticky top-0 z-50 bg-white/90 backdrop-blur" style={{ borderBottom: '2px solid #d4af37' }}>
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img src="/zaroda-logo.png" alt="ZARODA" className="w-10 h-10 rounded-xl object-cover"/>
            <div>
              <div className="font-black text-[#1a2e5a] leading-none">ZARODA SCHOOL</div>
              <div className="text-[9px] text-[#f97316] font-black uppercase tracking-widest">Management System</div>
            </div>
          </div>
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#4a5278]">
            <a href="#features" className="hover:text-[#1a2e5a]">Features</a>
            <a href="#finance"  className="hover:text-[#1a2e5a]">Finance</a>
            <a href="#pricing"  className="hover:text-[#1a2e5a]">Pricing</a>
            <Link href="/retooling" className="hover:text-[#1a2e5a]">Retooling</Link>
            <a href="#contact"  className="hover:text-[#1a2e5a]">Contact</a>
          </nav>
          <div className="flex items-center gap-2">
            {user ? (
              <Link href={homePathForRole(user.role)} className="text-sm font-semibold bg-[#0f1c38] text-white px-4 py-2 rounded-lg hover:bg-[#1a2e5a]">Go to dashboard</Link>
            ) : (
              <>
                <Link href="/auth/login" className="text-sm font-semibold text-[#1a2e5a] px-3 py-2 hover:bg-[#f4f6fb] rounded-lg">Sign in</Link>
                <Link href="/auth/signup" className="hidden sm:inline-flex text-sm font-semibold bg-[#0f1c38] text-white px-4 py-2 rounded-lg hover:bg-[#1a2e5a]">Get started free</Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* ───── Hero ───── */}
      <section className="relative overflow-hidden bg-[#0f1c38] text-white">
        <div className="relative max-w-6xl mx-auto px-5 pt-12 pb-14 md:py-24 grid md:grid-cols-2 gap-10 md:gap-14 items-center">
          <div>
            <p className="text-[#d4af37] text-xs font-semibold uppercase tracking-[0.2em]">ZARODA School · Grade 1 to 12</p>
            <div className="w-12 h-px bg-[#d4af37] mt-4"/>
            <h1 className="font-serif text-[2.6rem] leading-[1.08] md:text-6xl font-semibold mt-5">
              Run your entire school from <em className="text-[#d4af37]">one platform</em>
            </h1>
            <p className="text-white/75 text-lg leading-relaxed mt-5 max-w-xl">
              Learners, CBC marks and report cards, fees with M-Pesa, AI professional records and parents, in one place.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 mt-8">
              <Link href="/auth/signup" className="inline-flex items-center justify-center gap-2 bg-[#d4af37] text-[#0f1c38] font-semibold px-7 py-3.5 rounded-lg hover:bg-[#f0d060] transition-colors">
                Get started free <ArrowRight size={18}/>
              </Link>
              <Link href="/auth/login" className="inline-flex items-center justify-center border border-white/30 font-semibold px-7 py-3.5 rounded-lg hover:bg-white/10 transition-colors">
                Sign in
              </Link>
            </div>
            <p className="text-white/60 text-sm mt-5">Your first term is free · No card needed · Made in Kenya</p>
          </div>
          <div className="relative">
            <div className="absolute -inset-2 md:-inset-3 border border-[#d4af37]/50 rounded-2xl"/>
            <img src="/hero-classroom.png" alt="A teacher and learners using ZARODA School" className="relative w-full aspect-[4/3] object-cover rounded-xl shadow-2xl"/>
          </div>
        </div>
        <div className="border-t border-white/10">
          <div className="max-w-6xl mx-auto px-5 py-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
            {TRUST.map(t => {
              const Icon = t.icon;
              return (
                <div key={t.label} className="flex items-center gap-3">
                  <Icon size={18} className="text-[#d4af37] shrink-0"/>
                  <div className="text-sm"><span className="font-semibold">{t.label}</span> <span className="text-white/55">· {t.sub}</span></div>
                </div>
              );
            })}
          </div>
        </div>
        <div className="h-1" style={{ background: 'linear-gradient(90deg, #b38b22, #f6e08a 35%, #d4af37 60%, #f5820a 80%, #ffb057 100%)' }}/>
      </section>

      {/* ───── Free for teachers ───── */}
      <section className="max-w-6xl mx-auto px-5 pt-16">
        <p className="text-[#f5820a] font-semibold text-xs uppercase tracking-[0.2em] text-center">Free for every teacher</p>
        <div className="grid md:grid-cols-2 gap-5 mt-6">
          <Link href="/auth/signup-individual" className="group block rounded-xl border border-[#e3e6ee] bg-white p-6 hover:border-[#d4af37] transition-colors">
            <Sparkles size={22} className="text-[#d4af37]"/>
            <h3 className="font-serif text-2xl font-semibold text-[#1a2e5a] mt-3">Professional records with ZARODA AI</h3>
            <p className="text-[#5d6577] mt-2">Schemes of work, lesson plans and notes in seconds. No school sign-up needed, and your first scheme is free.</p>
            <span className="inline-flex items-center gap-1 text-sm font-semibold text-[#1a2e5a] mt-4 group-hover:underline">Make my records <ArrowRight size={15}/></span>
          </Link>
          <Link href="/retooling" className="group block rounded-xl border border-[#e3e6ee] bg-white p-6 hover:border-[#d4af37] transition-colors">
            <GraduationCap size={22} className="text-[#d4af37]"/>
            <h3 className="font-serif text-2xl font-semibold text-[#1a2e5a] mt-3">Teacher retooling</h3>
            <p className="text-[#5d6577] mt-2">Articles and videos for CBC/CBE teaching, open to everyone.</p>
            <span className="inline-flex items-center gap-1 text-sm font-semibold text-[#1a2e5a] mt-4 group-hover:underline">Start learning <ArrowRight size={15}/></span>
          </Link>
        </div>
      </section>

      {/* ───── Features ───── */}
      <section id="features" className="max-w-6xl mx-auto px-4 py-20">
        <div className="text-center mb-14">
          <p className="text-[#f5820a] font-bold text-sm uppercase tracking-widest mb-2">Everything included</p>
          <h2 className="text-3xl md:text-4xl font-serif font-semibold text-[#1a2e5a]">One system. Every department.</h2>
          <p className="text-[#7a82a8] mt-3 max-w-xl mx-auto">No more juggling spreadsheets and paper registers. ZARODA brings your whole school online.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {MODULES.map(m => {
            const Icon = m.icon;
            return (
              <div key={m.title} className="card bg-white p-6 hover:shadow-md hover:-translate-y-1 transition-all">
                <div className={`w-12 h-12 rounded-2xl ${m.color} flex items-center justify-center mb-4`}>
                  <Icon size={22} className="text-white"/>
                </div>
                <div className="flex items-center gap-2 mb-1.5">
                  <h3 className="font-bold text-[#1a2e5a]">{m.title}</h3>
                </div>
                <p className="text-sm text-[#7a82a8] leading-relaxed">{m.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* ───── Finance in depth ───── */}
      <section id="finance" className="bg-[#f4f6fb] py-20">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center mb-14">
            <p className="text-[#f5820a] font-bold text-sm uppercase tracking-widest mb-2">Finance &amp; Fees</p>
            <h2 className="text-3xl md:text-4xl font-serif font-semibold text-[#1a2e5a]">From fee structure to financial statements</h2>
            <p className="text-[#7a82a8] mt-3 max-w-2xl mx-auto">
              Everything a bursar needs, in one place: set the fees, collect through M-Pesa, issue receipts, keep the books, and pay your staff. Fee collection and accounting are included in every school&apos;s plan; payroll is part of Pro.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {FINANCE_CAPABILITIES.map(c => {
              const Icon = c.icon;
              return (
                <div key={c.title} className="card bg-white p-6">
                  <div className="flex items-center gap-3 mb-4">
                    <div className={`w-11 h-11 rounded-2xl ${c.color} flex items-center justify-center flex-shrink-0`}>
                      <Icon size={20} className="text-white"/>
                    </div>
                    <h3 className="font-bold text-[#1a2e5a] text-lg">{c.title}</h3>
                    {c.pro && <span className="ml-auto text-[10px] font-black bg-[#d4af37] text-[#0f1c38] px-2 py-0.5 rounded-full">PRO</span>}
                  </div>
                  <ul className="space-y-2">
                    {c.points.map(p => (
                      <li key={p} className="flex items-start gap-2.5 text-sm text-[#4a5278]">
                        <span className="w-5 h-5 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                          <Check size={12} className="text-green-600"/>
                        </span>
                        {p}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>

          <p className="text-center text-xs text-[#7a82a8] mt-8">
            Statutory payroll rates follow current KRA, NSSF and SHA guidance and are updated when the government changes them.
          </p>
        </div>
      </section>

      {/* ───── AI highlight band ───── */}
      <section className="bg-[#f4f6fb] py-20">
        <div className="max-w-6xl mx-auto px-4 grid md:grid-cols-2 gap-10 items-center">
          <div>
            <div className="inline-flex items-center gap-2 bg-purple-100 text-purple-700 rounded-full px-3 py-1 text-xs font-bold mb-4">
              <Sparkles size={12}/> POWERED BY ZARODA AI
            </div>
            <h2 className="text-3xl font-serif font-semibold text-[#1a2e5a] leading-tight">Lesson planning that used to take hours, done in seconds</h2>
            <p className="text-[#7a82a8] mt-4 leading-relaxed">
              Teachers select a subject and grade, and ZARODA generates a full KICD-aligned Scheme of Work — complete with strands, sub-strands, learning outcomes, and key inquiry questions. Heads review and approve with one click.
            </p>
            <ul className="space-y-2.5 mt-6">
              {['Full 14-week schemes of work','Lesson plans and lesson notes','HOI approval workflow built in','Export to Word and PDF'].map(item => (
                <li key={item} className="flex items-center gap-2.5 text-sm text-[#4a5278]">
                  <span className="w-5 h-5 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
                    <Check size={12} className="text-green-600"/>
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div className="card p-6 bg-white">
            <div className="flex items-center gap-2 mb-4">
              <FileText size={18} className="text-[#1a2e5a]"/>
              <span className="font-bold text-[#1a2e5a] text-sm">Scheme of Work — Mathematics Grade 4</span>
              <span className="ml-auto text-[9px] font-black bg-purple-100 text-purple-700 px-2 py-0.5 rounded">AI</span>
            </div>
            <div className="space-y-2.5">
              {[1,2,3,4].map(w => (
                <div key={w} className="flex items-center gap-3 p-2.5 bg-[#f4f6fb] rounded-xl">
                  <div className="w-7 h-7 rounded-lg bg-[#1a2e5a] flex items-center justify-center text-[#d4af37] text-xs font-bold flex-shrink-0">W{w}</div>
                  <div className="flex-1">
                    <div className="h-2 bg-[#e2e6f0] rounded-full w-3/4 mb-1.5"/>
                    <div className="h-2 bg-[#e2e6f0] rounded-full w-1/2"/>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ───── Pricing ───── */}
      <section id="pricing" className="max-w-5xl mx-auto px-4 py-20">
        <div className="text-center mb-14">
          <p className="text-[#f5820a] font-bold text-sm uppercase tracking-widest mb-2">Simple pricing</p>
          <h2 className="text-3xl md:text-4xl font-serif font-semibold text-[#1a2e5a]">Pay per stream, per year</h2>
          <div className="inline-flex items-center gap-2 bg-green-50 border border-green-300 text-green-700 text-sm font-bold px-4 py-2 rounded-full mt-4">
            🎉 Your first term is free — you pay nothing until it ends
          </div>
          <p className="text-[#7a82a8] mt-3">The prices below apply after your free first term.</p>
        </div>

        <div className="grid sm:grid-cols-2 gap-5 max-w-3xl mx-auto">
          {PRICING.map(p => (
            <div key={p.tier} className={`card bg-white p-7 relative ${p.highlight ? 'ring-2 ring-[#d4af37]' : ''}`}>
              {p.highlight && <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-[#d4af37] text-[#0f1c38] text-[10px] font-black px-3 py-1 rounded-full">SENIOR SCHOOL</span>}
              <h3 className="font-bold text-[#1a2e5a]">{p.tier}</h3>
              <p className="text-xs text-[#7a82a8] mb-4">{p.grades}</p>
              <div className="flex items-end gap-1 mb-1">
                <span className="text-sm font-semibold text-[#7a82a8]">KES</span>
                <span className="text-4xl font-serif font-semibold text-[#1a2e5a]">{p.price}</span>
              </div>
              <p className="text-xs text-[#7a82a8] mb-5">{p.per} · from Jan 2027</p>
              <Link href="/auth/signup" className="btn-primary w-full justify-center">Get started free</Link>
            </div>
          ))}
        </div>

        <div className="text-center mt-8 text-sm text-[#7a82a8]">
          <span className="inline-flex items-center gap-1.5"><Check size={14} className="text-green-600"/> Your first term is free</span>
        </div>

        {/* Essential vs Pro — a second, separate choice from the per-stream price
            above: every school gets Essential by default; Pro is one flat add-on
            per school that unlocks the deeper admin-facing modules. */}
        <div className="text-center mt-20 mb-10">
          <p className="text-[#f5820a] font-bold text-sm uppercase tracking-widest mb-2">Choose your depth</p>
          <h2 className="text-3xl md:text-4xl font-serif font-semibold text-[#1a2e5a]">Essential or Pro</h2>
          <p className="text-[#7a82a8] mt-3">Same per-stream price above either way. Pro adds one flat fee per school, per year — not per stream.</p>
        </div>

        <div className="grid sm:grid-cols-2 gap-5 max-w-3xl mx-auto">
          <div className="card bg-white p-7">
            <h3 className="font-bold text-[#1a2e5a]">Essential</h3>
            <p className="text-xs text-[#7a82a8] mb-4">Included in every school's subscription — no add-on needed</p>
            <div className="flex items-end gap-1 mb-5">
              <span className="text-2xl font-serif font-semibold text-[#1a2e5a]">Included</span>
            </div>
            <ul className="space-y-2 mb-6">
              {PLAN_FEATURES.essential.map(f => (
                <li key={f} className="flex items-start gap-2 text-sm text-[#1a2e5a]">
                  <Check size={15} className="text-green-600 mt-0.5 flex-shrink-0"/> {f}
                </li>
              ))}
            </ul>
            <p className="text-xs text-[#7a82a8]">Payroll, HR and student transport are Pro-only — everything else, including detailed school-wide analytics, is included here.</p>
          </div>

          <div className="card bg-white p-7 relative ring-2 ring-[#d4af37]">
            <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-[#d4af37] text-[#0f1c38] text-[10px] font-black px-3 py-1 rounded-full">MOST COMPLETE</span>
            <h3 className="font-bold text-[#1a2e5a]">Pro</h3>
            <p className="text-xs text-[#7a82a8] mb-4">Everything in Essential, plus the admin-facing modules</p>
            <div className="flex items-end gap-1 mb-1">
              <span className="text-sm font-semibold text-[#7a82a8]">+ KES</span>
              <span className="text-4xl font-serif font-semibold text-[#1a2e5a]">4,500</span>
            </div>
            <p className="text-xs text-[#7a82a8] mb-5">per school / year · flat fee, not per stream</p>
            <ul className="space-y-2 mb-6">
              {PLAN_FEATURES.proOnly.map(f => (
                <li key={f} className="flex items-start gap-2 text-sm text-[#1a2e5a]">
                  <Check size={15} className="text-green-600 mt-0.5 flex-shrink-0"/> {f}
                </li>
              ))}
            </ul>
            <Link href="/auth/signup" className="btn-primary w-full justify-center">Get started free</Link>
          </div>
        </div>
      </section>

      {/* ───── Testimonials ───── */}
      {testimonials.length > 0 && (
        <section className="bg-[#f4f6fb] py-20">
          <div className="max-w-6xl mx-auto px-4">
            <div className="text-center mb-14">
              <p className="text-[#f5820a] font-bold text-sm uppercase tracking-widest mb-2">In their words</p>
              <h2 className="text-3xl md:text-4xl font-serif font-semibold text-[#1a2e5a]">What teachers and heads are saying</h2>
            </div>
            {testimonials.length > 3 ? (
              // Many testimonials — an endless auto-scrolling row reads better than a
              // grid that just keeps growing taller. The track is the list rendered
              // twice back-to-back and scrolled exactly 50%, so the loop is seamless.
              <div
                className="overflow-x-auto overflow-y-hidden [mask-image:linear-gradient(to_right,transparent,black_5%,black_95%,transparent)]"
                style={{ WebkitOverflowScrolling: 'touch' } as React.CSSProperties}
                onPointerDown={() => setMarqueeHeld(true)}
              >
                <div
                  className="marquee-track flex items-start gap-6 w-max"
                  style={{ '--marquee-duration': `${testimonials.length * 6}s`, animationPlayState: marqueeHeld ? 'paused' : undefined } as React.CSSProperties}
                >
                  {[...testimonials, ...testimonials].map((t, i) => (
                    <div key={i} className="card p-6 bg-white flex flex-col w-80 flex-shrink-0">
                      <Quote size={22} className="text-[#d4af37] mb-3"/>
                      <p className="text-[#4a5278] text-sm leading-relaxed">&ldquo;{t.message}&rdquo;</p>
                      {t.rating && (
                        <div className="flex mt-4">
                          {Array.from({ length: 5 }).map((_, n) => (
                            <Star key={n} size={14} className={n < t.rating ? 'fill-[#d4af37] text-[#d4af37]' : 'text-[#e2e6f0]'}/>
                          ))}
                        </div>
                      )}
                      <div className="mt-3 pt-3 border-t border-[#e2e6f0]">
                        <p className="font-bold text-[#1a2e5a] text-sm">{t.authorName}</p>
                        <p className="text-xs text-[#7a82a8]">{t.authorRole}{t.schoolName ? ` · ${t.schoolName}` : ''}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 items-start">
                {testimonials.map((t, i) => (
                  <div key={i} className="card p-6 bg-white flex flex-col">
                    <Quote size={22} className="text-[#d4af37] mb-3"/>
                    <p className="text-[#4a5278] text-sm leading-relaxed">&ldquo;{t.message}&rdquo;</p>
                    {t.rating && (
                      <div className="flex mt-4">
                        {Array.from({ length: 5 }).map((_, n) => (
                          <Star key={n} size={14} className={n < t.rating ? 'fill-[#d4af37] text-[#d4af37]' : 'text-[#e2e6f0]'}/>
                        ))}
                      </div>
                    )}
                    <div className="mt-3 pt-3 border-t border-[#e2e6f0]">
                      <p className="font-bold text-[#1a2e5a] text-sm">{t.authorName}</p>
                      <p className="text-xs text-[#7a82a8]">{t.authorRole}{t.schoolName ? ` · ${t.schoolName}` : ''}</p>
                      {t.documentsGenerated > 0 && (
                        <p className="text-[11px] text-green-700 font-semibold mt-1">✓ Verified: {t.documentsGenerated} document{t.documentsGenerated === 1 ? '' : 's'} generated on Zaroda</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* ───── CTA ───── */}
      <section className="bg-[#1a2e5a] text-white">
        <div className="max-w-4xl mx-auto px-4 py-16 text-center">
          <h2 className="text-3xl md:text-4xl font-serif font-semibold">Ready to bring your school online?</h2>
          <p className="text-white/60 mt-3 max-w-lg mx-auto">Join Kenyan schools modernising how they manage academics, finance, and more.</p>
          <Link href="/auth/signup" className="inline-flex items-center gap-2 bg-[#d4af37] text-[#0f1c38] font-bold px-8 py-3.5 rounded-xl hover:bg-[#f0d060] transition-all active:scale-95 mt-7">
            Get started free <ArrowRight size={18}/>
          </Link>
        </div>
      </section>

      {/* ───── Footer ───── */}
      <footer id="contact" className="bg-[#0f1c38] text-white/60">
        <div className="max-w-6xl mx-auto px-4 py-12 grid sm:grid-cols-3 gap-8">
          <div>
            <div className="flex items-center gap-2.5 mb-3">
              <img src="/zaroda-logo.png" alt="ZARODA" className="w-9 h-9 rounded-lg object-cover"/>
              <div>
                <div className="font-black text-white leading-none">ZARODA SCHOOL</div>
                <div className="text-[9px] font-black text-[#fdba74] uppercase tracking-widest">Management System</div>
              </div>
            </div>
            <p className="text-sm">ZARODA School — Kenya's complete CBC/CBE school management system. Uriri, Migori County.</p>
            <p className="text-xs mt-3 tracking-widest uppercase text-[#d4af37]">Innovative. Reliable. Forward.</p>
          </div>
          <div>
            <h4 className="text-white font-semibold text-sm mb-3">Product</h4>
            <ul className="space-y-2 text-sm">
              <li><a href="#features" className="hover:text-white">Features</a></li>
              <li><a href="#pricing" className="hover:text-white">Pricing</a></li>
              <li><Link href="/retooling" className="hover:text-white">Retooling</Link></li>
              <li><Link href="/auth/signup" className="hover:text-white">Your first term is free</Link></li>
              <li><Link href="/auth/login" className="hover:text-white">Sign In</Link></li>
              <li><Link href="/legal/privacy" className="hover:text-white">Privacy Policy</Link></li>
              <li><Link href="/legal/terms" className="hover:text-white">Terms of Service</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-white font-semibold text-sm mb-3">Get in touch</h4>
            <a href="https://wa.me/254781230805" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-sm hover:text-white mb-2">
              <MessageSquare size={14}/> WhatsApp +254 781 230 805
            </a>
            <a href="tel:+254724282065" className="flex items-center gap-2 text-sm hover:text-white mb-2">
              <Phone size={14}/> Call +254 724 282 065
            </a>
            <p className="text-sm">support@zarodasolutions.app</p>
            <p className="text-sm">www.zarodaschool.com</p>
          </div>
        </div>
        <div className="border-t border-white/10 py-5 text-center text-xs">
          © {new Date().getFullYear()} ZARODA Solutions. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
