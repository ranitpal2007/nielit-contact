import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
  AcademicBranch,
  AcademicResourceItem,
  BackendConnectionConfig,
  CampusRole,
  CampusUser,
  LostFoundItem,
  NoticeItem,
} from '../types/campus';

const STORAGE_KEY = 'nielit_contact_backend_cfg_v1';

let cachedClient: SupabaseClient | null = null;
let cachedSignature = '';

export function loadSavedBackendConfig(): BackendConnectionConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { supabaseUrl: '', supabaseKey: '', apiBaseUrl: '' };
    const parsed = JSON.parse(raw) as Partial<BackendConnectionConfig>;
    return {
      supabaseUrl: parsed.supabaseUrl ?? '',
      supabaseKey: parsed.supabaseKey ?? '',
      apiBaseUrl: parsed.apiBaseUrl ?? '',
    };
  } catch {
    return { supabaseUrl: '', supabaseKey: '', apiBaseUrl: '' };
  }
}

export function saveBackendConfig(config: BackendConnectionConfig): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  cachedClient = null;
  cachedSignature = '';
}

export function getSupabaseClient(config: BackendConnectionConfig): SupabaseClient | null {
  const url = config.supabaseUrl.trim();
  const key = config.supabaseKey.trim();
  if (!url || !key) return null;

  const sig = `${url}|${key}`;
  if (cachedClient && cachedSignature === sig) return cachedClient;

  cachedClient = createClient(url, key, {
    auth: { persistSession: true, autoRefreshToken: true },
  });
  cachedSignature = sig;
  return cachedClient;
}

export async function signInSupabaseAccount(
  client: SupabaseClient,
  email: string,
  password: string,
  expectedRole: CampusRole,
): Promise<CampusUser> {
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error || !data.user) {
    throw new Error(error?.message ?? 'Supabase authentication failed.');
  }

  const { data: profile, error: profileErr } = await client
    .from('profiles')
    .select('display_name, role, branch_id, enrollment_no, is_active')
    .eq('id', data.user.id)
    .maybeSingle();

  if (profileErr || !profile || profile.is_active !== true) {
    await client.auth.signOut();
    throw new Error('Your institute profile is missing or disabled.');
  }

  const assignedRole = profile.role as CampusRole;
  if (assignedRole !== expectedRole) {
    await client.auth.signOut();
    throw new Error(`This account is assigned as ${assignedRole}. Select that role.`);
  }

  let branch: AcademicBranch = 'CSE';
  if (assignedRole !== 'admin' && profile.branch_id) {
    const { data: branchRow } = await client
      .from('branches')
      .select('code')
      .eq('id', profile.branch_id)
      .maybeSingle();
    if (branchRow?.code === 'ECE') branch = 'ECE';
  }

  return {
    displayName: (profile.display_name as string) || email,
    role: assignedRole,
    branch,
    studyPeriod:
      assignedRole === 'student'
        ? `${branch} · Semester 4`
        : assignedRole === 'teacher'
          ? 'Faculty workspace'
          : 'Institute operations',
    campusId: (profile.enrollment_no as string) || email,
  };
}

export async function fetchPublishedResources(
  client: SupabaseClient,
  branch?: AcademicBranch,
): Promise<AcademicResourceItem[]> {
  let query = client
    .from('academic_resources')
    .select(
      'id, title, scope, semester_label, subject_label, document_type, academic_year, file_path, status, created_at',
    )
    .eq('status', 'published');

  if (branch) {
    const lower = branch.toLowerCase();
    query = query.or(`scope.eq.both,scope.eq.${lower}`);
  }

  const { data, error } = await query.order('created_at', { ascending: false });
  if (error) throw new Error(error.message);

  return (data ?? []).map((row) => ({
    id: row.id as string,
    title: row.title as string,
    branch: String(row.scope ?? 'both').toUpperCase(),
    semester: (row.semester_label as string) || 'Semester 3',
    subject: (row.subject_label as string) || 'General',
    type: (row.document_type as string) || 'notes',
    academicYear: (row.academic_year as string) || '2026-27',
    filePath: row.file_path as string,
    status: (row.status as AcademicResourceItem['status']) || 'published',
    isLive: true,
  }));
}

