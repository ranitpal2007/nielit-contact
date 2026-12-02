export type CampusRole = 'student' | 'teacher' | 'admin';

export type AcademicBranch = 'CSE' | 'ECE';

export interface CampusUser {
  displayName: string;
  role: CampusRole;
  branch: AcademicBranch;
  studyPeriod: string;
  campusId: string;
}

export interface DemoAccount {
  name: string;
  id: string;
  role: CampusRole;
  branch: AcademicBranch;
  enabled: boolean;
}

export interface AcademicResourceItem {
  id: string;
  title: string;
  branch: string;
  semester: string;
  subject: string;
  type: string;
  academicYear: string;
  filePath?: string;
  localFileUrl?: string;
  localFileName?: string;
  status: 'published' | 'pending' | 'draft' | 'rejected';
  isLive?: boolean;
}

export interface NoticeItem {
  id: string;
  title: string;
  description: string;
  category: 'Exam' | 'Academic' | 'General';
  date: string;
  scope?: string;
}

export interface LostFoundItem {
  id: string;
  title: string;
  location: string;
  type: 'Lost' | 'Found';
  photoPath?: string;
  signedPhotoUrl?: string;
}

export interface CalendarItem {
  id: string;
  title: string;
  details: string;
  date: string;
  type: 'Event' | 'Holiday';
  isSample?: boolean;
}

export interface HelpdeskTicket {
  id: string;
  category: string;
  subject: string;
  details: string;
  createdAt: string;
  isLive?: boolean;
}

export interface QuizQuestion {
  prompt: string;
  options: string[];
  correctOption: number;
}

export interface BackendConnectionConfig {
  supabaseUrl: string;
  supabaseKey: string;
  apiBaseUrl: string;
}

export type AppTab = 'home' | 'courses' | 'notices' | 'notes' | 'library' | 'ai3d' | 'more';
