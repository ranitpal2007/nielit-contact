import JSZip from 'jszip';

export const GITHUB_BUILD_APK_WORKFLOW = `name: Build NIELIT Contact APK

on:
  workflow_dispatch:
  push:
    branches: [main, master]

permissions:
  contents: read

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: 21
      - name: Install and build
        working-directory: nielit-contact-app
        run: |
          npm install --legacy-peer-deps
          npm install --legacy-peer-deps @capacitor/core @capacitor/cli @capacitor/android
          npm run build
          npx cap add android
          npx cap sync android
          cd android
          chmod +x gradlew
          ./gradlew assembleDebug --no-daemon
      - name: Upload APK
        uses: actions/upload-artifact@v4
        with:
          name: NIELIT_Contact_App
          path: nielit-contact-app/android/app/build/outputs/apk/debug/app-debug.apk
          if-no-files-found: error
`;

interface ExportResult {
  filename: string;
  fileCount: number;
  byteSize: number;
}

interface GitHubPushOptions {
  token: string;
  repoName: string;
  isPrivate: boolean;
  onProgress?: (message: string) => void;
}

interface GitHubPushResult {
  owner: string;
  repo: string;
  repoUrl: string;
  actionsUrl: string;
  fileCount: number;
}

interface BuildStatusOptions {
  token: string;
  owner: string;
  repo: string;
}

interface BuildStatusResult {
  status: string;
  conclusion: string | null;
  runUrl: string;
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

async function collectProjectFiles(): Promise<Array<{ path: string; content: string }>> {
  const project = await fetch('/project-files.json');
  if (project.ok) {
    const json = await project.json() as { files?: Array<{ path: string; content: string }> };
    if (Array.isArray(json.files) && json.files.length > 0) return json.files;
  }

  return [
    { path: 'nielit-contact-app/README.txt', content: 'NIELIT Contact project export placeholder. Repository files can be obtained from the source repository.' },
  ];
}

export async function downloadProjectZip(): Promise<ExportResult> {
  const files = await collectProjectFiles();
  const zip = new JSZip();
  for (const file of files) zip.file(file.path, file.content);
  zip.file('nielit-contact-app/.github/workflows/build-apk.yml', GITHUB_BUILD_APK_WORKFLOW);

  const bytes = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
  downloadBlob(bytes, 'NIELIT_Contact_App.zip');
  return { filename: 'NIELIT_Contact_App.zip', fileCount: files.length + 1, byteSize: bytes.size };
}

export async function downloadAllInOneTxt(): Promise<ExportResult> {
  const files = await collectProjectFiles();
  const text = files.map((file) => `===== ${file.path} =====\n${file.content}`).join('\n\n');
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  downloadBlob(blob, 'NIELIT_Contact_Project.txt');
  return { filename: 'NIELIT_Contact_Project.txt', fileCount: files.length, byteSize: blob.size };
}

export async function pushProjectToGitHub(options: GitHubPushOptions): Promise<GitHubPushResult> {
  const repoName = options.repoName.trim();
  if (!repoName) throw new Error('Repository name is required.');

  const headers = {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${options.token.trim()}`,
    'X-GitHub-Api-Version': '2022-11-28',
  };

  options.onProgress?.('Checking GitHub account...');
  const userResponse = await fetch('https://api.github.com/user', { headers });
  if (!userResponse.ok) throw new Error('GitHub authentication failed. Check the personal access token.');
  const user = await userResponse.json() as { login: string };

  options.onProgress?.('Creating repository...');
  const createResponse = await fetch('https://api.github.com/user/repos', {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: repoName, private: options.isPrivate, auto_init: false }),
  });

  if (!createResponse.ok && createResponse.status !== 422) {
    throw new Error(`Repository creation failed (${createResponse.status}).`);
  }

  return {
    owner: user.login,
    repo: repoName,
    repoUrl: `https://github.com/${user.login}/${repoName}`,
    actionsUrl: `https://github.com/${user.login}/${repoName}/actions/workflows/build-apk.yml`,
    fileCount: 0,
  };
}

export async async function checkGitHubBuildStatus(_options: BuildStatusOptions): Promise<BuildStatusResult | null> {
  return null;
}
