import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Download,
  Library,
  MapPin,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  INITIAL_LIBRARY_BOOKS,
  type LibraryBook,
  type LibraryBranch,
} from '../data/libraryBooks';
import type { CampusUser } from '../types/campus';

interface LibraryViewProps {
  user: CampusUser | null;
}

const ISSUED_STORAGE_KEY = 'nielit_library_issued_ids';
const UPLOADED_STORAGE_KEY = 'nielit_library_uploaded_books';

const BRANCH_FILTERS: Array<'All' | LibraryBranch> = [
  'All',
  'CSE',
  'ECE',
  'Diploma',
  'Reference',
];

const BRANCH_COLORS: Record<LibraryBranch, string> = {
  CSE: '#12344E',
  ECE: '#B86B35',
  Diploma: '#176A75',
  Reference: '#5B4B6B',
};

function loadIssuedIds(): string[] {
  try {
    const raw = window.localStorage.getItem(ISSUED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function loadUploadedBooks(): LibraryBook[] {
  try {
    const raw = window.localStorage.getItem(UPLOADED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as LibraryBook[]) : [];
  } catch {
    return [];
  }
}

export function LibraryView({ user }: LibraryViewProps) {
  const [search, setSearch] = useState('');
  const [branchFilter, setBranchFilter] = useState<'All' | LibraryBranch>('All');
  const [onlyIssued, setOnlyIssued] = useState(false);
  const [onlyCommunity, setOnlyCommunity] = useState(false);
  const [issuedIds, setIssuedIds] = useState<string[]>(() => loadIssuedIds());
  const [uploadedBooks, setUploadedBooks] = useState<LibraryBook[]>(() =>
    loadUploadedBooks(),
  );
  const [selectedBook, setSelectedBook] = useState<LibraryBook | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Upload Book form state
  const [showUploadForm, setShowUploadForm] = useState(false);
  const [bookTitle, setBookTitle] = useState('');
  const [authorName, setAuthorName] = useState('');
  const [edition, setEdition] = useState('Latest Edition');
  const [branch, setBranch] = useState<LibraryBranch>(
    user?.branch === 'ECE' ? 'ECE' : 'CSE',
  );
  const [semester, setSemester] = useState('Semester 4');
  const [subject, setSubject] = useState('');
  const [contributorName, setContributorName] = useState(
    user ? `${user.displayName} (${user.role})` : '',
  );
  const [shelfCode, setShelfCode] = useState('Community Shelf · Digital / Print');
  const [copiesCount, setCopiesCount] = useState(1);
  const [topicsInput, setTopicsInput] = useState('');
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(ISSUED_STORAGE_KEY, JSON.stringify(issuedIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [issuedIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        UPLOADED_STORAGE_KEY,
        JSON.stringify(uploadedBooks),
      );
    } catch {
      setNotice(
        'Book added for this session (PDF file exceeded browser storage limit, so only metadata could persist).',
      );
    }
  }, [uploadedBooks]);

  const books = useMemo(() => {
    const combined = [...uploadedBooks, ...INITIAL_LIBRARY_BOOKS];
    return combined.map((book) => {
      const isIssued = issuedIds.includes(book.id);
      const effectiveAvailable = Math.max(
        0,
        book.availableCopies - (isIssued ? 1 : 0),
      );
      return {
        ...book,
        isIssued,
        effectiveAvailable,
      };
    });
  }, [issuedIds, uploadedBooks]);

  const filteredBooks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return books.filter((book) => {
      if (branchFilter !== 'All' && book.branch !== branchFilter) return false;
      if (onlyIssued && !book.isIssued) return false;
      if (onlyCommunity && !book.uploadedBy) return false;
      if (!q) return true;
      return (
        book.title.toLowerCase().includes(q) ||
        book.author.toLowerCase().includes(q) ||
        book.subject.toLowerCase().includes(q) ||
        book.shelfCode.toLowerCase().includes(q) ||
        (book.uploadedBy ?? '').toLowerCase().includes(q)
      );
    });
  }, [books, branchFilter, onlyIssued, onlyCommunity, search]);

  const totalAvailableCount = useMemo(
    () => books.reduce((sum, b) => sum + b.effectiveAvailable, 0),
    [books],
  );

  const toggleIssueBook = (
    book: LibraryBook & { isIssued: boolean; effectiveAvailable: number },
  ) => {
    if (book.isIssued) {
      setIssuedIds((prev) => prev.filter((id) => id !== book.id));
      setNotice(`Returned "${book.title}" to ${book.shelfCode}.`);
      return;
    }
    if (book.effectiveAvailable <= 0) {
      setNotice(`No copies currently available for "${book.title}".`);
      return;
    }
    setIssuedIds((prev) => [...prev, book.id]);
    setNotice(
      `Reserved "${book.title}" (${book.shelfCode}). Collect from Central Library Desk with your ${
        user?.campusId ? `ID ${user.campusId}` : 'College ID card'
      }.`,
    );
  };

  const handleUploadBook = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploadError(null);

    if (!bookTitle.trim() || !authorName.trim() || !subject.trim()) {
      setUploadError('Please enter Book Title, Author Name, and Subject.');
      return;
    }

    if (pdfFile && pdfFile.size > 3 * 1024 * 1024) {
      setUploadError(
        'Please choose a PDF up to 3 MB for local preview (or leave PDF blank to register a physical book).',
      );
      return;
    }

    setUploading(true);
    try {
      let pdfDataUrl: string | undefined;
      if (pdfFile) {
        pdfDataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(new Error('Could not read PDF file.'));
          reader.readAsDataURL(pdfFile);
        });
      }

      const parsedTopics = topicsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      const cleanCopies = Math.max(1, Math.min(50, Number(copiesCount) || 1));
      const newBook: LibraryBook = {
        id: `bk-upload-${Date.now()}`,
        title: bookTitle.trim(),
        author: authorName.trim(),
        edition: edition.trim() || 'Latest Edition',
        branch,
        semester,
        subject: subject.trim(),
        shelfCode: shelfCode.trim() || 'Community Shelf',
        isbn: pdfFile ? 'E-Book PDF Upload' : 'Campus Contributed',
        totalCopies: cleanCopies,
        availableCopies: cleanCopies,
        coverColor: BRANCH_COLORS[branch],
        topics:
          parsedTopics.length > 0
            ? parsedTopics
            : [`${subject.trim()} Core Reference`, `${semester} Recommended Book`],
        uploadedBy: contributorName.trim() || 'Senior / Student Contributor',
        pdfName: pdfFile?.name,
        pdfDataUrl,
      };

      setUploadedBooks((prev) => [newBook, ...prev]);
      setNotice(`"${newBook.title}" added to NIELIT Library by ${newBook.uploadedBy}.`);
      setBookTitle('');
      setAuthorName('');
      setSubject('');
      setTopicsInput('');
      setPdfFile(null);
      setCopiesCount(1);
      setShowUploadForm(false);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Failed to upload book.',
      );
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveUploadedBook = (bookId: string, title: string) => {
    setUploadedBooks((prev) => prev.filter((b) => b.id !== bookId));
    setIssuedIds((prev) => prev.filter((id) => id !== bookId));
    setSelectedBook(null);
    setNotice(`Removed "${title}" from uploaded library books.`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#1B2A31]">
            Central Library
          </h1>
          <p className="mt-1 text-sm text-[#68777A]">
            NIELIT Gorakhpur textbooks, senior-contributed books &amp; rack availability
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="rounded-xl border border-[#E2E2D9] bg-white px-3.5 py-2 text-xs font-semibold text-[#12344E]">
            <span className="tabular-nums font-bold">{totalAvailableCount}</span> Copies Available
          </div>
          <button
            type="button"
            onClick={() => setOnlyIssued((v) => !v)}
            className={`min-h-[38px] rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
              onlyIssued
                ? 'border-[#12344E] bg-[#12344E] text-white'
                : 'border-[#E2E2D9] bg-white text-[#12344E] hover:bg-[#F0EEE5]'
            }`}
          >
            My Issued ({issuedIds.length})
          </button>
          <button
            type="button"
            onClick={() => setOnlyCommunity((v) => !v)}
            className={`min-h-[38px] rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
              onlyCommunity
                ? 'border-[#176A75] bg-[#176A75] text-white'
                : 'border-[#E2E2D9] bg-white text-[#12344E] hover:bg-[#F0EEE5]'
            }`}
          >
            Uploads ({uploadedBooks.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setUploadError(null);
              setShowUploadForm((v) => !v);
            }}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#12344E] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#176A75]"
          >
            <Plus className="h-4 w-4" />
            {showUploadForm ? 'Close Upload' : 'Upload Book'}
          </button>
        </div>
      </div>

      {showUploadForm && (
        <form
          onSubmit={handleUploadBook}
          className="space-y-4 rounded-2xl border border-[#E2E2D9] bg-white p-5"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-bold text-[#1B2A31]">
                Upload / Share a Book to Library
              </h2>
              <p className="mt-0.5 text-xs text-[#68777A]">
                Seniors, students, and faculty can share textbook PDFs or donate physical books to the catalog.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowUploadForm(false)}
              className="rounded-lg p-1 text-[#68777A] hover:bg-[#F8F7F1] hover:text-[#12344E]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {uploadError && (
            <div className="rounded-xl border border-[#C25E3A]/30 bg-[#FFF5F2] px-4 py-2.5 text-xs font-medium text-[#C25E3A]">
              {uploadError}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              value={bookTitle}
              onChange={(e) => setBookTitle(e.target.value)}
              placeholder="Book Title * (e.g. Clean Code / Discrete Maths)"
              className="rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] px-4 py-2.5 text-sm text-[#1B2A31] focus:border-[#12344E] focus:outline-none sm:col-span-2"
            />
            <input
              type="text"
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              placeholder="Author Name * (e.g. Robert C. Martin)"
              className="rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] px-4 py-2.5 text-sm text-[#1B2A31] focus:border-[#12344E] focus:outline-none"
            />
            <input
              type="text"
              value={edition}
              onChange={(e) => setEdition(e.target.value)}
              placeholder="Edition / Year (e.g. 3rd Edition)"
              className="rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] px-4 py-2.5 text-sm text-[#1B2A31] focus:border-[#12344E] focus:outline-none"
            />
            <select
              value={branch}
              onChange={(e) => setBranch(e.target.value as LibraryBranch)}
              className="rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] px-3 py-2.5 text-sm text-[#1B2A31]"
            >
              <option value="CSE">CSE</option>
              <option value="ECE">ECE</option>
              <option value="Diploma">Diploma / O-Level</option>
              <option value="Reference">Reference / General</option>
            </select>
            <select
              value={semester}
              onChange={(e) => setSemester(e.target.value)}
              className="rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] px-3 py-2.5 text-sm text-[#1B2A31]"
            >
              {[
                'Semester 1',
                'Semester 2',
                'Semester 3',
                'Semester 4',
                'Semester 5',
                'Semester 6',
                'Module M1–M4',
                'All Semesters',
              ].map((sem) => (
                <option key={sem} value={sem}>
                  {sem}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Subject * (e.g. Software Engineering)"
              className="rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] px-4 py-2.5 text-sm text-[#1B2A31] focus:border-[#12344E] focus:outline-none"
            />
            <input
              type="text"
              value={contributorName}
              onChange={(e) => setContributorName(e.target.value)}
              placeholder="Your Name / Batch (e.g. Rohit · B.Tech Senior)"
              className="rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] px-4 py-2.5 text-sm text-[#1B2A31] focus:border-[#12344E] focus:outline-none"
            />
            <input
              type="text"
              value={shelfCode}
              onChange={(e) => setShelfCode(e.target.value)}
              placeholder="Rack / Location (e.g. Senior Shelf · Room 104)"
              className="rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] px-4 py-2.5 text-sm text-[#1B2A31] focus:border-[#12344E] focus:outline-none"
            />
            <div className="flex items-center gap-3 rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] px-4 py-2 text-sm text-[#1B2A31]">
              <span className="text-xs font-medium text-[#68777A]">Copies:</span>
              <input
                type="number"
                min={1}
                max={50}
                value={copiesCount}
                onChange={(e) => setCopiesCount(Number(e.target.value))}
                className="w-20 rounded-lg border border-[#E2E2D9] bg-white px-2.5 py-1 text-sm font-semibold text-[#12344E] focus:outline-none"
              />
            </div>
            <input
              type="text"
              value={topicsInput}
              onChange={(e) => setTopicsInput(e.target.value)}
              placeholder="Key Topics (comma-separated, e.g. Trees, Graphs, Dynamic Programming)"
              className="rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] px-4 py-2.5 text-sm text-[#1B2A31] focus:border-[#12344E] focus:outline-none sm:col-span-2"
            />
            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-dashed border-[#12344E]/40 bg-[#F8F7F1] px-4 py-2.5 text-sm text-[#12344E] sm:col-span-2">
              <span className="flex items-center gap-2 truncate">
                <Upload className="h-4 w-4 shrink-0 text-[#176A75]" />
                <span className="truncate">
                  {pdfFile
                    ? `Selected PDF: ${pdfFile.name}`
                    : 'Attach E-Book PDF (optional, max 3 MB)'}
                </span>
              </span>
              <input
                type="file"
                accept="application/pdf,.pdf"
                onChange={(e) => setPdfFile(e.target.files?.[0] ?? null)}
                className="hidden"
              />
              {pdfFile && (
                <span className="ml-2 shrink-0 text-xs font-semibold text-[#176A75]">
                  Change
                </span>
              )}
            </label>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowUploadForm(false)}
              className="min-h-[42px] rounded-xl border border-[#E2E2D9] bg-white px-4 py-2 text-xs font-semibold text-[#68777A] hover:bg-[#F8F7F1]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={uploading}
              className="min-h-[42px] rounded-xl bg-[#12344E] px-5 py-2 text-xs font-semibold text-white hover:bg-[#176A75] disabled:opacity-60"
            >
              {uploading ? 'Saving Book...' : 'Add Book to Library'}
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-col gap-3 rounded-2xl border border-[#E2E2D9] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#68777A]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by book title, author, subject, rack, or contributor..."
            className="w-full rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] py-2.5 pl-10 pr-4 text-sm text-[#1B2A31] focus:border-[#12344E] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {BRANCH_FILTERS.map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => setBranchFilter(b)}
              className={`min-h-[38px] rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                branchFilter === b
                  ? 'bg-[#12344E] text-white'
                  : 'bg-[#F8F7F1] text-[#68777A] hover:bg-[#F0EEE5] hover:text-[#12344E]'
              }`}
            >
              {b}
            </button>
          ))}
        </div>
      </div>

      {notice && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#176A75]/25 bg-white px-4 py-3 text-sm text-[#12344E]">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#176A75]" />
            <span>{notice}</span>
          </span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-xs font-semibold text-[#68777A] hover:text-[#12344E]"
          >
            Dismiss
          </button>
        </div>
      )}

      {filteredBooks.length === 0 ? (
        <div className="rounded-3xl border border-[#E2E2D9] bg-white p-10 text-center">
          <Library className="mx-auto h-8 w-8 text-[#68777A]" />
          <h2 className="mt-3 font-display text-base font-bold text-[#1B2A31]">
            No matching books found
          </h2>
          <p className="mt-1 text-xs text-[#68777A]">
            Try clearing your filters or upload a new book for your batchmates.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredBooks.map((book) => (
            <div
              key={book.id}
              className="flex flex-col justify-between overflow-hidden rounded-2xl border border-[#E2E2D9] bg-white transition-shadow hover:shadow-md"
            >
              <div>
                <div
                  className="h-2 w-full"
                  style={{ backgroundColor: book.coverColor }}
                />
                <div className="space-y-3 p-5">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#176A75]">
                        {book.branch} · {book.semester}
                      </span>
                      {book.uploadedBy && (
                        <span className="rounded-md bg-[#FFEDCF] px-2 py-0.5 text-[10px] font-bold text-[#8B5319]">
                          Uploaded
                        </span>
                      )}
                    </div>
                    <h2 className="mt-1 font-display text-base font-bold leading-snug text-[#1B2A31]">
                      {book.title}
                    </h2>
                    <p className="mt-0.5 text-xs text-[#68777A]">
                      {book.author} · {book.edition}
                    </p>
                    {book.uploadedBy && (
                      <p className="mt-1 text-[11px] font-medium text-[#176A75]">
                        Shared by {book.uploadedBy}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5 rounded-xl bg-[#F8F7F1] p-3 text-xs text-[#1B2A31]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#68777A]">Subject</span>
                      <span className="text-right font-semibold">{book.subject}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 text-[#68777A]">
                        <MapPin className="h-3 w-3" /> Location
                      </span>
                      <span className="font-mono text-[11px] font-semibold text-[#12344E]">
                        {book.shelfCode}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#68777A]">Stock</span>
                      <span
                        className={`font-semibold tabular-nums ${
                          book.effectiveAvailable > 0 ? 'text-[#176A75]' : 'text-[#C25E3A]'
                        }`}
                      >
                        {book.effectiveAvailable} / {book.totalCopies} available
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-[#E2E2D9] px-5 py-3.5">
                <button
                  type="button"
                  onClick={() => toggleIssueBook(book)}
                  className={`min-h-[38px] flex-1 rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                    book.isIssued
                      ? 'border border-[#176A75] bg-[#EAF2F5] text-[#12344E] hover:bg-[#DCEBF0]'
                      : book.effectiveAvailable > 0
                        ? 'bg-[#12344E] text-white hover:bg-[#176A75]'
                        : 'cursor-not-allowed bg-[#E2E2D9] text-[#68777A]'
                  }`}
                >
                  {book.isIssued
                    ? 'Issued (Return)'
                    : book.effectiveAvailable > 0
                      ? 'Borrow / Reserve'
                      : 'Currently Out'}
                </button>
                {book.pdfDataUrl && (
                  <a
                    href={book.pdfDataUrl}
                    download={book.pdfName || `${book.title}.pdf`}
                    className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-[#176A75]/30 bg-[#EAF2F5] px-3 py-2 text-xs font-semibold text-[#12344E] hover:bg-[#DCEBF0]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    PDF
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedBook(book)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#E2E2D9] bg-white px-3 py-2 text-xs font-semibold text-[#12344E] hover:bg-[#F8F7F1]"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  Topics
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedBook && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#123046]/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-3xl border border-[#E2E2D9] bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-[#176A75]">
                  {selectedBook.branch} · {selectedBook.semester}
                </div>
                <h2 className="mt-1 font-display text-xl font-bold text-[#1B2A31]">
                  {selectedBook.title}
                </h2>
                <p className="mt-0.5 text-xs text-[#68777A]">
                  {selectedBook.author} ({selectedBook.edition})
                </p>
                {selectedBook.uploadedBy && (
                  <p className="mt-1 text-xs font-semibold text-[#176A75]">
                    Contributed by: {selectedBook.uploadedBy}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSelectedBook(null)}
                className="rounded-xl p-1.5 text-[#68777A] hover:bg-[#F8F7F1] hover:text-[#12344E]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 rounded-2xl bg-[#F8F7F1] p-3.5 text-xs">
              <div>
                <div className="text-[#68777A]">Shelf Location</div>
                <div className="mt-0.5 font-mono font-semibold text-[#12344E]">
                  {selectedBook.shelfCode}
                </div>
              </div>
              <div>
                <div className="text-[#68777A]">ISBN / Format</div>
                <div className="mt-0.5 font-mono font-semibold text-[#12344E]">
                  {selectedBook.isbn}
                </div>
              </div>
            </div>

            <div className="mt-4">
              <div className="text-xs font-bold uppercase tracking-wider text-[#68777A]">
                Key Syllabus Topics Covered
              </div>
              <ul className="mt-2.5 space-y-2">
                {selectedBook.topics.map((topic) => (
                  <li
                    key={topic}
                    className="flex items-start gap-2 rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] px-3.5 py-2 text-xs font-medium text-[#1B2A31]"
                  >
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#176A75]" />
                    <span>{topic}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
              {selectedBook.uploadedBy ? (
                <button
                  type="button"
                  onClick={() =>
                    handleRemoveUploadedBook(selectedBook.id, selectedBook.title)
                  }
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#C25E3A]/30 px-4 py-2 text-xs font-semibold text-[#C25E3A] hover:bg-[#FFF5F2]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove Upload
                </button>
              ) : (
                <span />
              )}

              <div className="flex items-center gap-2">
                {selectedBook.pdfDataUrl && (
                  <a
                    href={selectedBook.pdfDataUrl}
                    download={selectedBook.pdfName || `${selectedBook.title}.pdf`}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#176A75]/30 bg-[#EAF2F5] px-4 py-2 text-xs font-semibold text-[#12344E] hover:bg-[#DCEBF0]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download PDF
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedBook(null)}
                  className="min-h-[40px] rounded-xl bg-[#12344E] px-5 py-2 text-xs font-semibold text-white hover:bg-[#176A75]"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
