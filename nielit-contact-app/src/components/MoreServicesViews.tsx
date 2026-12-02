import { useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  Bot,
  Calendar,
  LogIn,
  LogOut,
  Search,
  Send,
  Shield,
  LifeBuoy,
  Upload,
} from 'lucide-react';
import {
  CAMPUS_HERO_IMAGE,
  INITIAL_DEMO_ACCOUNTS,
  mitraLocalReply,
} from '../data/campusData';
import { NielitLogo } from './NielitLogo';
import {
  callCampusMitraApi,
  createLiveLostFound,
  signInSupabaseAccount,
  submitLiveHelpdeskTicket,
} from '../services/supabaseClient';
import type {
  BackendConnectionConfig,
  CalendarItem,
  CampusRole,
  CampusUser,
  HelpdeskTicket,
  LostFoundItem,
} from '../types/campus';

interface MoreServicesViewProps {
  user: CampusUser | null;
  backendConfig: BackendConnectionConfig;
  supabaseClient: SupabaseClient | null;
  lostFound: LostFoundItem[];
  calendar: CalendarItem[];
  tickets: HelpdeskTicket[];
  onSignIn: (user: CampusUser) => void;
  onSignOut: () => void;
  onAddLostFound: (item: LostFoundItem) => void;
  onAddTicket: (ticket: HelpdeskTicket) => void;
  onOpenConnect: () => void;
}

type SubTool = 'menu' | 'signin' | 'lostfound' | 'helpdesk' | 'mitra' | 'events' | 'gallery';

