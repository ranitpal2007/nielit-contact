import { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FileArchive,
  FileCode2,
  KeyRound,
  RefreshCw,
  Rocket,
  Terminal,
  X,
} from 'lucide-react';
import { FLUTTER_COMPLETE_MAIN_DART } from '../data/flutterCompleteMainDart';
import { buildFlutterPatchFiles } from '../data/flutterPatchFiles';
import {
  checkGitHubBuildStatus,
  downloadAllInOneTxt,
  downloadProjectZip,
  GITHUB_BUILD_APK_WORKFLOW,
  pushProjectToGitHub,
} from '../utils/exportProjectZip';
import type { BackendConnectionConfig } from '../types/campus';

interface FlutterExportModalProps {
  open: boolean;
  config: BackendConnectionConfig;
  onSaveConfig: (next: BackendConnectionConfig) => void;
  onClose: () => void;
}

export function FlutterExportModal({
  open,
  config,
  onSaveConfig,
  onClose,
}: FlutterExportModalProps) {
  const [activeTab, setActiveTab] = useState<'connect' | 'flutter'>('connect');
  const [supabaseUrl, setSupabaseUrl] = useState(config.supabaseUrl);
  const [supabaseKey, setSupabaseKey] = useState(config.supabaseKey);
  const [apiBaseUrl, setApiBaseUrl] = useState(config.apiBaseUrl);
  const [selectedFileIndex, setSelectedFileIndex] = useState(0);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);
  const [downloadMsg, setDownloadMsg] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState<'zip' | 'txt' | 'github' | null>(null);
  const [githubToken, setGithubToken] = useState('');
  const [githubRepoName, setGithubRepoName] = useState('nielit-contact-app');
  const [githubPrivate, setGithubPrivate] = useState(false);
  const [githubProgress, setGithubProgress] = useState<string | null>(null);
  const [githubError, setGithubError] = useState<string | null>(null);
  const [githubResult, setGithubResult] = useState<{
    owner: string;
    repo: string;
    repoUrl: string;
    actionsUrl: string;
    fileCount: number;
  } | null>(null);
  const [buildRunInfo, setBuildRunInfo] = useState<{
    status: string;
    conclusion: string | null;
    runUrl: string;
  } | null>(null);

  const patchFiles = useMemo(
    () =>
      buildFlutterPatchFiles({
        supabaseUrl,
        supabaseKey,
        apiBaseUrl,
      }),
    [supabaseUrl, supabaseKey, apiBaseUrl],
  );

  if (!open) return null;

  const selectedFile = patchFiles[selectedFileIndex] ?? patchFiles[0];

  const handleCopy = async (id: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1600);
  };

  const handleDownloadFile = (fileName: string, content: string) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName.split('/').pop() || 'file.dart';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleZipDownload = async () => {
    setDownloadMsg(null);
    setIsExporting('zip');
    try {
      const result = await downloadProjectZip();
      const sizeKb = Math.max(1, Math.round(result.byteSize / 1024));
      setDownloadMsg(
        `Verified real ZIP downloaded: ${result.filename} (${result.fileCount} files, ${sizeKb} KB). Unzip first before uploading to GitHub.`,
      );
    } catch (err) {
      setDownloadMsg(err instanceof Error ? err.message : 'ZIP creation failed.');
    } finally {
      setIsExporting(null);
    }
  };

  const handleBundleDownload = async () => {
    setDownloadMsg(null);
    setIsExporting('txt');
    try {
      const result = await downloadAllInOneTxt();
      setDownloadMsg(`Downloaded ${result.filename} (${result.fileCount} files).`);
    } catch (err) {
      setDownloadMsg(err instanceof Error ? err.message : 'Bundle creation failed.');
    } finally {
      setIsExporting(null);
    }
  };

  const handleGitHubPush = async (e: React.FormEvent) => {
    e.preventDefault();
    setGithubError(null);
    setGithubResult(null);
    setBuildRunInfo(null);
    setGithubProgress('Starting upload...');
    setIsExporting('github');
    try {
      const res = await pushProjectToGitHub({
        token: githubToken,
        repoName: githubRepoName,
        isPrivate: githubPrivate,
        onProgress: (msg) => setGithubProgress(msg),
      });
      setGithubResult(res);
      setGithubProgress(
        `Uploaded ${res.fileCount} files! GitHub Actions APK build started.`,
      );
      window.setTimeout(() => {
        void handleCheckBuildStatus(res.owner, res.repo);
      }, 2500);
    } catch (err) {
      setGithubError(err instanceof Error ? err.message : 'GitHub push failed.');
      setGithubProgress(null);
    } finally {
      setIsExporting(null);
    }
  };

  const handleCheckBuildStatus = async (owner?: string, repo?: string) => {
    const targetOwner = owner ?? githubResult?.owner;
    const targetRepo = repo ?? githubResult?.repo;
    if (!targetOwner || !targetRepo || !githubToken.trim()) return;
    const info = await checkGitHubBuildStatus({
      token: githubToken,
      owner: targetOwner,
      repo: targetRepo,
    });
    if (info) setBuildRunInfo(info);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveConfig({
      supabaseUrl: supabaseUrl.trim(),
      supabaseKey: supabaseKey.trim(),
      apiBaseUrl: apiBaseUrl.trim(),
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2200);
  };

  const releaseCmd =
    'flutter pub get && flutter build apk --debug';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-[#E2E2D9] bg-[#F8F7F1] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E2E2D9] bg-white px-6 py-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[#1B2A31]">
              Supabase, API &amp; Flutter APK Export
            </h2>
            <p className="text-xs text-[#68777A]">
              Connect your live Supabase project in preview or download the updated Flutter files
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close panel"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-[#E2E2D9] text-[#1B2A31] hover:bg-[#F0EEE5]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center gap-2 border-b border-[#E2E2D9] bg-white px-6 py-2.5">
          <button
            type="button"
            onClick={() => setActiveTab('connect')}
            className={`inline-flex min-h-[38px] items-center gap-2 rounded-xl px-4 py-1.5 text-sm font-semibold whitespace-nowrap transition-colors ${
              activeTab === 'connect'
                ? 'bg-[#12344E] text-white'
                : 'text-[#68777A] hover:bg-[#F0EEE5] hover:text-[#1B2A31]'
            }`}
          >
            <KeyRound className="h-4 w-4" />
            Live Supabase &amp; API
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('flutter')}
            className={`inline-flex min-h-[38px] items-center gap-2 rounded-xl px-4 py-1.5 text-sm font-semibold whitespace-nowrap transition-colors ${
              activeTab === 'flutter'
                ? 'bg-[#12344E] text-white'
                : 'text-[#68777A] hover:bg-[#F0EEE5] hover:text-[#1B2A31]'
            }`}
          >
            <FileCode2 className="h-4 w-4" />
            Android APK &amp; Export
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === 'connect' ? (
            <form onSubmit={handleSave} className="space-y-4">
              <div className="rounded-2xl border border-[#E2E2D9] bg-white p-5 space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#1B2A31]">
                    Supabase Project URL
                  </label>
                  <input
                    type="url"
                    value={supabaseUrl}
                    onChange={(e) => setSupabaseUrl(e.target.value)}
                    placeholder="https://your-project.supabase.co"
                    className="w-full rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] px-4 py-3 text-sm text-[#1B2A31] focus:border-[#12344E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#1B2A31]">
                    Supabase Publishable / Anon Key (Public key only — never service_role)
                  </label>
                  <input
                    type="text"
                    value={supabaseKey}
                    onChange={(e) => setSupabaseKey(e.target.value)}
                    placeholder="sb_publishable_... or eyJhbGci..."
                    className="w-full rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] px-4 py-3 font-mono text-xs text-[#1B2A31] focus:border-[#12344E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#1B2A31]">
                    Custom REST API Base URL (Optional — for Mitra / API endpoints)
                  </label>
                  <input
                    type="url"
                    value={apiBaseUrl}
                    onChange={(e) => setApiBaseUrl(e.target.value)}
                    placeholder="https://api.yourcollege.in"
                    className="w-full rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] px-4 py-3 text-sm text-[#1B2A31] focus:border-[#12344E] focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="submit"
                    className="min-h-[44px] rounded-xl bg-[#12344E] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#176A75]"
                  >
                    Save &amp; Connect Preview
                  </button>
                  {config.supabaseUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setSupabaseUrl('');
                        setSupabaseKey('');
                        setApiBaseUrl('');
                        onSaveConfig({ supabaseUrl: '', supabaseKey: '', apiBaseUrl: '' });
                      }}
                      className="min-h-[44px] rounded-xl border border-[#E2E2D9] bg-white px-4 py-2.5 text-sm font-medium text-[#68777A] hover:text-[#1B2A31]"
                    >
                      Reset to Demo Mode
                    </button>
                  )}
                  {savedNotice && (
                    <span className="text-sm font-medium text-[#176A75]">
                      Saved — preview updated
                    </span>
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-[#E2E2D9] bg-white p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-[#1B2A31]">
                    Supabase Quick Setup (Free Tier)
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy(
                        'sql-setup',
                        `-- Paste in Supabase SQL Editor and click Run
create table if not exists public.branches (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  name text not null
);
insert into public.branches (code, name) values ('CSE','Computer Science & Engineering'),('ECE','Electronics & Communication Engineering') on conflict (code) do nothing;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  role text not null check (role in ('student','teacher','admin')),
  branch_id uuid references public.branches(id),
  enrollment_no text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.notices (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  scope text not null default 'both',
  status text not null default 'published',
  published_by uuid references auth.users(id),
  published_at timestamptz default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.academic_resources (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  scope text not null default 'both',
  semester_label text not null,
  subject_label text not null,
  document_type text not null default 'notes',
  academic_year text not null default '2026-27',
  file_path text not null,
  status text not null default 'pending',
  uploaded_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create table if not exists public.lost_found (
  id uuid primary key default gen_random_uuid(),
  report_type text not null,
  title text not null,
  location text,
  photo_path text,
  reported_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create table if not exists public.helpdesk_tickets (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid references auth.users(id),
  category text not null,
  subject text not null,
  message text not null,
  created_at timestamptz not null default now()
);

insert into storage.buckets (id, name, public) values
  ('academic-resources', 'academic-resources', false),
  ('gallery', 'gallery', false),
  ('lost-found', 'lost-found', false)
on conflict (id) do nothing;`,
                      )
                    }
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#E2E2D9] px-3 py-1 text-xs font-semibold text-[#12344E] hover:bg-[#F0EEE5]"
                  >
                    {copiedId === 'sql-setup' ? (
                      <Check className="h-3.5 w-3.5 text-[#176A75]" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {copiedId === 'sql-setup' ? 'SQL Copied!' : 'Copy Supabase SQL Script'}
                  </button>
                </div>
                <ul className="space-y-1.5 text-sm text-[#68777A]">
                  <li>1. Create a free project on <span className="font-semibold text-[#12344E]">supabase.com</span>, open <strong>SQL Editor</strong>, paste &amp; run the copied SQL script above.</li>
                  <li>2. Paste your <strong>Project URL</strong> &amp; <strong>Publishable/Anon Key</strong> in the fields above and click <strong>Save &amp; Connect Preview</strong>.</li>
                  <li>3. Create a Teacher/Admin user in Supabase Auth + <code className="font-mono text-xs text-[#12344E]">profiles</code>, sign in via <strong>More</strong>, and upload real PDFs in <strong>Notes</strong>.</li>
                </ul>
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              <form
                onSubmit={handleGitHubPush}
                className="rounded-2xl border-2 border-[#176A75]/40 bg-white p-5 space-y-3.5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="flex items-center gap-2 font-display text-sm font-bold text-[#12344E]">
                      <Rocket className="h-4 w-4 text-[#176A75]" />
                      1-Click GitHub Push &amp; Cloud APK (Best for Phone — No Unzip!)
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#68777A]">
                      On Android phones, GitHub&apos;s manual upload button cannot upload folders. Instead, create a token (check <strong>repo</strong> + <strong>workflow</strong>), paste it below, and tap <strong>Push &amp; Build APK</strong> — all files + workflow upload automatically and compile <code className="font-mono text-[#12344E]">app-debug.apk</code> in ~3 minutes.
                    </p>
                  </div>
                  <a
                    href="https://github.com/settings/tokens/new?scopes=repo,workflow&description=NIELIT-Contact-APK"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#176A75] bg-[#EAF2F5] px-3 py-1.5 text-xs font-semibold text-[#12344E] hover:bg-[#DCEBF0]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Get GitHub Token
                  </a>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#1B2A31]">
                      GitHub Personal Access Token
                    </label>
                    <input
                      type="password"
                      required
                      value={githubToken}
                      onChange={(e) => setGithubToken(e.target.value)}
                      placeholder="ghp_... or github_pat_..."
                      className="w-full rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] px-3.5 py-2.5 font-mono text-xs text-[#1B2A31] focus:border-[#12344E] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#1B2A31]">
                      Repository Name
                    </label>
                    <input
                      type="text"
                      required
                      value={githubRepoName}
                      onChange={(e) => setGithubRepoName(e.target.value)}
                      placeholder="nielit-contact-app"
                      className="w-full rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] px-3.5 py-2.5 font-mono text-xs text-[#1B2A31] focus:border-[#12344E] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label className="inline-flex items-center gap-2 text-xs text-[#68777A]">
                    <input
                      type="checkbox"
                      checked={githubPrivate}
                      onChange={(e) => setGithubPrivate(e.target.checked)}
                      className="h-4 w-4 rounded border-[#E2E2D9] accent-[#12344E]"
                    />
                    Make repository private (token is never saved)
                  </label>

                  <button
                    type="submit"
                    disabled={isExporting !== null || !githubToken.trim()}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#12344E] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#176A75] disabled:opacity-60"
                  >
                    <Rocket className="h-4 w-4" />
                    {isExporting === 'github'
                      ? 'Uploading to GitHub...'
                      : 'Push All Files & Start APK Build'}
                  </button>
                </div>

                {githubProgress && (
                  <div className="rounded-xl bg-[#EAF2F5] px-3.5 py-2.5 text-xs font-semibold text-[#12344E]">
                    {githubProgress}
                  </div>
                )}

                {githubError && (
                  <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                    {githubError}
                  </div>
                )}

                {githubResult && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#176A75]/30 bg-[#F8F7F1] p-3">
                    <div className="text-xs text-[#1B2A31]">
                      <strong>Repo Ready:</strong> {githubResult.owner}/{githubResult.repo}
                      {buildRunInfo && (
                        <span className="ml-2 font-semibold text-[#176A75]">
                          • Build: {buildRunInfo.conclusion ?? buildRunInfo.status}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleCheckBuildStatus()}
                        className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#E2E2D9] bg-white px-3 py-1 text-xs font-semibold text-[#12344E] hover:bg-[#F0EEE5]"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Check Status
                      </button>
                      <a
                        href={buildRunInfo?.runUrl || githubResult.actionsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-[#176A75] px-3.5 py-1 text-xs font-semibold text-white hover:bg-[#12344E]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Open APK Download Page
                      </a>
                    </div>
                  </div>
                )}
              </form>

              <div className="rounded-2xl border border-[#176A75]/30 bg-white p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-sm font-bold text-[#1B2A31]">
                      Option 2: Download Full Project ZIP (<code className="font-mono text-[#12344E]">NIELIT_Contact_App.zip</code>)
                    </h3>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#68777A]">
                      Use on PC or with <code className="font-mono text-[#12344E]">git push</code>: unzip first, then push all files inside <code className="font-mono text-[#12344E]">nielit-contact-app/</code> to GitHub (do not upload the raw <code className="font-mono text-[#12344E]">.zip</code> to Copilot Chat).
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={isExporting !== null}
                      onClick={() => void handleZipDownload()}
                      className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#176A75] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#12344E] disabled:opacity-60"
                    >
                      <FileArchive className="h-4 w-4" />
                      {isExporting === 'zip' ? 'Building ZIP...' : 'Download Project ZIP'}
                    </button>
                    <button
                      type="button"
                      disabled={isExporting !== null}
                      onClick={() => void handleBundleDownload()}
                      className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] px-3.5 py-2 text-xs font-semibold text-[#12344E] transition-colors hover:bg-[#F0EEE5] disabled:opacity-60"
                    >
                      <Download className="h-4 w-4" />
                      {isExporting === 'txt' ? 'Building .txt...' : '1-File .txt'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopy('gh-workflow', GITHUB_BUILD_APK_WORKFLOW)}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E2E2D9] bg-white px-3 py-2 text-xs font-semibold text-[#12344E] transition-colors hover:bg-[#F0EEE5]"
                    >
                      {copiedId === 'gh-workflow' ? (
                        <Check className="h-3.5 w-3.5 text-[#176A75]" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      {copiedId === 'gh-workflow' ? 'Copied Workflow!' : 'Copy build-apk.yml'}
                    </button>
                  </div>
                </div>
                {downloadMsg && (
                  <p className="rounded-xl bg-[#EAF2F5] px-3 py-2 text-xs font-semibold text-[#12344E]">
                    {downloadMsg}
                  </p>
                )}
                <pre className="overflow-x-auto rounded-xl bg-[#12344E] p-3 font-mono text-[11px] leading-relaxed text-[#DDEBEA]">
{`npm install && npm install @capacitor/core @capacitor/cli @capacitor/android
npm run build && npx cap add android && npx cap sync android && npx cap open android`}
                </pre>
              </div>

              <div className="rounded-2xl border border-[#12344E]/30 bg-white p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-sm font-bold text-[#1B2A31]">
                      Option 3: 1-File Flutter App (<code className="font-mono text-[#12344E]">main.dart</code>) — For Copilot Chat
                    </h3>
                    <p className="mt-0.5 text-xs text-[#68777A]">
                      Single standalone file (~24 KB). Upload ONLY this <code className="font-mono text-[#12344E]">main.dart</code> file (never a <code className="font-mono text-[#12344E]">.zip</code>) to Copilot if using Flutter.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopy('complete-main-dart', FLUTTER_COMPLETE_MAIN_DART)}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] px-3.5 py-2 text-xs font-semibold text-[#12344E] hover:bg-[#F0EEE5]"
                    >
                      {copiedId === 'complete-main-dart' ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                      {copiedId === 'complete-main-dart' ? 'Copied main.dart' : 'Copy main.dart'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadFile('main.dart', FLUTTER_COMPLETE_MAIN_DART)}
                      className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#12344E] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#176A75]"
                    >
                      <Download className="h-4 w-4" />
                      Download main.dart (1 File)
                    </button>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-[#E2E2D9] bg-white p-4">
                <div className="mb-2 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#1B2A31]">
                    <Terminal className="h-4 w-4 text-[#176A75]" />
                    Fast-Opening Release APK Command (Run in your Flutter folder)
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy('cmd', releaseCmd)}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#E2E2D9] px-3 py-1 text-xs font-semibold text-[#12344E] hover:bg-[#F0EEE5]"
                  >
                    {copiedId === 'cmd' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedId === 'cmd' ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <pre className="overflow-x-auto rounded-xl bg-[#12344E] p-3 font-mono text-xs text-[#DDEBEA]">
                  {releaseCmd}
                </pre>
                <p className="mt-2 text-xs text-[#68777A]">
                  Also add <code className="font-mono text-[#12344E]">http: ^1.6.0</code> under <code className="font-mono text-[#12344E]">dependencies:</code> in <code className="font-mono text-[#12344E]">pubspec.yaml</code>.
                </p>
              </div>

              <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
                <div className="space-y-1.5">
                  {patchFiles.map((file, idx) => (
                    <button
                      key={file.path}
                      type="button"
                      onClick={() => setSelectedFileIndex(idx)}
                      className={`w-full rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                        idx === selectedFileIndex
                          ? 'border-[#12344E] bg-[#12344E] text-white'
                          : 'border-[#E2E2D9] bg-white text-[#1B2A31] hover:bg-[#F0EEE5]'
                      }`}
                    >
                      <div className="truncate font-mono text-xs font-semibold">
                        {file.path}
                      </div>
                      <div
                        className={`mt-0.5 truncate text-xs ${
                          idx === selectedFileIndex ? 'text-[#DDEBEA]' : 'text-[#68777A]'
                        }`}
                      >
                        {file.title}
                      </div>
                    </button>
                  ))}
                </div>

                <div className="flex min-w-0 flex-col rounded-2xl border border-[#E2E2D9] bg-white p-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-mono text-xs font-bold text-[#12344E]">
                        {selectedFile.path}
                      </p>
                      <p className="text-xs text-[#68777A]">{selectedFile.summary}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopy(selectedFile.path, selectedFile.content)}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#E2E2D9] px-3 py-1 text-xs font-semibold text-[#12344E] hover:bg-[#F0EEE5]"
                      >
                        {copiedId === selectedFile.path ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        {copiedId === selectedFile.path ? 'Copied' : 'Copy'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleDownloadFile(selectedFile.path, selectedFile.content)
                        }
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#12344E] px-3 py-1 text-xs font-semibold text-white hover:bg-[#176A75]"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Download
                      </button>
                    </div>
                  </div>
                  <pre className="max-h-[360px] flex-1 overflow-auto rounded-xl bg-[#1B2A31] p-4 font-mono text-xs leading-relaxed text-[#F8F7F1]">
                    {selectedFile.content}
                  </pre>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