export async function fetchPendingResources(
  client: SupabaseClient,
): Promise<AcademicResourceItem[]> {
  const { data, error } = await client
    .from('academic_resources')
    .select(
      'id, title, scope, semester_label, subject_label, document_type, academic_year, file_path, status',
    )
    .eq('status', 'pending')
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);

  return (data ?? []).map((row) => ({
    id: row.id as string,
    title: row.title as string,
    branch: String(row.scope ?? 'both').toUpperCase(),
    semester: (row.semester_label as string) || 'Semester 3',
    subject: (row.subject_label as string) || 'General',
    type: (row.document_type as string) || 'notes',
    academicYear: (row.academic_year as string) || '2026-27',
    filePath: row.file_path as string,
    status: 'pending',
    isLive: true,
  }));
}

export async function uploadResourcePdf(
  client: SupabaseClient,
  payload: {
    title: string;
    branch: string;
    semester: string;
    subject: string;
    documentType: string;
    academicYear: string;
    publicationStatus: string;
    file: File;
  },
): Promise<void> {
  const { data: userData } = await client.auth.getUser();
  const user = userData.user;
  if (!user) throw new Error('Sign in with a Teacher or Admin Supabase account to upload.');
  if (payload.file.size > 50 * 1024 * 1024) {
    throw new Error('Choose a PDF smaller than 50 MB.');
  }

  const normalizedBranch = payload.branch.trim().toUpperCase();
  let branchId: string | null = null;
  if (normalizedBranch !== 'BOTH') {
    const { data: branchRow } = await client
      .from('branches')
      .select('id')
      .eq('code', normalizedBranch)
      .maybeSingle();
    if (!branchRow) throw new Error(`${normalizedBranch} branch not found in Supabase.`);
    branchId = branchRow.id as string;
  }

  const safeName = payload.file.name.replace(/[^A-Za-z0-9._-]/g, '_');
  const path = `${user.id}/${Date.now()}_${safeName}`;

  const { error: uploadErr } = await client.storage
    .from('academic-resources')
    .upload(path, payload.file, { contentType: 'application/pdf', upsert: false });

  if (uploadErr) throw new Error(uploadErr.message);

  const status =
    payload.publicationStatus === 'Publish now'
      ? 'published'
      : payload.publicationStatus === 'Draft'
        ? 'draft'
        : 'pending';

  const { error: insertErr } = await client.from('academic_resources').insert({
    title: payload.title.trim(),
    scope: normalizedBranch.toLowerCase(),
    branch_id: branchId,
    semester_label: payload.semester,
    subject_label: payload.subject,
    document_type: payload.documentType.toLowerCase(),
    academic_year: payload.academicYear.trim(),
    uploaded_by: user.id,
    file_path: path,
    status,
  });

  if (insertErr) {
    await client.storage.from('academic-resources').remove([path]);
    throw new Error(insertErr.message);
  }
}

export async function reviewResourceUpload(
  client: SupabaseClient,
  id: string,
  publish: boolean,
): Promise<void> {
  const { data: userData } = await client.auth.getUser();
  const user = userData.user;
  if (!user) throw new Error('Admin sign-in required.');

  const { error } = await client
    .from('academic_resources')
    .update({
      status: publish ? 'published' : 'rejected',
      approved_by: publish ? user.id : null,
      approved_at: publish ? new Date().toISOString() : null,
    })
    .eq('id', id);

  if (error) throw new Error(error.message);
}

export async function getSignedResourceUrl(
  client: SupabaseClient,
  bucket: string,
  filePath: string,
): Promise<string> {
  const { data, error } = await client.storage.from(bucket).createSignedUrl(filePath, 600);
  if (error || !data?.signedUrl) {
    throw new Error(error?.message ?? 'Could not create signed download link.');
  }
  return data.signedUrl;
}

