import type {
  AcademicBranch,
  AcademicResourceItem,
  CalendarItem,
  DemoAccount,
  LostFoundItem,
  NoticeItem,
  QuizQuestion,
} from '../types/campus';

export const CAMPUS_HERO_IMAGE =
  '/assets/aistudio/WhatsApp_Image_2026-11-30_at_8.24.42_PM_7b77d259.jpeg';

export const INITIAL_DEMO_ACCOUNTS: DemoAccount[] = [
  { name: 'Aman Kumar', id: 'C2301', role: 'student', branch: 'CSE', enabled: true },
  { name: 'Neha Singh', id: 'C2302', role: 'student', branch: 'ECE', enabled: true },
  { name: 'Prof. N. Srivastava', id: 'F101', role: 'teacher', branch: 'CSE', enabled: true },
  { name: 'Dr. P. Verma', id: 'F102', role: 'teacher', branch: 'ECE', enabled: false },
];

export const INITIAL_NOTICES: NoticeItem[] = [
  {
    id: 'n1',
    title: 'Mid-Semester Examination Schedule',
    description: 'Check the examination timetable for your semester.',
    category: 'Exam',
    date: '21 Oct',
  },
  {
    id: 'n2',
    title: 'Library Extended Hours',
    description: 'The digital library is open until 8:00 PM this week.',
    category: 'General',
    date: '20 Oct',
  },
  {
    id: 'n3',
    title: 'Project Review Guidelines',
    description: 'CSE project review starts at 5:00 PM in the lab.',
    category: 'Academic',
    date: '19 Oct',
  },
  {
    id: 'n4',
    title: 'Campus Clean-Up Drive',
    description: 'Join the campus clean-up activity this Friday.',
    category: 'General',
    date: '17 Oct',
  },
];

export const INITIAL_NOTES: AcademicResourceItem[] = [
  {
    id: 'r1',
    title: 'Arrays & Memory Layout Notes',
    branch: 'CSE',
    semester: 'Semester 3',
    subject: 'Data Structures',
    type: 'Notes',
    academicYear: '2026-27',
    status: 'published',
  },
  {
    id: 'r2',
    title: 'Stacks & Recursion Handout',
    branch: 'CSE',
    semester: 'Semester 3',
    subject: 'Data Structures',
    type: 'Notes',
    academicYear: '2026-27',
    status: 'published',
  },
  {
    id: 'r3',
    title: 'OSI Model Reference Guide',
    branch: 'CSE',
    semester: 'Semester 4',
    subject: 'Computer Networks',
    type: 'Modules',
    academicYear: '2026-27',
    status: 'published',
  },
  {
    id: 'r4',
    title: 'SQL Queries & Normalization',
    branch: 'CSE',
    semester: 'Semester 4',
    subject: 'Database Management Systems',
    type: 'Notes',
    academicYear: '2026-27',
    status: 'published',
  },
  {
    id: 'r5',
    title: 'Boolean Algebra & Logic Gates',
    branch: 'ECE',
    semester: 'Semester 3',
    subject: 'Digital Electronics',
    type: 'Notes',
    academicYear: '2026-27',
    status: 'published',
  },
  {
    id: 'r6',
    title: 'Amplitude Modulation Lecture Notes',
    branch: 'ECE',
    semester: 'Semester 4',
    subject: 'Communication Systems',
    type: 'Notes',
    academicYear: '2026-27',
    status: 'published',
  },
  {
    id: 'r7',
    title: 'Kirchhoff Laws Problem Set',
    branch: 'ECE',
    semester: 'Semester 4',
    subject: 'Circuit Analysis',
    type: 'PYQs',
    academicYear: '2026-27',
    status: 'published',
  },
];

export const INITIAL_CALENDAR: CalendarItem[] = [
  {
    id: 'c1',
    title: 'Campus Technical Seminar',
    details: 'Sample event date; confirm with the institute.',
    date: '15 Dec 2026',
    type: 'Event',
    isSample: true,
  },
  {
    id: 'c2',
    title: 'Republic Day',
    details: 'Campus holiday schedule must be confirmed by the institute.',
    date: '26 Jan 2027',
    type: 'Holiday',
    isSample: true,
  },
  {
    id: 'c3',
    title: 'Student Innovation Showcase',
    details: 'Sample event date; confirm with the institute.',
    date: '12 Feb 2027',
    type: 'Event',
    isSample: true,
  },
];

