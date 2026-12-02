import { useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  ArrowRight,
  Award,
  BookOpen,
  Bot,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Cpu,
  Download,
  FileText,
  HelpCircle,
  Lock,
  Megaphone,
  Radio,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { CAMPUS_HERO_IMAGE, QUIZ_BANK } from '../data/campusData';
import { NielitLogo } from './NielitLogo';
import {
  getSignedResourceUrl,
  publishLiveNotice,
  reviewResourceUpload,
  uploadResourcePdf,
} from '../services/supabaseClient';
import type {
  AcademicBranch,
  AcademicResourceItem,
  AppTab,
  CampusUser,
  NoticeItem,
} from '../types/campus';

interface HomeViewProps {
  user: CampusUser | null;
  notices: NoticeItem[];
  onOpenTab: (tab: AppTab) => void;
  onOpenSignIn: () => void;
  onOpenMitra: () => void;
  onOpenUpload: () => void;
}

export function HomeView({
  user,
  notices,
  onOpenTab,
  onOpenSignIn,
  onOpenMitra,
  onOpenUpload,
}: HomeViewProps) {
  const [studentAttendanceOpen, setStudentAttendanceOpen] = useState(false);
  const [markAttendanceOpen, setMarkAttendanceOpen] = useState(false);
  const [attendanceList, setAttendanceList] = useState([
    { id: 'C2301', name: 'Aman Kumar', present: true },
    { id: 'C2302', name: 'Neha Singh', present: true },
    { id: 'C2303', name: 'Rohit Verma', present: true },
    { id: 'C2304', name: 'Sneha Gupta', present: true },
  ]);
  const [attendanceSavedMsg, setAttendanceSavedMsg] = useState<string | null>(null);

  if (user && studentAttendanceOpen) {
    const subjects = [
      { name: 'Data Structures', pct: 92 },
      { name: 'Computer Networks', pct: 85 },
      { name: 'Digital Electronics', pct: 78 },
      { name: 'Mathematics', pct: 90 },
    ];
    return (
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <h1 className="font-display text-xl font-bold text-[#1B2A31]">Attendance</h1>
          <button
            type="button"
            onClick={() => setStudentAttendanceOpen(false)}
            className="text-xs font-semibold text-[#12344E] hover:underline"
          >
            Back to Dashboard
          </button>
        </div>

        <div className="flex items-center gap-5 rounded-2xl border border-[#E2E2D9] bg-white p-5">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full border-[7px] border-[#75B39B] bg-[#F8F7F1]">
            <span className="font-display text-lg font-extrabold tabular-nums text-[#1B2A31]">
              88%
            </span>
          </div>
          <div>
            <div className="font-display text-base font-bold text-[#1B2A31]">
              Overall Attendance
            </div>
            <div className="mt-1 text-xs font-semibold text-[#75B39B]">Good Standing</div>
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="font-display text-base font-bold text-[#1B2A31]">
            Subject-wise Attendance
          </h2>
          {subjects.map((subj) => (
            <div
              key={subj.name}
              className="rounded-2xl border border-[#E2E2D9] bg-white p-4"
            >
              <div className="flex items-center justify-between text-sm font-semibold text-[#1B2A31]">
                <span>{subj.name}</span>
                <span className="tabular-nums text-[#176A75]">{subj.pct}%</span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#F0EEE5]">
                <div
                  className="h-full rounded-full bg-[#75B39B]"
                  style={{ width: `${subj.pct}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (user && markAttendanceOpen) {
    return (
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-xl font-bold text-[#1B2A31]">Mark Attendance</h1>
            <p className="text-xs text-[#68777A]">CSE · Computer Science &amp; Engineering</p>
          </div>
          <button
            type="button"
            onClick={() => setMarkAttendanceOpen(false)}
            className="text-xs font-semibold text-[#12344E] hover:underline"
          >
            Back to Dashboard
          </button>
        </div>

        <div className="space-y-2.5">
          {attendanceList.map((st) => (
            <div
              key={st.id}
              className="flex items-center justify-between rounded-2xl border border-[#E2E2D9] bg-white p-4"
            >
              <div>
                <div className="font-semibold text-sm text-[#1B2A31]">{st.name}</div>
                <div className="text-xs text-[#68777A]">{st.id}</div>
              </div>
              <div className="inline-flex rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] p-1">
                <button
                  type="button"
                  onClick={() =>
                    setAttendanceList((prev) =>
                      prev.map((row) => (row.id === st.id ? { ...row, present: true } : row)),
                    )
                  }
                  className={`min-h-[34px] min-w-[38px] rounded-lg text-xs font-bold ${
                    st.present ? 'bg-[#12344E] text-white' : 'text-[#68777A]'
                  }`}
                >
                  P
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setAttendanceList((prev) =>
                      prev.map((row) => (row.id === st.id ? { ...row, present: false } : row)),
                    )
                  }
                  className={`min-h-[34px] min-w-[38px] rounded-lg text-xs font-bold ${
                    !st.present ? 'bg-[#E4895E] text-white' : 'text-[#68777A]'
                  }`}
                >
                  A
                </button>
              </div>
            </div>
          ))}
        </div>

        {attendanceSavedMsg && (
          <p className="text-xs font-semibold text-[#176A75]">{attendanceSavedMsg}</p>
        )}

        <button
          type="button"
          onClick={() =>
            setAttendanceSavedMsg(
              `Attendance recorded for ${attendanceList.filter((s) => s.present).length}/${attendanceList.length} students.`,
            )
          }
          className="min-h-[46px] w-full rounded-xl bg-[#12344E] text-sm font-semibold text-white hover:bg-[#176A75]"
        >
          Submit Attendance
        </button>
      </div>
    );
  }

  if (user) {
    const firstName = user.displayName.split(' ')[0];
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#1B2A31]">
              Hello, {firstName}
            </h1>
            <p className="mt-1 text-sm text-[#68777A]">
              {user.role === 'student'
                ? 'Welcome back to NIELIT'
                : user.role === 'teacher'
                  ? 'Teacher Dashboard'
                  : 'Superadmin Dashboard'}{' '}
              · {user.studyPeriod}
            </p>
          </div>
        </div>

        {user.role === 'student' ? (
          <div className="grid gap-4 lg:grid-cols-3">
            <button
              type="button"
              onClick={() => setStudentAttendanceOpen(true)}
              className="flex items-center gap-5 rounded-2xl border border-[#E2E2D9] bg-white p-5 text-left transition-shadow hover:shadow-md"
            >
              <div className="relative flex h-20 w-20 shrink-0 items-center justify-center rounded-full border-[7px] border-[#75B39B] bg-[#F8F7F1]">
                <span className="font-display text-lg font-extrabold tabular-nums text-[#1B2A31]">
                  88%
                </span>
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-[#1B2A31]">Attendance</h2>
                <p className="mt-0.5 text-xs text-[#68777A]">Overall semester attendance</p>
                <span className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-[#176A75]">
                  View Details <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </button>

            <div className="grid grid-cols-2 gap-3 lg:col-span-2 sm:grid-cols-4">
              {[
                { label: 'Assignments', value: '3', action: () => onOpenTab('courses') },
                { label: 'Courses', value: '2', action: () => onOpenTab('courses') },
                { label: 'CGPA', value: '8.5', action: () => onOpenTab('courses') },
                { label: 'Notices', value: `${notices.length}`, action: () => onOpenTab('notices') },
              ].map((stat) => (
                <button
                  key={stat.label}
                  type="button"
                  onClick={stat.action}
                  className="flex flex-col justify-between rounded-2xl border border-[#E2E2D9] bg-white p-4 text-left transition-colors hover:border-[#12344E]"
                >
                  <span className="font-display text-2xl font-bold tabular-nums text-[#12344E]">
                    {stat.value}
                  </span>
                  <span className="mt-2 text-xs font-medium text-[#68777A]">{stat.label}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <button
              type="button"
              onClick={() => setMarkAttendanceOpen(true)}
              className="flex flex-col justify-between rounded-2xl bg-[#DCEFE7] p-5 text-left transition-transform hover:-translate-y-0.5"
            >
              <ShieldCheck className="h-6 w-6 text-[#176A75]" />
              <div className="mt-5 font-display text-base font-bold text-[#1B2A31]">
                Mark Attendance
              </div>
            </button>
            <button
              type="button"
              onClick={() => onOpenTab('notices')}
              className="flex flex-col justify-between rounded-2xl bg-[#DDEBF0] p-5 text-left transition-transform hover:-translate-y-0.5"
            >
              <Megaphone className="h-6 w-6 text-[#176A75]" />
              <div className="mt-5 font-display text-base font-bold text-[#1B2A31]">
                Post Notice
              </div>
            </button>
            <button
              type="button"
              onClick={onOpenUpload}
              className="flex flex-col justify-between rounded-2xl bg-[#F9E6D5] p-5 text-left transition-transform hover:-translate-y-0.5"
            >
              <Upload className="h-6 w-6 text-[#176A75]" />
              <div className="mt-5 font-display text-base font-bold text-[#1B2A31]">
                Upload Notes &amp; Assignments
              </div>
            </button>
            <button
              type="button"
              onClick={() => onOpenTab('notes')}
              className="flex flex-col justify-between rounded-2xl bg-[#FFEDCF] p-5 text-left transition-transform hover:-translate-y-0.5"
            >
              <FileText className="h-6 w-6 text-[#176A75]" />
              <div className="mt-5 font-display text-base font-bold text-[#1B2A31]">
                View Notes Library
              </div>
            </button>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#1B2A31]">Recent Activities</h2>
              <button
                type="button"
                onClick={() => onOpenTab('notices')}
                className="text-xs font-semibold text-[#12344E] hover:underline"
              >
                View All
              </button>
            </div>
            {notices.slice(0, 3).map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => onOpenTab('notices')}
                className="flex w-full items-center justify-between rounded-2xl border border-[#E2E2D9] bg-white p-4 text-left hover:border-[#176A75]"
              >
                <div className="min-w-0 pr-3">
                  <div className="truncate font-semibold text-sm text-[#1B2A31]">{n.title}</div>
                  <div className="mt-0.5 text-xs text-[#68777A]">
                    {n.category} · {n.date}
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-[#68777A]" />
              </button>
            ))}
          </div>

          <div className="space-y-3">
            <h2 className="font-display text-lg font-bold text-[#1B2A31]">Student Support</h2>
            <button
              type="button"
              onClick={onOpenMitra}
              className="flex w-full items-center gap-4 rounded-2xl border border-[#E2E2D9] bg-white p-5 text-left hover:border-[#12344E]"
            >
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#F0EEE5] text-[#12344E]">
                <Bot className="h-6 w-6" />
              </div>
              <div className="flex-1">
                <div className="font-display text-base font-bold text-[#1B2A31]">
                  Chat with Mitra
                </div>
                <p className="mt-0.5 text-xs text-[#68777A]">
                  Campus information and API-ready assistant
                </p>
              </div>
              <ChevronRight className="h-5 w-5 text-[#68777A]" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-5 lg:grid-cols-12 lg:items-stretch">
        <div className="relative overflow-hidden rounded-3xl bg-[#12344E] lg:col-span-8">
          <img
            src={CAMPUS_HERO_IMAGE}
            alt="NIELIT Gorakhpur campus building"
            referrerPolicy="no-referrer"
            className="h-64 w-full object-cover lg:h-full lg:min-h-[260px]"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#123046]/90 via-[#123046]/65 to-transparent" />
          <div className="absolute inset-0 flex flex-col justify-center p-6 sm:p-8">
            <h1 className="max-w-md font-display text-2xl font-extrabold leading-tight text-white sm:text-3xl">
              Welcome to NIELIT Gorakhpur
            </h1>
            <p className="mt-2 max-w-sm text-sm text-[#F0F4EF]">
              Empowering Skills, Building Futures
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onOpenTab('courses')}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#E5A044] px-5 py-2 text-sm font-bold text-[#1B2A31] transition-transform hover:scale-[1.02]"
              >
                Explore <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-3xl border border-[#E2E2D9] bg-white p-6 lg:col-span-4">
          <div className="flex items-center gap-3">
            <NielitLogo size={44} />
            <div>
              <h2 className="font-display text-base font-bold text-[#1B2A31]">
                NIELIT Gorakhpur
              </h2>
              <p className="text-xs text-[#68777A]">Learning for a Digital Future</p>
            </div>
          </div>

          <div className="my-5 grid grid-cols-2 gap-3">
            {[
              { label: 'Courses', icon: BookOpen, onClick: () => onOpenTab('courses') },
              { label: 'Notices', icon: Calendar, onClick: () => onOpenTab('notices') },
              { label: 'Notes', icon: FileText, onClick: () => onOpenTab('notes') },
              { label: 'Sign In', icon: Lock, onClick: onOpenSignIn },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={item.onClick}
                className="flex min-h-[54px] items-center gap-2.5 rounded-2xl border border-[#E2E2D9] bg-[#F8F7F1] px-3.5 py-2.5 text-left text-sm font-semibold text-[#12344E] transition-colors hover:border-[#12344E] hover:bg-white"
              >
                <item.icon className="h-4 w-4 shrink-0 text-[#176A75]" />
                <span>{item.label}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onOpenMitra}
            className="flex min-h-[48px] w-full items-center justify-between rounded-2xl bg-[#12344E] px-4 py-3 text-left text-white transition-colors hover:bg-[#176A75]"
          >
            <span className="flex items-center gap-2.5 text-sm font-semibold">
              <Bot className="h-4 w-4 text-[#75B39B]" />
              Chat with Mitra
            </span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-[#1B2A31]">
            Academic Programmes
          </h2>
          <button
            type="button"
            onClick={() => onOpenTab('courses')}
            className="text-sm font-semibold text-[#12344E] hover:underline"
          >
            View All
          </button>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <button
            type="button"
            onClick={() => onOpenTab('courses')}
            className="flex flex-col justify-between rounded-2xl bg-gradient-to-br from-[#176B69] to-[#0E454F] p-5 text-left text-white transition-transform hover:-translate-y-0.5"
          >
            <div className="flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20">
                <Cpu className="h-5 w-5" />
              </div>
              <ArrowRight className="h-5 w-5" />
            </div>
            <div className="mt-5">
              <div className="font-display text-base font-bold">
                B. Tech Computer Science &amp; Engineering
              </div>
              <div className="mt-2 text-xs text-[#DDEBEA]">4 Years · CSE</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onOpenTab('courses')}
            className="flex flex-col justify-between rounded-2xl bg-gradient-to-br from-[#DF9C48] to-[#B96831] p-5 text-left text-white transition-transform hover:-translate-y-0.5"
          >
            <div className="flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20">
                <Radio className="h-5 w-5" />
              </div>
              <ArrowRight className="h-5 w-5" />
            </div>
            <div className="mt-5">
              <div className="font-display text-base font-bold">
                B. Tech Electronics &amp; Communications Engineering
              </div>
              <div className="mt-2 text-xs text-white/90">4 Years · ECE</div>
            </div>
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#1B2A31]">Latest Notices</h2>
            <button
              type="button"
              onClick={() => onOpenTab('notices')}
              className="text-sm font-semibold text-[#12344E] hover:underline"
            >
              View All
            </button>
          </div>
          {notices.slice(0, 2).map((notice) => (
            <button
              key={notice.id}
              type="button"
              onClick={() => onOpenTab('notices')}
              className="flex w-full items-center gap-3.5 rounded-2xl border border-[#E2E2D9] bg-white p-4 text-left hover:border-[#12344E]"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FFF0D8] text-[#E5A044]">
                <Megaphone className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate font-semibold text-sm text-[#1B2A31]">
                  {notice.title}
                </div>
                <div className="mt-0.5 text-xs text-[#68777A]">
                  {notice.category} · {notice.date}
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-[#68777A]" />
            </button>
          ))}
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#1B2A31]">Upcoming Events</h2>
            <button
              type="button"
              onClick={() => onOpenTab('more')}
              className="text-sm font-semibold text-[#12344E] hover:underline"
            >
              Calendar
            </button>
          </div>
          <button
            type="button"
            onClick={() => onOpenTab('more')}
            className="flex w-full items-center gap-3.5 rounded-2xl border border-[#E2E2D9] bg-white p-4 text-left hover:border-[#12344E]"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#EAF2F5] text-[#12344E]">
              <Calendar className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="font-semibold text-sm text-[#1B2A31]">
                Campus Technical Seminar
              </div>
              <div className="mt-0.5 text-xs text-[#68777A]">
                15 Dec · Sample date; confirm with institute
              </div>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-[#68777A]" />
          </button>
        </div>
      </div>
    </div>
  );
}

export function CoursesView({ branch }: { branch?: AcademicBranch }) {
  const [programme, setProgramme] = useState<'B.Tech' | 'Diploma' | 'Others'>('B.Tech');
  const [selectedNotice, setSelectedNotice] = useState<string | null>(null);

  const cards =
    programme === 'B.Tech'
      ? [
          {
            title: 'B.Tech Computer Science & Engineering',
            duration: '4 Years',
            branch: 'CSE',
            highlights: ['Software Development', 'Data Science', 'AI & ML'],
            icon: Cpu,
            accent: '#176B69',
          },
          {
            title: 'B.Tech Electronics & Communications Engineering',
            duration: '4 Years',
            branch: 'ECE',
            highlights: ['Communication Systems', 'VLSI Design', 'Embedded Systems'],
            icon: Radio,
            accent: '#DA9847',
          },
        ].filter((c) => !branch || c.branch === branch)
      : programme === 'Diploma'
        ? [
            {
              title: 'Diploma in Electronics',
              duration: '3 Years',
              branch: 'DE',
              highlights: ['Circuit Design', 'Microcontrollers', 'Lab Practice'],
              icon: Cpu,
              accent: '#176B69',
            },
          ]
        : [
            {
              title: 'Short-Term IT Programmes',
              duration: 'Flexible',
              branch: 'IT',
              highlights: ['Python & Web', 'CCC / O-Level', 'Cyber Security'],
              icon: BookOpen,
              accent: '#DA9847',
            },
          ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#1B2A31]">Courses</h1>
        <p className="mt-1 text-sm text-[#68777A]">
          {branch
            ? `Explore ${branch} academic programmes`
            : 'Explore our academic programmes'}
        </p>
      </div>

      <div className="inline-flex rounded-xl border border-[#E2E2D9] bg-white p-1">
        {(['B.Tech', 'Diploma', 'Others'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setProgramme(tab)}
            className={`min-h-[38px] rounded-lg px-4 py-1.5 text-sm font-semibold whitespace-nowrap transition-colors ${
              programme === tab
                ? 'bg-[#12344E] text-white'
                : 'text-[#68777A] hover:text-[#1B2A31]'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {cards.map((card) => (
          <div
            key={card.title}
            className="flex flex-col justify-between rounded-2xl border border-[#E2E2D9] bg-white p-5"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div
                  className="flex h-12 w-12 items-center justify-center rounded-2xl"
                  style={{ backgroundColor: `${card.accent}20`, color: card.accent }}
                >
                  <card.icon className="h-6 w-6" />
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedNotice(`${card.title} syllabus preview selected.`)}
                  className="text-xs font-semibold text-[#12344E] hover:underline"
                >
                  Details
                </button>
              </div>
              <h2 className="mt-4 font-display text-lg font-bold text-[#1B2A31]">
                {card.title}
              </h2>
              <p className="mt-1 text-xs font-medium text-[#68777A]">
                {card.duration} · {card.branch}
              </p>
              <ul className="mt-4 space-y-1.5 border-t border-[#E2E2D9] pt-3 text-sm text-[#1B2A31]">
                {card.highlights.map((h) => (
                  <li key={h} className="text-xs text-[#68777A]">
                    · {h}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ))}
      </div>

      {selectedNotice && (
        <div className="rounded-xl border border-[#E2E2D9] bg-white px-4 py-3 text-sm text-[#12344E]">
          {selectedNotice}
        </div>
      )}

      <div className="flex items-center gap-3 rounded-2xl border border-[#E2E2D9] bg-white p-4">
        <Award className="h-5 w-5 shrink-0 text-[#E5A044]" />
        <div>
          <div className="text-sm font-bold text-[#1B2A31]">Course Highlights</div>
          <div className="text-xs text-[#68777A]">
            Industry-oriented curriculum · Placement Support
          </div>
        </div>
      </div>
    </div>
  );
}

interface NoticesViewProps {
  notices: NoticeItem[];
  canPost: boolean;
  supabaseClient: SupabaseClient | null;
  onNoticeAdded: (notice: NoticeItem) => void;
}

export function NoticesView({
  notices,
  canPost,
  supabaseClient,
  onNoticeAdded,
}: NoticesViewProps) {
  const [filter, setFilter] = useState<'All' | 'Academic' | 'Exam' | 'General'>('All');
  const [showComposer, setShowComposer] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [scope, setScope] = useState('All');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const visible =
    filter === 'All' ? notices : notices.filter((n) => n.category === filter);

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    setSaving(true);
    setStatusMsg(null);
    try {
      if (supabaseClient) {
        const { data } = await supabaseClient.auth.getUser();
        if (data.user) {
          await publishLiveNotice(
            supabaseClient,
            title,
            body,
            scope === 'All' ? 'both' : scope,
          );
          setStatusMsg('Notice published to Supabase.');
        }
      }
      onNoticeAdded({
        id: `n-${Date.now()}`,
        title: title.trim(),
        description: body.trim(),
        category: 'General',
        date: 'Today',
        scope,
      });
      setTitle('');
      setBody('');
      setShowComposer(false);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Failed to publish notice.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#1B2A31]">Notices</h1>
          <p className="mt-1 text-sm text-[#68777A]">
            {canPost ? 'Share an update with your campus' : 'Updates from NIELIT Gorakhpur'}
          </p>
        </div>
        {canPost && (
          <button
            type="button"
            onClick={() => setShowComposer((v) => !v)}
            className="min-h-[42px] rounded-xl bg-[#12344E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#176A75]"
          >
            {showComposer ? 'Close Form' : 'Post Notice'}
          </button>
        )}
      </div>

      {showComposer && (
        <form
          onSubmit={handlePublish}
          className="space-y-3 rounded-2xl border border-[#E2E2D9] bg-white p-5"
        >
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Notice title..."
            className="w-full rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] px-4 py-3 text-sm focus:border-[#12344E] focus:outline-none"
          />
          <textarea
            rows={3}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Enter notice description..."
            className="w-full rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] px-4 py-3 text-sm focus:border-[#12344E] focus:outline-none"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] p-1">
              {['All', 'CSE', 'ECE'].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setScope(s)}
                  className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                    scope === s ? 'bg-[#12344E] text-white' : 'text-[#68777A]'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[42px] rounded-xl bg-[#12344E] px-5 py-2 text-sm font-semibold text-white hover:bg-[#176A75] disabled:opacity-60"
            >
              {saving ? 'Publishing...' : 'Publish Notice'}
            </button>
          </div>
        </form>
      )}

      {statusMsg && (
        <div className="rounded-xl border border-[#E2E2D9] bg-white px-4 py-2.5 text-sm text-[#176A75]">
          {statusMsg}
        </div>
      )}

      <div className="inline-flex flex-wrap rounded-xl border border-[#E2E2D9] bg-white p-1">
        {(['All', 'Academic', 'Exam', 'General'] as const).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilter(cat)}
            className={`min-h-[38px] rounded-lg px-4 py-1.5 text-sm font-semibold whitespace-nowrap transition-colors ${
              filter === cat
                ? 'bg-[#12344E] text-white'
                : 'text-[#68777A] hover:text-[#1B2A31]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {visible.map((notice) => {
          const [day, mon] = notice.date.split(' ');
          return (
            <div
              key={notice.id}
              className="flex items-start gap-4 rounded-2xl border border-[#E2E2D9] bg-white p-4"
            >
              <div className="flex h-13 w-13 shrink-0 flex-col items-center justify-center rounded-xl bg-[#EAF2F5] text-center">
                <span className="font-display text-base font-extrabold tabular-nums text-[#12344E]">
                  {day}
                </span>
                <span className="text-[10px] font-bold uppercase text-[#68777A]">
                  {mon ?? ''}
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="font-display text-base font-bold text-[#1B2A31]">
                  {notice.title}
                </h3>
                <p className="mt-1 text-sm text-[#68777A]">{notice.description}</p>
                <p className="mt-2 text-xs font-semibold text-[#176A75]">
                  {notice.category}
                  {notice.scope ? ` · ${notice.scope}` : ''}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface NotesAndToolsViewProps {
  user: CampusUser | null;
  resources: AcademicResourceItem[];
  pendingResources: AcademicResourceItem[];
  supabaseClient: SupabaseClient | null;
  isLiveConnected: boolean;
  onRefreshResources: () => Promise<void>;
  onAddDemoResource: (item: AcademicResourceItem) => void;
  onOpenConnect: () => void;
}

export function NotesAndToolsView({
  user,
  resources,
  pendingResources,
  supabaseClient,
  isLiveConnected,
  onRefreshResources,
  onAddDemoResource,
  onOpenConnect,
}: NotesAndToolsViewProps) {
  const [branchFilter, setBranchFilter] = useState<'ALL' | 'CSE' | 'ECE'>(
    user?.role === 'student' ? user.branch : 'ALL',
  );
  const [showUpload, setShowUpload] = useState(false);
  const [showQuiz, setShowQuiz] = useState(false);
  const [showReview, setShowReview] = useState(false);

  const [title, setTitle] = useState('');
  const [uploadBranch, setUploadBranch] = useState<string>(user?.branch ?? 'CSE');
  const [semester, setSemester] = useState('Semester 3');
  const [subject, setSubject] = useState('Data Structures');
  const [docType, setDocType] = useState('Notes');
  const [pubStatus, setPubStatus] = useState(
    user?.role === 'admin' ? 'Publish now' : 'Submit for approval',
  );
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Quiz state
  const quizBranch: AcademicBranch = user?.branch ?? 'CSE';
  const semesters = Object.keys(QUIZ_BANK[quizBranch]);
  const [quizSem, setQuizSem] = useState(semesters[0]);
  const subjects = Object.keys(QUIZ_BANK[quizBranch][quizSem] ?? {});
  const [quizSubj, setQuizSubj] = useState(subjects[0]);
  const chapters = Object.keys(QUIZ_BANK[quizBranch][quizSem]?.[quizSubj] ?? {});
  const [quizChap, setQuizChap] = useState(chapters[0]);
  const [qIndex, setQIndex] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);

  const activeQuestions =
    QUIZ_BANK[quizBranch][quizSem]?.[quizSubj]?.[quizChap] ?? [];

  const canUpload = !user || user.role === 'teacher' || user.role === 'admin';
  const visibleResources =
    branchFilter === 'ALL'
      ? resources
      : resources.filter((r) => r.branch === branchFilter || r.branch === 'BOTH');

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !pdfFile) {
      setFeedback('Enter a document title and choose a PDF file first.');
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      if (supabaseClient && isLiveConnected) {
        const { data } = await supabaseClient.auth.getUser();
        if (data.user) {
          await uploadResourcePdf(supabaseClient, {
            title,
            branch: uploadBranch,
            semester,
            subject,
            documentType: docType,
            academicYear: '2026-27',
            publicationStatus: pubStatus,
            file: pdfFile,
          });
          await onRefreshResources();
          setFeedback(
            pubStatus === 'Publish now'
              ? 'PDF uploaded to Supabase Storage and published.'
              : 'PDF uploaded to Supabase Storage and sent for admin approval.',
          );
          setTitle('');
          setPdfFile(null);
          setShowUpload(false);
          return;
        }
      }
      const localUrl = URL.createObjectURL(pdfFile);
      onAddDemoResource({
        id: `demo-${Date.now()}`,
        title: title.trim(),
        branch: uploadBranch.toUpperCase(),
        semester,
        subject,
        type: docType,
        academicYear: '2026-27',
        localFileUrl: localUrl,
        localFileName: pdfFile.name,
        status: 'published',
      });
      setFeedback(
        isLiveConnected
          ? 'Saved locally (sign in with a Teacher/Admin Supabase email in More tab to sync to cloud Storage).'
          : 'PDF saved locally — you can download/open it right now. Connect Supabase anytime for cloud sync.',
      );
      setTitle('');
      setPdfFile(null);
      setShowUpload(false);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleDownload = async (item: AcademicResourceItem) => {
    if (item.localFileUrl) {
      const a = document.createElement('a');
      a.href = item.localFileUrl;
      a.download = item.localFileName || `${item.title}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      return;
    }
    if (!item.filePath || !supabaseClient) {
      setFeedback(`Sample note "${item.title}" — upload a PDF or connect Supabase Storage for live downloads.`);
      return;
    }
    try {
      const signed = await getSignedResourceUrl(
        supabaseClient,
        'academic-resources',
        item.filePath,
      );
      const a = document.createElement('a');
      a.href = signed;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.click();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Could not open PDF.');
    }
  };

  const handleReview = async (id: string, publish: boolean) => {
    if (!supabaseClient) return;
    setBusy(true);
    try {
      await reviewResourceUpload(supabaseClient, id, publish);
      await onRefreshResources();
      setFeedback(publish ? 'Resource published.' : 'Resource rejected.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Review failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#1B2A31]">Notes &amp; Storage</h1>
          <p className="mt-1 text-sm text-[#68777A]">
            Study notes by semester and subject ·{' '}
            {isLiveConnected ? 'Supabase Storage connected' : 'Preview library'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canUpload && (
            <button
              type="button"
              onClick={() => setShowUpload((v) => !v)}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#12344E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#176A75]"
            >
              <Upload className="h-4 w-4" />
              Upload PDF Notes
            </button>
          )}
          {user?.role === 'admin' && (
            <button
              type="button"
              onClick={() => setShowReview((v) => !v)}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#E2E2D9] bg-white px-4 py-2 text-sm font-semibold text-[#12344E] hover:bg-[#F0EEE5]"
            >
              Review Pending ({pendingResources.length})
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setQuizFinished(false);
              setQIndex(0);
              setScore(0);
              setSelectedOpt(null);
              setShowQuiz((v) => !v);
            }}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#E2E2D9] bg-white px-4 py-2 text-sm font-semibold text-[#12344E] hover:bg-[#F0EEE5]"
          >
            <HelpCircle className="h-4 w-4" />
            {showQuiz ? 'Back to Notes' : 'Engineering Quiz'}
          </button>
        </div>
      </div>

      {!isLiveConnected && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2E2D9] bg-white p-4">
          <div className="text-sm text-[#1B2A31]">
            <span className="font-semibold">Supabase Storage ready:</span>{' '}
            <span className="text-[#68777A]">
              Connect your Supabase URL &amp; Key to upload real PDFs to the{' '}
              <code className="font-mono text-xs text-[#12344E]">academic-resources</code> bucket.
            </span>
          </div>
          <button
            type="button"
            onClick={onOpenConnect}
            className="min-h-[38px] rounded-xl bg-[#176A75] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#12344E]"
          >
            Connect Supabase
          </button>
        </div>
      )}

      {feedback && (
        <div className="rounded-xl border border-[#E2E2D9] bg-white px-4 py-3 text-sm text-[#12344E]">
          {feedback}
        </div>
      )}

      {showUpload && (
        <form
          onSubmit={handleUploadSubmit}
          className="space-y-4 rounded-2xl border border-[#E2E2D9] bg-white p-5"
        >
          <h2 className="font-display text-base font-bold text-[#1B2A31]">
            Upload Notes &amp; Assignments (PDF up to 50 MB)
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Document title (e.g. Unit 3 Lecture Notes)"
              className="rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] px-4 py-2.5 text-sm focus:border-[#12344E] focus:outline-none sm:col-span-2"
            />
            <select
              value={uploadBranch}
              onChange={(e) => setUploadBranch(e.target.value)}
              className="rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] px-3 py-2.5 text-sm"
            >
              <option value="CSE">CSE</option>
              <option value="ECE">ECE</option>
              <option value="Both">Both</option>
            </select>
            <select
              value={semester}
              onChange={(e) => setSemester(e.target.value)}
              className="rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] px-3 py-2.5 text-sm"
            >
              {['Semester 1', 'Semester 2', 'Semester 3', 'Semester 4', 'Semester 5', 'Semester 6'].map(
                (s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ),
              )}
            </select>
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] px-3 py-2.5 text-sm"
            >
              {[
                'Data Structures',
                'Database Systems',
                'Digital Electronics',
                'Signals & Systems',
                'Computer Networks',
              ].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <select
              value={docType}
              onChange={(e) => setDocType(e.target.value)}
              className="rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] px-3 py-2.5 text-sm"
            >
              {['Notes', 'Modules', 'PYQs', 'Syllabus', 'Assignments'].map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <select
              value={pubStatus}
              onChange={(e) => setPubStatus(e.target.value)}
              className="rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] px-3 py-2.5 text-sm"
            >
              <option value="Submit for approval">Submit for approval</option>
              <option value="Publish now">Publish now</option>
              <option value="Draft">Draft</option>
            </select>
            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-dashed border-[#12344E]/40 bg-[#F8F7F1] px-4 py-2.5 text-sm text-[#12344E]">
              <span className="truncate">{pdfFile ? pdfFile.name : 'Choose PDF file...'}</span>
              <input
                type="file"
                accept="application/pdf"
                className="hidden"
                onChange={(e) => setPdfFile(e.target.files?.[0] ?? null)}
              />
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowUpload(false)}
              className="min-h-[42px] rounded-xl border border-[#E2E2D9] px-4 py-2 text-sm font-semibold text-[#68777A]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="min-h-[42px] rounded-xl bg-[#12344E] px-5 py-2 text-sm font-semibold text-white hover:bg-[#176A75] disabled:opacity-60"
            >
              {busy ? 'Uploading...' : 'Upload Resource'}
            </button>
          </div>
        </form>
      )}

      {showReview && user?.role === 'admin' && (
        <div className="space-y-3 rounded-2xl border border-[#E2E2D9] bg-white p-5">
          <h2 className="font-display text-base font-bold text-[#1B2A31]">
            Pending Resource Approvals
          </h2>
          {pendingResources.length === 0 ? (
            <p className="text-sm text-[#68777A]">No pending uploads right now.</p>
          ) : (
            pendingResources.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] p-3"
              >
                <div>
                  <div className="font-semibold text-sm text-[#1B2A31]">{item.title}</div>
                  <div className="text-xs text-[#68777A]">
                    {item.branch} · {item.semester} · {item.subject}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleReview(item.id, false)}
                    className="rounded-lg border border-[#E2E2D9] bg-white px-3 py-1.5 text-xs font-semibold text-[#E4895E]"
                  >
                    Reject
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleReview(item.id, true)}
                    className="rounded-lg bg-[#12344E] px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    Publish
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {showQuiz ? (
        <div className="rounded-2xl border border-[#E2E2D9] bg-white p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[#1B2A31]">
                {quizBranch} Engineering Quiz
              </h2>
              <p className="text-xs text-[#68777A]">
                {quizSem} · {quizSubj} · {quizChap}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <select
                value={quizSem}
                onChange={(e) => {
                  const s = e.target.value;
                  const firstSubj = Object.keys(QUIZ_BANK[quizBranch][s])[0];
                  const firstChap = Object.keys(QUIZ_BANK[quizBranch][s][firstSubj])[0];
                  setQuizSem(s);
                  setQuizSubj(firstSubj);
                  setQuizChap(firstChap);
                  setQIndex(0);
                  setScore(0);
                  setQuizFinished(false);
                  setSelectedOpt(null);
                }}
                className="rounded-lg border border-[#E2E2D9] bg-[#F8F7F1] px-2.5 py-1.5 text-xs font-semibold"
              >
                {semesters.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <select
                value={quizSubj}
                onChange={(e) => {
                  const subj = e.target.value;
                  const firstChap = Object.keys(QUIZ_BANK[quizBranch][quizSem][subj])[0];
                  setQuizSubj(subj);
                  setQuizChap(firstChap);
                  setQIndex(0);
                  setScore(0);
                  setQuizFinished(false);
                  setSelectedOpt(null);
                }}
                className="rounded-lg border border-[#E2E2D9] bg-[#F8F7F1] px-2.5 py-1.5 text-xs font-semibold"
              >
                {subjects.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {quizFinished ? (
            <div className="py-6 text-center space-y-3">
              <CheckCircle2 className="mx-auto h-10 w-10 text-[#75B39B]" />
              <div className="font-display text-xl font-bold text-[#1B2A31]">
                Quiz Complete · Score {score} / {activeQuestions.length}
              </div>
              <button
                type="button"
                onClick={() => {
                  setQuizFinished(false);
                  setQIndex(0);
                  setScore(0);
                  setSelectedOpt(null);
                }}
                className="min-h-[42px] rounded-xl bg-[#12344E] px-5 py-2 text-sm font-semibold text-white"
              >
                Try Again
              </button>
            </div>
          ) : activeQuestions[qIndex] ? (
            <div className="space-y-4">
              <div className="text-xs font-semibold text-[#68777A]">
                Question {qIndex + 1} of {activeQuestions.length}
              </div>
              <p className="font-display text-base font-bold text-[#1B2A31]">
                {activeQuestions[qIndex].prompt}
              </p>
              <div className="space-y-2">
                {activeQuestions[qIndex].options.map((opt, idx) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setSelectedOpt(idx)}
                    className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition-colors ${
                      selectedOpt === idx
                        ? 'border-[#12344E] bg-[#EAF2F5] font-semibold text-[#12344E]'
                        : 'border-[#E2E2D9] bg-[#F8F7F1] text-[#1B2A31] hover:bg-white'
                    }`}
                  >
                    <span>{opt}</span>
                  </button>
                ))}
              </div>
              <button
                type="button"
                disabled={selectedOpt === null}
                onClick={() => {
                  const correct =
                    selectedOpt === activeQuestions[qIndex].correctOption;
                  if (correct) setScore((s) => s + 1);
                  setSelectedOpt(null);
                  if (qIndex === activeQuestions.length - 1) {
                    setQuizFinished(true);
                  } else {
                    setQIndex((i) => i + 1);
                  }
                }}
                className="min-h-[42px] rounded-xl bg-[#12344E] px-5 py-2 text-sm font-semibold text-white disabled:opacity-40"
              >
                {qIndex === activeQuestions.length - 1 ? 'Finish Quiz' : 'Next'}
              </button>
            </div>
          ) : null}
        </div>
      ) : (
        <>
          <div className="inline-flex rounded-xl border border-[#E2E2D9] bg-white p-1">
            {(['ALL', 'CSE', 'ECE'] as const).map((b) => (
              <button
                key={b}
                type="button"
                onClick={() => setBranchFilter(b)}
                className={`min-h-[36px] rounded-lg px-4 py-1 text-xs font-semibold ${
                  branchFilter === b
                    ? 'bg-[#12344E] text-white'
                    : 'text-[#68777A] hover:text-[#1B2A31]'
                }`}
              >
                {b === 'ALL' ? 'All Branches' : b}
              </button>
            ))}
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {visibleResources.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-4 rounded-2xl border border-[#E2E2D9] bg-white p-4"
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F0EEE5] text-[#12344E]">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="truncate font-display text-sm font-bold text-[#1B2A31]">
                      {item.title}
                    </h3>
                    <p className="mt-0.5 truncate text-xs text-[#68777A]">
                      {item.semester} · {item.subject} · {item.branch} · {item.type}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDownload(item)}
                  aria-label={`Download ${item.title}`}
                  className="flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] text-[#12344E] hover:bg-[#12344E] hover:text-white"
                >
                  <Download className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