export async function fetchLiveNotices(client: SupabaseClient): Promise<NoticeItem[]> {
  const { data, error } = await client
    .from('notices')
    .select('id, title, body, scope, created_at')
    .eq('status', 'published')
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);

  return (data ?? []).map((row) => ({
    id: row.id as string,
    title: row.title as string,
    description: row.body as string,
    category: 'Academic',
    date: new Date(row.created_at as string).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
    }),
    scope: String(row.scope ?? 'both').toUpperCase(),
  }));
}

export async function publishLiveNotice(
  client: SupabaseClient,
  title: string,
  body: string,
  scope: string,
): Promise<void> {
  const { data: userData } = await client.auth.getUser();
  if (!userData.user) throw new Error('Sign in required to publish a notice.');
  const { error } = await client.from('notices').insert({
    title: title.trim(),
    body: body.trim(),
    scope: scope.toLowerCase(),
    published_by: userData.user.id,
    status: 'published',
    published_at: new Date().toISOString(),
  });
  if (error) throw new Error(error.message);
}

export async function createLiveLostFound(
  client: SupabaseClient,
  payload: {
    type: 'Lost' | 'Found';
    title: string;
    location: string;
    photo?: File | null;
  },
): Promise<LostFoundItem> {
  const { data: userData } = await client.auth.getUser();
  if (!userData.user) throw new Error('Sign in required to submit to Supabase.');

  let photoPath: string | undefined;
  let signedPhotoUrl: string | undefined;
  if (payload.photo) {
    const safeName = payload.photo.name.replace(/[^A-Za-z0-9._-]/g, '_');
    photoPath = `${userData.user.id}/${Date.now()}_${safeName}`;
    const { error: upErr } = await client.storage
      .from('lost-found')
      .upload(photoPath, payload.photo, {
        contentType: payload.photo.type || 'image/jpeg',
      });
    if (upErr) throw new Error(upErr.message);
    signedPhotoUrl = await getSignedResourceUrl(client, 'lost-found', photoPath);
  }

  const { data, error } = await client
    .from('lost_found')
    .insert({
      report_type: payload.type.toLowerCase(),
      title: payload.title.trim(),
      location: payload.location.trim(),
      photo_path: photoPath ?? null,
      reported_by: userData.user.id,
    })
    .select('id')
    .single();

  if (error) throw new Error(error.message);

  return {
    id: data.id as string,
    title: payload.title.trim(),
    location: payload.location.trim(),
    type: payload.type,
    photoPath,
    signedPhotoUrl,
  };
}

export async function submitLiveHelpdeskTicket(
  client: SupabaseClient,
  category: string,
  subject: string,
  message: string,
): Promise<void> {
  const { data: userData } = await client.auth.getUser();
  if (!userData.user) throw new Error('Sign in required.');
  const { error } = await client.from('helpdesk_tickets').insert({
    requester_id: userData.user.id,
    category,
    subject: subject.trim(),
    message: message.trim(),
  });
  if (error) throw new Error(error.message);
}

export async function callCampusMitraApi(
  config: BackendConnectionConfig,
  client: SupabaseClient | null,
  message: string,
): Promise<string | null> {
  const baseUrl = config.apiBaseUrl.trim();
  if (baseUrl) {
    const cleanBase = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    };
    if (client) {
      const { data } = await client.auth.getSession();
      if (data.session?.access_token) {
        headers.Authorization = `Bearer ${data.session.access_token}`;
      }
    }
    const res = await fetch(`${cleanBase}/mitra/chat`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ message }),
    });
    if (!res.ok) throw new Error(`API error (${res.status})`);
    const json = (await res.json()) as { reply?: string };
    return json.reply ?? null;
  }

  if (client) {
    const { data, error } = await client.functions.invoke('mitra-chat', {
      body: { message },
    });
    if (!error && data && typeof data === 'object' && 'reply' in data) {
      return String((data as { reply: unknown }).reply);
    }
  }
  return null;
}