export const INITIAL_LOST_FOUND: LostFoundItem[] = [
  {
    id: 'lf1',
    title: 'Blue water bottle',
    location: 'Computer Lab · Sample listing',
    type: 'Found',
  },
  {
    id: 'lf2',
    title: 'Student ID card',
    location: 'Main corridor · Sample listing',
    type: 'Lost',
  },
];

export const QUIZ_BANK: Record<
  AcademicBranch,
  Record<string, Record<string, Record<string, QuizQuestion[]>>>
> = {
  CSE: {
    'Semester 3': {
      'Data Structures': {
        Arrays: [
          {
            prompt: 'What is the time complexity of accessing an array element by index?',
            options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
            correctOption: 0,
          },
          {
            prompt: 'In a zero-based array, what is the index of its first element?',
            options: ['0', '1', '-1', 'Depends on size'],
            correctOption: 0,
          },
        ],
        Stacks: [
          {
            prompt: 'Which rule describes the order in which stack items are removed?',
            options: ['FIFO', 'LIFO', 'Random order', 'Priority order'],
            correctOption: 1,
          },
          {
            prompt: 'Which operation adds an item to the top of a stack?',
            options: ['Pop', 'Peek', 'Push', 'Dequeue'],
            correctOption: 2,
          },
        ],
      },
    },
    'Semester 4': {
      'Database Management Systems': {
        SQL: [
          {
            prompt: 'Which SQL command is used to retrieve rows from a table?',
            options: ['SELECT', 'UPDATE', 'ALTER', 'DROP'],
            correctOption: 0,
          },
          {
            prompt: 'A primary key must be:',
            options: [
              'Unique and not null',
              'Allowed to repeat',
              'Always text',
              'Optional',
            ],
            correctOption: 0,
          },
        ],
      },
    },
  },
  ECE: {
    'Semester 3': {
      'Digital Electronics': {
        'Boolean Algebra': [
          {
            prompt: 'What is the result of a variable OR its complement?',
            options: ['0', '1', 'The variable', 'Undefined'],
            correctOption: 1,
          },
          {
            prompt: 'Which gate produces the complement of its input?',
            options: ['AND', 'OR', 'NOT', 'XOR'],
            correctOption: 2,
          },
        ],
      },
    },
    'Semester 4': {
      'Communication Systems': {
        'Amplitude Modulation': [
          {
            prompt: 'In AM, which carrier property is varied by the message signal?',
            options: ['Amplitude', 'Frequency', 'Phase only', 'Speed'],
            correctOption: 0,
          },
          {
            prompt: 'The modulation index of a standard AM signal should not exceed:',
            options: ['0.25', '0.5', '1', '2'],
            correctOption: 2,
          },
        ],
      },
    },
  },
};

export function mitraLocalReply(message: string): string {
  const text = message.toLowerCase();
  if (text.includes('attendance')) {
    return 'You can check the Attendance section in Courses. For corrections, contact your faculty or raise a Helpdesk request.';
  }
  if (text.includes('notice') || text.includes('exam')) {
    return 'Open Notices from the bottom menu for the latest academic and campus updates.';
  }
  if (text.includes('help') || text.includes('support')) {
    return 'I can guide you here, or open Helpdesk to submit a support request.';
  }
  if (text.includes('course') || text.includes('class')) {
    return 'Your courses, timetable, and assignments are available in the Courses section.';
  }
  if (text.includes('note') || text.includes('upload') || text.includes('pdf')) {
    return 'Authorized faculty and admins can upload PDFs in Notes via Supabase Storage; students see approved branch notes.';
  }
  return 'I can help with courses, attendance, notices, notes, and campus support. Connect your API Base URL or Supabase Edge Function for live answers.';
}