export function MoreServicesView({
  user,
  backendConfig,
  supabaseClient,
  lostFound,
  calendar,
  tickets,
  onSignIn,
  onSignOut,
  onAddLostFound,
  onAddTicket,
  onOpenConnect,
}: MoreServicesViewProps) {
  const [subTool, setSubTool] = useState<SubTool>('menu');

  // Sign In state
  const [role, setRole] = useState<CampusRole>('student');
  const [campusId, setCampusId] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  // Lost & Found state
  const [lfType, setLfType] = useState<'Lost' | 'Found'>('Lost');
  const [lfTitle, setLfTitle] = useState('');
  const [lfLocation, setLfLocation] = useState('');
  const [lfPhoto, setLfPhoto] = useState<File | null>(null);
  const [lfStatus, setLfStatus] = useState<string | null>(null);
  const [lfBusy, setLfBusy] = useState(false);

  // Helpdesk state
  const [hdCat, setHdCat] = useState('Technical');
  const [hdSubject, setHdSubject] = useState('');
  const [hdBody, setHdBody] = useState('');
  const [hdMsg, setHdMsg] = useState<string | null>(null);

  // Mitra Chat state
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState<
    Array<{ fromMitra: boolean; text: string }>
  >([
    {
      fromMitra: true,
      text: 'Namaste! I am Mitra, your NIELIT Gorakhpur campus helper. Ask me about attendance, notices, notes, or campus support.',
    },
  ]);
  const [chatBusy, setChatBusy] = useState(false);

  const isLive = Boolean(supabaseClient);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const idTrim = campusId.trim();
    if (!idTrim || !password) {
      setAuthError('Enter your email/ID and password to continue.');
      return;
    }

    if (supabaseClient) {
      setSigningIn(true);
      try {
        const liveUser = await signInSupabaseAccount(supabaseClient, idTrim, password, role);
        onSignIn(liveUser);
        setSubTool('menu');
        return;
      } catch (err) {
        setAuthError(err instanceof Error ? err.message : 'Sign-in failed.');
        setSigningIn(false);
        return;
      }
    }

    // Demo login matching Flutter PortalSignInScreen
    if (role === 'admin') {
      if (idTrim.toUpperCase() !== 'ADMIN01') {
        setAuthError('Demo Superadmin ID is ADMIN01.');
        return;
      }
      onSignIn({
        displayName: 'Superadmin',
        role: 'admin',
        branch: 'CSE',
        studyPeriod: 'Institute operations',
        campusId: 'ADMIN01',
      });
      setSubTool('menu');
      return;
    }

    const found = INITIAL_DEMO_ACCOUNTS.find(
      (a) => a.id.toUpperCase() === idTrim.toUpperCase(),
    );
    if (!found) {
      setAuthError('Try demo IDs: C2301 (Student CSE), C2302 (Student ECE), F101 (Teacher), ADMIN01.');
      return;
    }
    if (!found.enabled) {
      setAuthError('Access for this ID is currently disabled.');
      return;
    }
    if (found.role !== role) {
      setAuthError(`This ID is assigned as ${found.role}. Select that role.`);
      return;
    }

    onSignIn({
      displayName: found.name,
      role: found.role,
      branch: found.branch,
      studyPeriod:
        found.role === 'student' ? `${found.branch} · Semester 4` : 'Faculty workspace',
      campusId: found.id,
    });
    setSubTool('menu');
  };

  const handleLfSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lfTitle.trim() || !lfLocation.trim()) return;
    setLfBusy(true);
    setLfStatus(null);
    try {
      if (supabaseClient) {
        const { data } = await supabaseClient.auth.getUser();
        if (data.user) {
          const created = await createLiveLostFound(supabaseClient, {
            type: lfType,
            title: lfTitle,
            location: lfLocation,
            photo: lfPhoto,
          });
          onAddLostFound(created);
          setLfStatus('Saved to Supabase & Storage.');
          setLfTitle('');
          setLfLocation('');
          setLfPhoto(null);
          return;
        }
      }
      onAddLostFound({
        id: `lf-${Date.now()}`,
        title: lfTitle.trim(),
        location: `${lfLocation.trim()} · Reported just now`,
        type: lfType,
      });
      setLfStatus('Saved in preview.');
      setLfTitle('');
      setLfLocation('');
      setLfPhoto(null);
    } catch (err) {
      setLfStatus(err instanceof Error ? err.message : 'Failed to submit item.');
    } finally {
      setLfBusy(false);
    }
  };

  const handleHelpdeskSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hdSubject.trim() || !hdBody.trim()) return;
    setHdMsg(null);
    try {
      if (supabaseClient) {
        const { data } = await supabaseClient.auth.getUser();
        if (data.user) {
          await submitLiveHelpdeskTicket(supabaseClient, hdCat, hdSubject, hdBody);
          setHdMsg('Ticket submitted to Supabase.');
        }
      }
      onAddTicket({
        id: `t-${Date.now()}`,
        category: hdCat,
        subject: hdSubject.trim(),
        details: hdBody.trim(),
        createdAt: 'Just now',
        isLive: Boolean(supabaseClient),
      });
      setHdSubject('');
      setHdBody('');
    } catch (err) {
      setHdMsg(err instanceof Error ? err.message : 'Could not submit ticket.');
    }
  };

  const sendMitra = async (override?: string) => {
    const text = (override ?? chatInput).trim();
    if (!text) return;
    setChatMessages((prev) => [...prev, { fromMitra: false, text }]);
    setChatInput('');
    setChatBusy(true);
    try {
      const apiReply = await callCampusMitraApi(backendConfig, supabaseClient, text);
      const reply = apiReply || mitraLocalReply(text);
      setChatMessages((prev) => [...prev, { fromMitra: true, text: reply }]);
    } catch {
      setChatMessages((prev) => [
        ...prev,
        { fromMitra: true, text: mitraLocalReply(text) },
      ]);
    } finally {
      setChatBusy(false);
    }
  };

  if (subTool === 'signin') {
    return (
      <div className="mx-auto max-w-md space-y-5 rounded-3xl border border-[#E2E2D9] bg-white p-6">
        <div className="flex items-start justify-between">
          <div className="flex-1 text-center">
            <div className="mx-auto mb-2 inline-flex">
              <NielitLogo size={54} bare />
            </div>
            <h2 className="font-display text-xl font-bold text-[#1B2A31]">
              NIELIT Gorakhpur
            </h2>
            <p className="text-xs text-[#68777A]">
              {isLive ? 'Supabase Auth active' : 'Demo IDs: C2301, C2302, F101, ADMIN01'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSubTool('menu')}
            className="text-xs font-semibold text-[#12344E] hover:underline"
          >
            Back
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] p-1">
          {(
            [
              { id: 'student', label: 'Student' },
              { id: 'teacher', label: 'Faculty' },
              { id: 'admin', label: 'Admin' },
            ] as const
          ).map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setRole(r.id)}
              className={`min-h-[38px] rounded-lg text-xs font-semibold ${
                role === r.id ? 'bg-[#12344E] text-white' : 'text-[#68777A]'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleLogin} className="space-y-3">
          <input
            type="text"
            value={campusId}
            onChange={(e) => setCampusId(e.target.value)}
            placeholder={isLive ? 'Institutional Email' : 'Campus ID (e.g. C2301 or F101)'}
            className="w-full rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] px-4 py-3 text-sm focus:border-[#12344E] focus:outline-none"
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password (any text in demo mode)"
            className="w-full rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] px-4 py-3 text-sm focus:border-[#12344E] focus:outline-none"
          />
          {authError && <p className="text-xs font-medium text-[#E4895E]">{authError}</p>}
          <button
            type="submit"
            disabled={signingIn}
            className="min-h-[46px] w-full rounded-xl bg-[#12344E] text-sm font-semibold text-white hover:bg-[#176A75]"
          >
            {signingIn ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="overflow-hidden rounded-2xl border border-[#E2E2D9]">
          <img
            src={CAMPUS_HERO_IMAGE}
            alt="NIELIT Gorakhpur campus"
            referrerPolicy="no-referrer"
            className="h-28 w-full object-cover"
          />
        </div>
      </div>
    );
  }

  if (subTool === 'mitra') {
    return (
      <div className="mx-auto max-w-2xl space-y-4 rounded-3xl border border-[#E2E2D9] bg-white p-5">
        <div className="flex items-center justify-between border-b border-[#E2E2D9] pb-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#EAF2F5] text-[#12344E]">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-[#1B2A31]">Mitra Assistant</h2>
              <p className="text-xs text-[#68777A]">
                {backendConfig.apiBaseUrl ? 'Connected to REST API' : 'Campus helper'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSubTool('menu')}
            className="text-xs font-semibold text-[#12344E] hover:underline"
          >
            Back
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {['Attendance', 'Latest notices', 'Notes upload', 'Helpdesk'].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => sendMitra(s)}
              className="rounded-lg border border-[#E2E2D9] bg-[#F8F7F1] px-3 py-1.5 text-xs font-semibold text-[#12344E] hover:bg-[#F0EEE5]"
            >
              {s}
            </button>
          ))}
        </div>

        <div className="max-h-72 space-y-2.5 overflow-y-auto rounded-2xl bg-[#F8F7F1] p-4">
          {chatMessages.map((m, i) => (
            <div
              key={i}
              className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${
                m.fromMitra
                  ? 'border border-[#E2E2D9] bg-white text-[#1B2A31]'
                  : 'ml-auto bg-[#12344E] text-white'
              }`}
            >
              {m.text}
            </div>
          ))}
          {chatBusy && <p className="text-xs text-[#68777A]">Mitra is typing...</p>}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMitra();
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            placeholder="Message Mitra..."
            className="flex-1 rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] px-4 py-2.5 text-sm focus:border-[#12344E] focus:outline-none"
          />
          <button
            type="submit"
            aria-label="Send message"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-[#12344E] text-white hover:bg-[#176A75]"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    );
  }

  if (subTool === 'lostfound') {
    return (
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-[#1B2A31]">
            Lost &amp; Found (Supabase Storage)
          </h2>
          <button
            type="button"
            onClick={() => setSubTool('menu')}
            className="text-xs font-semibold text-[#12344E] hover:underline"
          >
            Back
          </button>
        </div>

        <form
          onSubmit={handleLfSubmit}
          className="grid gap-3 rounded-2xl border border-[#E2E2D9] bg-white p-5 sm:grid-cols-2"
        >
          <select
            value={lfType}
            onChange={(e) => setLfType(e.target.value as 'Lost' | 'Found')}
            className="rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] px-3 py-2.5 text-sm"
          >
            <option value="Lost">Lost</option>
            <option value="Found">Found</option>
          </select>
          <input
            type="text"
            value={lfTitle}
            onChange={(e) => setLfTitle(e.target.value)}
            placeholder="Item name (e.g. Blue calculator)"
            className="rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] px-4 py-2.5 text-sm"
          />
          <input
            type="text"
            value={lfLocation}
            onChange={(e) => setLfLocation(e.target.value)}
            placeholder="Campus location (e.g. Lab B-204)"
            className="rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] px-4 py-2.5 text-sm"
          />
          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-dashed border-[#12344E]/40 bg-[#F8F7F1] px-4 py-2.5 text-xs font-semibold text-[#12344E]">
            <span className="flex items-center gap-2 truncate">
              <Upload className="h-3.5 w-3.5" />
              {lfPhoto ? lfPhoto.name : 'Attach photo (optional)'}
            </span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => setLfPhoto(e.target.files?.[0] ?? null)}
            />
          </label>
          <div className="sm:col-span-2 flex items-center justify-between">
            <span className="text-xs text-[#68777A]">{lfStatus ?? ''}</span>
            <button
              type="submit"
              disabled={lfBusy}
              className="min-h-[42px] rounded-xl bg-[#12344E] px-5 py-2 text-sm font-semibold text-white hover:bg-[#176A75]"
            >
              {lfBusy ? 'Saving...' : 'Submit Report'}
            </button>
          </div>
        </form>

        <div className="grid gap-3 md:grid-cols-2">
          {lostFound.map((item) => (
            <div
              key={item.id}
              className="flex items-center gap-3.5 rounded-2xl border border-[#E2E2D9] bg-white p-4"
            >
              {item.signedPhotoUrl ? (
                <img
                  src={item.signedPhotoUrl}
                  alt={item.title}
                  referrerPolicy="no-referrer"
                  className="h-12 w-12 rounded-xl object-cover"
                />
              ) : (
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#F0EEE5] text-[#12344E]">
                  <Search className="h-5 w-5" />
                </div>
              )}
              <div>
                <div className="font-semibold text-sm text-[#1B2A31]">{item.title}</div>
                <div className="text-xs text-[#68777A]">
                  {item.type} · {item.location}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (subTool === 'helpdesk') {
    return (
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-[#1B2A31]">Helpdesk</h2>
          <button
            type="button"
            onClick={() => setSubTool('menu')}
            className="text-xs font-semibold text-[#12344E] hover:underline"
          >
            Back
          </button>
        </div>

        <form
          onSubmit={handleHelpdeskSubmit}
          className="space-y-3 rounded-2xl border border-[#E2E2D9] bg-white p-5"
        >
          <select
            value={hdCat}
            onChange={(e) => setHdCat(e.target.value)}
            className="w-full rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] px-3 py-2.5 text-sm"
          >
            {['Technical', 'Academic', 'Facilities', 'Other'].map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={hdSubject}
            onChange={(e) => setHdSubject(e.target.value)}
            placeholder="Subject"
            className="w-full rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] px-4 py-2.5 text-sm"
          />
          <textarea
            rows={3}
            value={hdBody}
            onChange={(e) => setHdBody(e.target.value)}
            placeholder="Describe your issue..."
            className="w-full rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] px-4 py-2.5 text-sm"
          />
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#176A75]">{hdMsg ?? ''}</span>
            <button
              type="submit"
              className="min-h-[42px] rounded-xl bg-[#12344E] px-5 py-2 text-sm font-semibold text-white hover:bg-[#176A75]"
            >
              Submit Request
            </button>
          </div>
        </form>

        <div className="space-y-2">
          {tickets.map((t) => (
            <div
              key={t.id}
              className="rounded-2xl border border-[#E2E2D9] bg-white p-4"
            >
              <div className="font-semibold text-sm text-[#1B2A31]">{t.subject}</div>
              <div className="mt-0.5 text-xs text-[#68777A]">
                {t.category} · {t.createdAt}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (subTool === 'events' || subTool === 'gallery') {
    return (
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-[#1B2A31]">
            {subTool === 'events' ? 'Events & Holidays' : 'Campus Gallery'}
          </h2>
          <button
            type="button"
            onClick={() => setSubTool('menu')}
            className="text-xs font-semibold text-[#12344E] hover:underline"
          >
            Back
          </button>
        </div>
        {subTool === 'events' ? (
          <div className="space-y-3">
            {calendar.map((ev) => (
              <div
                key={ev.id}
                className="flex items-center gap-4 rounded-2xl border border-[#E2E2D9] bg-white p-4"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EAF2F5] text-[#12344E]">
                  <Calendar className="h-5 w-5" />
                </div>
                <div>
                  <div className="font-semibold text-sm text-[#1B2A31]">{ev.title}</div>
                  <div className="text-xs text-[#68777A]">
                    {ev.date} · {ev.type} · {ev.details}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="overflow-hidden rounded-3xl border border-[#E2E2D9] bg-white">
            <img
              src={CAMPUS_HERO_IMAGE}
              alt="NIELIT Gorakhpur campus"
              referrerPolicy="no-referrer"
              className="h-64 w-full object-cover"
            />
            <div className="p-4">
              <div className="font-display text-base font-bold text-[#1B2A31]">
                NIELIT Gorakhpur Main Academic Block
              </div>
              <p className="mt-1 text-xs text-[#68777A]">
                Approved campus photos load from the private Supabase gallery bucket when connected.
              </p>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E2E2D9] bg-white p-5">
        <div>
          <h1 className="font-display text-xl font-bold text-[#1B2A31]">
            {user ? user.displayName : 'Campus Connect'}
          </h1>
          <p className="mt-0.5 text-xs text-[#68777A]">
            {user ? `${user.role.toUpperCase()} · ${user.campusId}` : 'Guest preview mode'}
          </p>
        </div>
        {user ? (
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#E2E2D9] px-4 py-2 text-xs font-semibold text-[#1B2A31] hover:bg-[#F0EEE5]"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setSubTool('signin')}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#12344E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#176A75]"
          >
            <LogIn className="h-4 w-4" />
            Student / Faculty Sign In
          </button>
        )}
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {[
          {
            id: 'signin' as const,
            title: 'Student / Faculty Portal',
            desc: isLive ? 'Sign in with Supabase Auth' : 'Preview IDs: C2301, F101, ADMIN01',
            icon: LogIn,
          },
          {
            id: 'lostfound' as const,
            title: 'Lost & Found',
            desc: 'Report items with photo upload to Supabase Storage',
            icon: Search,
          },
          {
            id: 'helpdesk' as const,
            title: 'Help & Support',
            desc: 'Submit support requests to helpdesk_tickets',
            icon: LifeBuoy,
          },
          {
            id: 'mitra' as const,
            title: 'Chatbot Mitra',
            desc: 'Campus information assistant with REST API hook',
            icon: Bot,
          },
          {
            id: 'events' as const,
            title: 'Events & Holidays',
            desc: 'Upcoming campus dates and calendar',
            icon: Calendar,
          },
          {
            id: 'gallery' as const,
            title: 'Gallery',
            desc: 'Campus photography and event albums',
            icon: Shield,
          },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setSubTool(item.id)}
            className="flex items-center gap-4 rounded-2xl border border-[#E2E2D9] bg-white p-4 text-left transition-colors hover:border-[#12344E]"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F0EEE5] text-[#12344E]">
              <item.icon className="h-5 w-5" />
            </div>
            <div>
              <div className="font-display text-sm font-bold text-[#1B2A31]">{item.title}</div>
              <div className="mt-0.5 text-xs text-[#68777A]">{item.desc}</div>
            </div>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2E2D9] bg-white p-4">
        <div className="text-sm text-[#1B2A31]">
          <span className="font-semibold">Flutter APK Code Ready:</span>{' '}
          <span className="text-xs text-[#68777A]">
            Download all updated Dart files and the Release APK build command.
          </span>
        </div>
        <button
          type="button"
          onClick={onOpenConnect}
          className="min-h-[40px] rounded-xl bg-[#12344E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#176A75]"
        >
          Open Export &amp; Keys
        </button>
      </div>
    </div>
  );
}
