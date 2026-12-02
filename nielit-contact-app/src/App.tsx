import { useCallback, useEffect, useMemo, useState } from 'react';
import { Bell, BookOpen, FileText, Home, Library, Menu, Sparkles } from 'lucide-react';
import { AiCampusStudioView } from './components/AiCampusStudioView';
import { FirebaseProvider } from './components/FirebaseProvider';
import { FlutterExportModal } from './components/FlutterExportModal';
import { LibraryView } from './components/LibraryView';
import { MoreServicesView } from './components/MoreServicesViews';
import { NielitLogo } from './components/NielitLogo';
import { PortalIntroSplash } from './components/PortalIntroSplash';
import { CoursesView, HomeView, NotesAndToolsView, NoticesView } from './components/PortalViews';
import { PWAInstallButton } from './components/PWAInstallButton';
import {
  INITIAL_CALENDAR,
  INITIAL_LOST_FOUND,
  INITIAL_NOTES,
  INITIAL_NOTICES,
} from './data/campusData';
import {
  fetchLiveNotices,
  fetchPendingResources,
  fetchPublishedResources,
  getSupabaseClient,
  loadSavedBackendConfig,
  saveBackendConfig,
} from './services/supabaseClient';
import type {
  AcademicResourceItem,
  AppTab,
  BackendConnectionConfig,
  CampusUser,
  HelpdeskTicket,
  LostFoundItem,
  NoticeItem,
} from './types/campus';

