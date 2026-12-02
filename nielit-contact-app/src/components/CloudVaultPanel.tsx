import { useCallback, useEffect, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { BookmarkPlus, CheckCircle2, Database, LogIn, LogOut, Trash2 } from 'lucide-react';
import { OperationType, db, handleFirestoreError } from '../lib/firebase';
import { useFirebase } from './FirebaseProvider';

interface BookmarkRow {
  id: string;
  ownerUid: string;
  title: string;
  category: string;
  summary: string;
  branch: 'CSE' | 'ECE' | 'General';
}

interface StudyLogRow {
  id: string;
  ownerUid: string;
  subject: string;
  notes: string;
  status: 'active' | 'completed';
}

interface SqlRecordRow {
  id: number;
  title: string;
  branch: string;
  category: string;
  content: string;
  createdAt: string;
}

export function CloudVaultPanel() {
  const { user, authReady, getToken, signInWithGoogle, signOut, authError } =
    useFirebase();

  const [bookmarks, setBookmarks] = useState<BookmarkRow[]>([]);
  const [studyLogs, setStudyLogs] = useState<StudyLogRow[]>([]);
  const [sqlRecords, setSqlRecords] = useState<SqlRecordRow[]>([]);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const [bmTitle, setBmTitle] = useState('');
  const [bmSummary, setBmSummary] = useState('');
  const [bmBranch, setBmBranch] = useState<'CSE' | 'ECE' | 'General'>('CSE');

  const [sqlTitle, setSqlTitle] = useState('');
  const [sqlCategory, setSqlCategory] = useState('Study Note');
  const [sqlBranch, setSqlBranch] = useState('CSE');
  const [sqlContent, setSqlContent] = useState('');
  const [sqlBusy, setSqlBusy] = useState(false);

  const [logSubject, setLogSubject] = useState('');
  const [logNotes, setLogNotes] = useState('');

  const loadSqlRecords = useCallback(async () => {
    if (!user) {
      setSqlRecords([]);
      return;
    }
    try {
      const token = await getToken();
      if (!token) return;
      const resp = await fetch('/api/sql/records', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await resp.json();
      if (!resp.ok) {
        setStatusMsg(data.error || 'Could not load Cloud SQL records.');
        return;
      }
      setSqlRecords(Array.isArray(data.records) ? data.records : []);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'SQL fetch error.');
    }
  }, [getToken, user]);

  useEffect(() => {
    if (!authReady || !user) {
      setBookmarks([]);
      setStudyLogs([]);
      setSqlRecords([]);
      return;
    }

    const bmQuery = query(
      collection(db, 'bookmarks'),
      where('ownerUid', '==', user.uid),
    );
    const unsubBm = onSnapshot(
      bmQuery,
      (snap) => {
        const list: BookmarkRow[] = snap.docs.map((d) => {
          const v = d.data();
          return {
            id: d.id,
            ownerUid: String(v.ownerUid ?? user.uid),
            title: String(v.title ?? ''),
            category: String(v.category ?? 'Notes'),
            summary: String(v.summary ?? ''),
            branch: (v.branch as 'CSE' | 'ECE' | 'General') || 'CSE',
          };
        });
        setBookmarks(list);
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, 'bookmarks');
        } catch (wrapped) {
          setStatusMsg(wrapped instanceof Error ? wrapped.message : 'Firestore read error');
        }
      },
    );

    const logQuery = query(
      collection(db, 'studyLogs'),
      where('ownerUid', '==', user.uid),
    );
    const unsubLogs = onSnapshot(
      logQuery,
      (snap) => {
        const list: StudyLogRow[] = snap.docs.map((d) => {
          const v = d.data();
          return {
            id: d.id,
            ownerUid: String(v.ownerUid ?? user.uid),
            subject: String(v.subject ?? ''),
            notes: String(v.notes ?? ''),
            status: v.status === 'completed' ? 'completed' : 'active',
          };
        });
        setStudyLogs(list);
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, 'studyLogs');
        } catch (wrapped) {
          setStatusMsg(wrapped instanceof Error ? wrapped.message : 'Firestore read error');
        }
      },
    );

    void loadSqlRecords();

    return () => {
      unsubBm();
      unsubLogs();
    };
  }, [authReady, loadSqlRecords, user]);

  const handleCreateBookmark = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !bmTitle.trim() || !bmSummary.trim()) return;
    const docId = `bm_${Date.now()}`;
    const path = `bookmarks/${docId}`;
    try {
      await setDoc(doc(db, 'bookmarks', docId), {
        id: docId,
        ownerUid: user.uid,
        title: bmTitle.trim().slice(0, 140),
        category: 'AI Insight',
        summary: bmSummary.trim().slice(0, 2000),
        branch: bmBranch,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setBmTitle('');
      setBmSummary('');
      setStatusMsg('Saved to Firestore.');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, path);
      } catch (wrapped) {
        setStatusMsg(wrapped instanceof Error ? wrapped.message : 'Could not save bookmark.');
      }
    }
  };

  const handleDeleteBookmark = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'bookmarks', id));
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, `bookmarks/${id}`);
      } catch (wrapped) {
        setStatusMsg(wrapped instanceof Error ? wrapped.message : 'Delete failed.');
      }
    }
  };

  const handleCreateStudyLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !logSubject.trim() || !logNotes.trim()) return;
    const docId = `log_${Date.now()}`;
    try {
      await setDoc(doc(db, 'studyLogs', docId), {
        id: docId,
        ownerUid: user.uid,
        subject: logSubject.trim().slice(0, 120),
        notes: logNotes.trim().slice(0, 1500),
        status: 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setLogSubject('');
      setLogNotes('');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, `studyLogs/${docId}`);
      } catch (wrapped) {
        setStatusMsg(wrapped instanceof Error ? wrapped.message : 'Could not create study log.');
      }
    }
  };

  const handleCompleteStudyLog = async (id: string) => {
    try {
      await updateDoc(doc(db, 'studyLogs', id), {
        status: 'completed',
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, `studyLogs/${id}`);
      } catch (wrapped) {
        setStatusMsg(wrapped instanceof Error ? wrapped.message : 'Could not update study log.');
      }
    }
  };

  const handleCreateSqlRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !sqlTitle.trim() || !sqlContent.trim()) return;
    setSqlBusy(true);
    setStatusMsg(null);
    try {
      const token = await getToken();
      if (!token) throw new Error('Missing Firebase auth token.');
      const resp = await fetch('/api/sql/records', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: sqlTitle.trim(),
          branch: sqlBranch,
          category: sqlCategory,
          content: sqlContent.trim(),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Failed to save record.');
      setSqlTitle('');
      setSqlContent('');
      await loadSqlRecords();
      setStatusMsg('Saved to Cloud SQL PostgreSQL.');
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Failed to save SQL record.');
    } finally {
      setSqlBusy(false);
    }
  };

  const handleDeleteSqlRecord = async (id: number) => {
    try {
      const token = await getToken();
      if (!token) return;
      const resp = await fetch(`/api/sql/records/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (resp.ok) {
        await loadSqlRecords();
      }
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E2E2D9] bg-white p-5">
        <div>
          <h2 className="font-display text-lg font-bold text-[#1B2A31]">
            Google Account · Firestore &amp; PostgreSQL Vault
          </h2>
          <p className="mt-0.5 text-xs text-[#68777A]">
            {user
              ? `Signed in as ${user.displayName || user.email}`
              : 'Sign in with Google to save personal study notes to Firestore and Cloud SQL.'}
          </p>
        </div>

        {user ? (
          <button
            type="button"
            onClick={signOut}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#E2E2D9] px-4 py-2 text-xs font-semibold text-[#12344E] hover:bg-[#F8F7F1]"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        ) : (
          <button
            type="button"
            onClick={signInWithGoogle}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#12344E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#176A75]"
          >
            <LogIn className="h-4 w-4" />
            Continue with Google
          </button>
        )}
      </div>

      {(authError || statusMsg) && (
        <div className="rounded-xl border border-[#E2E2D9] bg-white px-4 py-2.5 text-xs font-medium text-[#12344E]">
          {authError || statusMsg}
        </div>
      )}

      {user && (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Cloud SQL PostgreSQL Records */}
          <div className="space-y-4 rounded-2xl border border-[#E2E2D9] bg-white p-5">
            <div className="flex items-center gap-2">
              <Database className="h-5 w-5 text-[#176A75]" />
              <h3 className="font-display text-base font-bold text-[#1B2A31]">
                Cloud SQL (PostgreSQL) Records
              </h3>
            </div>

            <form onSubmit={handleCreateSqlRecord} className="space-y-3">
              <input
                type="text"
                value={sqlTitle}
                onChange={(e) => setSqlTitle(e.target.value)}
                placeholder="Record title (e.g. DBMS Normalization Notes)"
                className="w-full rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] px-3.5 py-2.5 text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={sqlBranch}
                  onChange={(e) => setSqlBranch(e.target.value)}
                  className="rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] px-3 py-2 text-sm"
                >
                  <option value="CSE">CSE</option>
                  <option value="ECE">ECE</option>
                  <option value="General">General</option>
                </select>
                <select
                  value={sqlCategory}
                  onChange={(e) => setSqlCategory(e.target.value)}
                  className="rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] px-3 py-2 text-sm"
                >
                  <option value="Study Note">Study Note</option>
                  <option value="Assignment">Assignment</option>
                  <option value="Lab Task">Lab Task</option>
                  <option value="Doc Summary">Doc Summary</option>
                </select>
              </div>
              <textarea
                rows={2}
                value={sqlContent}
                onChange={(e) => setSqlContent(e.target.value)}
                placeholder="Details or formula summary..."
                className="w-full rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] px-3.5 py-2.5 text-sm"
              />
              <button
                type="submit"
                disabled={sqlBusy}
                className="min-h-[40px] w-full rounded-xl bg-[#12344E] text-xs font-semibold text-white hover:bg-[#176A75]"
              >
                {sqlBusy ? 'Saving...' : 'Save to PostgreSQL'}
              </button>
            </form>

            <div className="space-y-2">
              {sqlRecords.length === 0 ? (
                <p className="text-xs text-[#68777A]">No PostgreSQL records yet.</p>
              ) : (
                sqlRecords.map((rec) => (
                  <div
                    key={rec.id}
                    className="flex items-start justify-between gap-3 rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] p-3"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-[#1B2A31]">{rec.title}</div>
                      <div className="text-[11px] font-semibold text-[#176A75]">
                        {rec.branch} · {rec.category}
                      </div>
                      <p className="mt-1 text-xs text-[#46575D]">{rec.content}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteSqlRecord(rec.id)}
                      aria-label="Delete SQL record"
                      className="text-[#68777A] hover:text-[#E4895E]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Firestore Personal Bookmarks & Study Milestones */}
          <div className="space-y-4 rounded-2xl border border-[#E2E2D9] bg-white p-5">
            <div className="flex items-center gap-2">
              <BookmarkPlus className="h-5 w-5 text-[#E5A044]" />
              <h3 className="font-display text-base font-bold text-[#1B2A31]">
                Firestore Bookmarks &amp; Study Milestones
              </h3>
            </div>

            <form onSubmit={handleCreateBookmark} className="space-y-2.5">
              <input
                type="text"
                value={bmTitle}
                onChange={(e) => setBmTitle(e.target.value)}
                placeholder="Bookmark title (e.g. Unit 4 OS Scheduling)"
                className="w-full rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] px-3.5 py-2 text-sm"
              />
              <div className="flex gap-2">
                <select
                  value={bmBranch}
                  onChange={(e) =>
                    setBmBranch(e.target.value as 'CSE' | 'ECE' | 'General')
                  }
                  className="rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] px-3 py-2 text-sm"
                >
                  <option value="CSE">CSE</option>
                  <option value="ECE">ECE</option>
                  <option value="General">General</option>
                </select>
                <input
                  type="text"
                  value={bmSummary}
                  onChange={(e) => setBmSummary(e.target.value)}
                  placeholder="Key takeaway or reference..."
                  className="flex-1 rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] px-3.5 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                className="min-h-[38px] w-full rounded-xl bg-[#176A75] text-xs font-semibold text-white hover:bg-[#12344E]"
              >
                Save Bookmark to Firestore
              </button>
            </form>

            <div className="space-y-2">
              {bookmarks.map((bm) => (
                <div
                  key={bm.id}
                  className="flex items-start justify-between gap-2 rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] p-3"
                >
                  <div>
                    <div className="font-semibold text-sm text-[#1B2A31]">{bm.title}</div>
                    <div className="text-[11px] font-semibold text-[#176A75]">
                      {bm.branch} · {bm.category}
                    </div>
                    <p className="mt-1 text-xs text-[#46575D]">{bm.summary}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteBookmark(bm.id)}
                    aria-label="Delete bookmark"
                    className="text-[#68777A] hover:text-[#E4895E]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>

            <form
              onSubmit={handleCreateStudyLog}
              className="space-y-2 border-t border-[#E2E2D9] pt-4"
            >
              <div className="text-xs font-bold text-[#12344E]">
                Add Study Milestone
              </div>
              <input
                type="text"
                value={logSubject}
                onChange={(e) => setLogSubject(e.target.value)}
                placeholder="Subject (e.g. Digital Electronics Lab 5)"
                className="w-full rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] px-3.5 py-2 text-sm"
              />
              <input
                type="text"
                value={logNotes}
                onChange={(e) => setLogNotes(e.target.value)}
                placeholder="Target checklist or lab task..."
                className="w-full rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] px-3.5 py-2 text-sm"
              />
              <button
                type="submit"
                className="min-h-[38px] w-full rounded-xl border border-[#12344E] text-xs font-semibold text-[#12344E] hover:bg-[#EAF2F5]"
              >
                Create Milestone
              </button>
            </form>

            <div className="space-y-2">
              {studyLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#E2E2D9] bg-white p-3"
                >
                  <div>
                    <div className="font-semibold text-sm text-[#1B2A31]">
                      {log.subject}
                    </div>
                    <div className="text-xs text-[#68777A]">{log.notes}</div>
                  </div>
                  {log.status === 'completed' ? (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#75B39B]">
                      <CheckCircle2 className="h-4 w-4" /> Completed
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleCompleteStudyLog(log.id)}
                      className="rounded-lg bg-[#12344E] px-3 py-1 text-[11px] font-semibold text-white"
                    >
                      Mark Done
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