const NAV_ITEMS: Array<{ id: AppTab; label: string; icon: typeof Home }> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'courses', label: 'Courses', icon: BookOpen },
  { id: 'notices', label: 'Notices', icon: Bell },
  { id: 'notes', label: 'Notes', icon: FileText },
  { id: 'library', label: 'Library', icon: Library },
  { id: 'ai3d', label: 'AI & 3D', icon: Sparkles },
  { id: 'more', label: 'More', icon: Menu },
];

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [user, setUser] = useState<CampusUser | null>(null);
  const [backendConfig, setBackendConfig] = useState<BackendConnectionConfig>(() =>
    loadSavedBackendConfig(),
  );
  const [exportOpen, setExportOpen] = useState(false);

  const [notices, setNotices] = useState<NoticeItem[]>(INITIAL_NOTICES);
  const [resources, setResources] = useState<AcademicResourceItem[]>(INITIAL_NOTES);
  const [pendingResources, setPendingResources] = useState<AcademicResourceItem[]>([]);
  const [lostFound, setLostFound] = useState<LostFoundItem[]>(INITIAL_LOST_FOUND);
  const [tickets, setTickets] = useState<HelpdeskTicket[]>([
    {
      id: 't1',
      category: 'Technical',
      subject: 'Timetable correction',
      details: 'Sample ticket preview',
      createdAt: 'Open',
    },
  ]);

  const supabaseClient = useMemo(
    () => getSupabaseClient(backendConfig),
    [backendConfig],
  );
  const isLiveConnected = Boolean(supabaseClient);

  const refreshSupabaseData = useCallback(async () => {
    if (!supabaseClient) {
      setResources(INITIAL_NOTES);
      setPendingResources([]);
      setNotices(INITIAL_NOTICES);
      return;
    }

    try {
      const { data: sessionData } = await supabaseClient.auth.getSession();
      if (sessionData.session) {
        const liveRes = await fetchPublishedResources(supabaseClient, user?.branch);
        if (liveRes.length > 0) setResources(liveRes);
        if (user?.role === 'admin') {
          const pending = await fetchPendingResources(supabaseClient);
          setPendingResources(pending);
        }
        const liveNotices = await fetchLiveNotices(supabaseClient);
        if (liveNotices.length > 0) setNotices(liveNotices);
      }
    } catch {
      // Keep graceful preview data when tables or session are not yet provisioned
    }
  }, [supabaseClient, user]);

  useEffect(() => {
    void refreshSupabaseData();
  }, [refreshSupabaseData]);

  const handleSaveConfig = (next: BackendConnectionConfig) => {
    saveBackendConfig(next);
    setBackendConfig(next);
  };

  const handleSignOut = async () => {
    if (supabaseClient) {
      await supabaseClient.auth.signOut();
    }
    setUser(null);
    setActiveTab('home');
  };

  return (
    <FirebaseProvider>
    <div className="relative min-h-screen bg-[#F8F7F1] text-[#1B2A31]">
      {showSplash && <PortalIntroSplash onComplete={() => setShowSplash(false)} />}

      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-0 h-44 overflow-hidden"
      >
        <svg
          viewBox="0 0 1440 220"
          preserveAspectRatio="none"
          className="h-full w-full"
        >
          <defs>
            <linearGradient id="nielitTopWave" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#12344E" stopOpacity="0.16" />
              <stop offset="55%" stopColor="#176A75" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#12344E" stopOpacity="0.24" />
            </linearGradient>
          </defs>
          <path
            d="M0,0 L1440,0 L1440,128 C1220,188 980,76 690,124 C420,168 200,92 0,136 Z"
            fill="url(#nielitTopWave)"
          />
          <path
            d="M0,0 L1440,0 L1440,86 C1180,142 860,42 540,94 C280,136 120,66 0,92 Z"
            fill="#12344E"
            fillOpacity="0.12"
          />
        </svg>
      </div>

      <header className="sticky top-0 z-30 border-b border-[#E2E2D9]/80 bg-white/75 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="inline-flex items-center gap-2.5 font-display text-lg font-extrabold tracking-tight text-[#12344E] whitespace-nowrap shrink-0"
          >
            <NielitLogo size={32} bare />
            <span>NIELIT Contact</span>
          </button>

          <nav className="hidden items-center gap-4 md:flex lg:gap-6">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`whitespace-nowrap shrink-0 text-sm font-semibold transition-colors ${
                  activeTab === item.id
                    ? 'text-[#12344E] underline decoration-2 underline-offset-8'
                    : 'text-[#68777A] hover:text-[#12344E]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton />
            <button
              type="button"
              onClick={() => setExportOpen(true)}
              className="min-h-[40px] rounded-xl bg-[#12344E] px-4 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-colors hover:bg-[#176A75]"
            >
              Connect &amp; Export
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-6xl px-4 pb-24 pt-6 sm:px-6 md:pb-12">
        {activeTab === 'home' && (
          <HomeView
            user={user}
            notices={notices}
            onOpenTab={setActiveTab}
            onOpenSignIn={() => setActiveTab('more')}
            onOpenMitra={() => setActiveTab('more')}
            onOpenUpload={() => setActiveTab('notes')}
          />
        )}

        {activeTab === 'courses' && (
          <CoursesView branch={user?.role === 'student' ? user.branch : undefined} />
        )}

        {activeTab === 'notices' && (
          <NoticesView
            notices={notices}
            canPost={user?.role === 'teacher' || user?.role === 'admin'}
            supabaseClient={supabaseClient}
            onNoticeAdded={(item) => setNotices((prev) => [item, ...prev])}
          />
        )}

        {activeTab === 'notes' && (
          <NotesAndToolsView
            user={user}
            resources={resources}
            pendingResources={pendingResources}
            supabaseClient={supabaseClient}
            isLiveConnected={isLiveConnected}
            onRefreshResources={refreshSupabaseData}
            onAddDemoResource={(item) => setResources((prev) => [item, ...prev])}
            onOpenConnect={() => setExportOpen(true)}
          />
        )}

        {activeTab === 'library' && <LibraryView user={user} />}

        {activeTab === 'ai3d' && <AiCampusStudioView />}

        {activeTab === 'more' && (
          <MoreServicesView
            user={user}
            backendConfig={backendConfig}
            supabaseClient={supabaseClient}
            lostFound={lostFound}
            calendar={INITIAL_CALENDAR}
            tickets={tickets}
            onSignIn={(loggedUser) => {
              setUser(loggedUser);
              setActiveTab('home');
            }}
            onSignOut={handleSignOut}
            onAddLostFound={(item) => setLostFound((prev) => [item, ...prev])}
            onAddTicket={(ticket) => setTickets((prev) => [ticket, ...prev])}
            onOpenConnect={() => setExportOpen(true)}
          />
        )}
      </main>

      <nav className="fixed bottom-0 left-0 right-0 z-30 grid h-16 grid-cols-7 border-t border-[#E2E2D9] bg-white/95 backdrop-blur-md md:hidden">
        {NAV_ITEMS.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center gap-1 px-0.5 text-[9.5px] font-semibold ${
                active ? 'text-[#12344E]' : 'text-[#68777A]'
              }`}
            >
              <item.icon className="h-[18px] w-[18px] shrink-0" />
              <span className="max-w-full truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <FlutterExportModal
        open={exportOpen}
        config={backendConfig}
        onSaveConfig={handleSaveConfig}
        onClose={() => setExportOpen(false)}
      />
    </div>
    </FirebaseProvider>
  );
}
