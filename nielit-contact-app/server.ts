import 'dotenv/config';
import express from 'express';
import fs from 'fs/promises';
import http from 'http';
import path from 'path';
import zlib from 'zlib';
import multer from 'multer';
import { Modality, type LiveServerMessage } from '@google/genai';
import { WebSocketServer, type WebSocket } from 'ws';
import { createServer as createViteServer } from 'vite';
import {
  createUserCampusRecord,
  deleteUserCampusRecord,
  listUserCampusRecords,
} from './src/db/campusSqlRepo.ts';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import {
  DOC_ANALYSIS_SCHEMA,
  addCustomCorpusItem,
  ai,
  cosineSimilarity,
  embedMultimodalQuery,
  getAllCampusCorpus,
  getCorpusEmbedding,
  resolveFreeTierChatConfig,
} from './src/server/gemini.ts';

const PORT = 3000;
const app = express();
app.use(express.json({ limit: '4mb' }));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 },
});

const MIME_BY_EXT: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.docx':
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.xlsx':
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.pptx':
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  '.txt': 'text/plain',
  '.csv': 'text/csv',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.webm': 'audio/webm',
};

function resolveMimeType(file: Express.Multer.File): string {
  if (
    file.mimetype &&
    file.mimetype !== 'application/octet-stream' &&
    file.mimetype !== ''
  ) {
    return file.mimetype;
  }
  const ext = path.extname(file.originalname).toLowerCase();
  return MIME_BY_EXT[ext] || 'application/octet-stream';
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED') || msg.includes('403')) {
    return {
      status: 403,
      message: 'Gemini API key check failed. Verify GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
    return {
      status: 429,
      message: 'Rate limit reached on free tier. Please wait a moment and try again.',
    };
  }
  return { status: 500, message: msg || 'Gemini request failed.' };
}

// 1. Multi-turn Gemini Chatbot (SSE streaming)
app.post('/api/gemini/chat', async (req, res) => {
  const { message, history = [], systemInstruction, mode = 'general' } = req.body ?? {};
  if (typeof message !== 'string' || !message.trim()) {
    res.status(400).json({ error: 'Message text is required.' });
    return;
  }

  const { model, thinkingConfig } = resolveFreeTierChatConfig(String(mode));
  const safeHistory = Array.isArray(history)
    ? history
        .filter(
          (item): item is { role: 'user' | 'model'; text: string } =>
            Boolean(item) &&
            (item.role === 'user' || item.role === 'model') &&
            typeof item.text === 'string' &&
            item.text.trim().length > 0,
        )
        .map((item) => ({
          role: item.role,
          parts: [{ text: item.text }],
        }))
    : [];

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  try {
    const chat = ai.chats.create({
      model,
      history: safeHistory,
      config: {
        systemInstruction:
          typeof systemInstruction === 'string' && systemInstruction.trim()
            ? systemInstruction.trim()
            : 'You are Mitra, an academic & engineering assistant for NIELIT Gorakhpur students and faculty.',
        ...(thinkingConfig ? { thinkingConfig } : {}),
      },
    });

    const stream = await chat.sendMessageStream({ message: message.trim() });
    for await (const chunk of stream) {
      if (chunk.text) {
        res.write(`data: ${JSON.stringify({ text: chunk.text, model })}\n\n`);
      }
    }
    res.write(`data: ${JSON.stringify({ done: true, model })}\n\n`);
    res.end();
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.write(`data: ${JSON.stringify({ error: formatted.message })}\n\n`);
    res.end();
  }
});

// 2. Analyze Docs & Files (.pdf, .docx, .xlsx, .pptx)
app.post('/api/gemini/analyze-doc', upload.single('file'), async (req, res) => {
  const file = req.file;
  const question =
    typeof req.body?.question === 'string' && req.body.question.trim()
      ? req.body.question.trim()
      : 'Summarize the key points and extract structured information from this document.';

  if (!file) {
    res.status(400).json({ error: 'Please upload a PDF, DOCX, XLSX, or PPTX file.' });
    return;
  }

  const mimeType = resolveMimeType(file);
  const allowedDocMimes = new Set([
    MIME_BY_EXT['.pdf'],
    MIME_BY_EXT['.docx'],
    MIME_BY_EXT['.xlsx'],
    MIME_BY_EXT['.pptx'],
    MIME_BY_EXT['.txt'],
    MIME_BY_EXT['.csv'],
  ]);
  if (!allowedDocMimes.has(mimeType)) {
    res.status(400).json({
      error: 'Unsupported file type. Upload .pdf, .docx, .xlsx, .pptx, .txt, or .csv.',
    });
    return;
  }

  let uploadedFileName: string | null = null;
  try {
    let docPart:
      | { inlineData: { mimeType: string; data: string } }
      | { fileData: { fileUri: string; mimeType: string } };

    if (file.size <= 10 * 1024 * 1024) {
      docPart = {
        inlineData: {
          mimeType,
          data: file.buffer.toString('base64'),
        },
      };
    } else {
      const blob = new Blob([new Uint8Array(file.buffer)], { type: mimeType });
      const uploaded = await ai.files.upload({
        file: blob,
        config: { mimeType, displayName: file.originalname },
      });
      uploadedFileName = uploaded.name ?? null;
      docPart = {
        fileData: {
          fileUri: uploaded.uri ?? '',
          mimeType: uploaded.mimeType ?? mimeType,
        },
      };
    }

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: {
        parts: [
          docPart,
          {
            text: `Analyze the attached file "${file.originalname}" and answer: ${question}`,
          },
        ],
      },
      config: {
        systemInstruction:
          'You are an academic document analyst for NIELIT Gorakhpur. Ground every fact strictly in the uploaded file.',
        responseMimeType: 'application/json',
        responseSchema: DOC_ANALYSIS_SCHEMA,
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim());
    res.json({
      fileName: file.originalname,
      mimeType,
      sizeBytes: file.size,
      analysis: parsed,
    });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  } finally {
    if (uploadedFileName) {
      ai.files.delete({ name: uploadedFileName }).catch(() => undefined);
    }
  }
});

// 3. Semantic & Multimodal Search using gemini-embedding-2
app.post('/api/gemini/embed-search', upload.single('media'), async (req, res) => {
  const query = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
  const media = req.file;

  if (!query && !media) {
    res.status(400).json({ error: 'Provide a search query, image, or audio clip.' });
    return;
  }

  try {
    const queryVector = await embedMultimodalQuery({
      text: query || undefined,
      fileBuffer: media?.buffer,
      fileMimeType: media ? resolveMimeType(media) : undefined,
    });

    const corpus = getAllCampusCorpus();
    const scored = await Promise.all(
      corpus.map(async (item) => {
        const vec = await getCorpusEmbedding(item);
        const similarity = cosineSimilarity(queryVector, vec);
        return {
          ...item,
          similarity: Number((similarity * 100).toFixed(1)),
        };
      }),
    );

    scored.sort((a, b) => b.similarity - a.similarity);
    res.json({
      model: 'gemini-embedding-2',
      dimensions: queryVector.length,
      results: scored.slice(0, 6),
    });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/gemini/embed-corpus', (req, res) => {
  const { title, category = 'Custom Note', branch = 'ALL', content } = req.body ?? {};
  if (
    typeof title !== 'string' ||
    !title.trim() ||
    typeof content !== 'string' ||
    !content.trim()
  ) {
    res.status(400).json({ error: 'Title and content are required.' });
    return;
  }
  const created = addCustomCorpusItem({
    title: title.trim().slice(0, 120),
    category: String(category).slice(0, 40),
    branch: String(branch).slice(0, 20),
    content: content.trim().slice(0, 1500),
  });
  res.status(201).json(created);
});

// 4. Protected Cloud SQL (PostgreSQL via Drizzle) + Firebase Auth routes
app.get('/api/sql/records', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user?.uid;
    if (!uid) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const rows = await listUserCampusRecords(uid);
    res.json({ records: rows });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to fetch SQL records';
    res.status(500).json({ error: message });
  }
});

app.post('/api/sql/records', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user?.uid;
    if (!uid) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const { title, branch = 'CSE', category = 'Study Note', content } = req.body ?? {};
    if (
      typeof title !== 'string' ||
      !title.trim() ||
      typeof content !== 'string' ||
      !content.trim()
    ) {
      res.status(400).json({ error: 'Title and content are required.' });
      return;
    }

    const record = await createUserCampusRecord(
      uid,
      req.user?.email ?? `${uid}@firebase.local`,
      typeof req.user?.name === 'string' ? req.user.name : null,
      {
        title: title.trim().slice(0, 140),
        branch: String(branch).slice(0, 20),
        category: String(category).slice(0, 40),
        content: content.trim().slice(0, 2000),
      },
    );
    res.status(201).json({ record });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to save SQL record';
    res.status(500).json({ error: message });
  }
});

app.delete('/api/sql/records/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user?.uid;
    const idNum = Number(req.params.id);
    if (!uid || !Number.isInteger(idNum) || idNum <= 0) {
      res.status(400).json({ error: 'Invalid record identifier.' });
      return;
    }
    const removed = await deleteUserCampusRecord(uid, idNum);
    if (!removed) {
      res.status(404).json({ error: 'Record not found.' });
      return;
    }
    res.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to delete SQL record';
    res.status(500).json({ error: message });
  }
});

// 5. Export entire project source as a single file bundle or runnable ZIP for VS Code / APK packaging
const SAFE_ROOT_FILES = [
  'package.json',
  'index.html',
  'vite.config.ts',
  'tsconfig.json',
  'capacitor.config.json',
  'BUILD_APK_GUIDE.md',
  '.github/workflows/build-apk.yml',
  'metadata.json',
  'firestore.rules',
  'firebase-blueprint.json',
  'firebase-applet-config.json',
  'server.ts',
];

const TEXT_EXTENSIONS = new Set([
  '.ts',
  '.tsx',
  '.js',
  '.mjs',
  '.css',
  '.json',
  '.html',
  '.rules',
  '.md',
]);

const ASSET_EXTENSIONS = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.svg',
  '.ico',
  ...TEXT_EXTENSIONS,
]);

async function collectFiles(
  dir: string,
  rootDir: string,
  allowedExts: Set<string>,
  out: string[],
) {
  try {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    entries.sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      if (entry.name.startsWith('.') || entry.name === 'node_modules' || entry.name === 'dist') {
        continue;
      }
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        await collectFiles(full, rootDir, allowedExts, out);
      } else if (entry.isFile() && allowedExts.has(path.extname(entry.name).toLowerCase())) {
        out.push(path.relative(rootDir, full).replace(/\\/g, '/'));
      }
    }
  } catch {
    // Directory may not exist
  }
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = CRC_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function buildZipBuffer(entries: Array<{ name: string; data: Buffer }>): Buffer {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name, 'utf8');
    const raw = entry.data;
    const compressed = zlib.deflateRawSync(raw);
    const crc = crc32(raw);

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0x0800, 6);
    localHeader.writeUInt16LE(8, 8);
    localHeader.writeUInt16LE(0, 10);
    localHeader.writeUInt16LE(0x5421, 12);
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(compressed.length, 18);
    localHeader.writeUInt32LE(raw.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    localParts.push(localHeader, nameBuf, compressed);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0x0800, 8);
    centralHeader.writeUInt16LE(8, 10);
    centralHeader.writeUInt16LE(0, 12);
    centralHeader.writeUInt16LE(0x5421, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(compressed.length, 20);
    centralHeader.writeUInt32LE(raw.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);

    centralParts.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + compressed.length;
  }

  const centralDir = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralDir.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralDir, eocd]);
}

app.get('/api/export/zip', async (_req, res) => {
  try {
    const rootDir = process.cwd();
    const filePaths: string[] = [];

    for (const rel of SAFE_ROOT_FILES) {
      try {
        await fs.access(path.join(rootDir, rel));
        filePaths.push(rel);
      } catch {
        // Optional root file missing
      }
    }

    await collectFiles(path.join(rootDir, 'src'), rootDir, TEXT_EXTENSIONS, filePaths);
    await collectFiles(path.join(rootDir, 'public'), rootDir, ASSET_EXTENSIONS, filePaths);

    const zipEntries = await Promise.all(
      filePaths.map(async (rel) => ({
        name: `nielit-contact-app/${rel}`,
        data: await fs.readFile(path.join(rootDir, rel)),
      })),
    );

    const zipBuffer = buildZipBuffer(zipEntries);
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="NIELIT_Contact_VSCode_Project.zip"',
    );
    res.send(zipBuffer);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to create project ZIP.';
    res.status(500).json({ error: message });
  }
});

app.get('/api/export/bundle', async (_req, res) => {
  try {
    const rootDir = process.cwd();
    const filePaths: string[] = [];

    for (const rel of SAFE_ROOT_FILES) {
      try {
        await fs.access(path.join(rootDir, rel));
        filePaths.push(rel);
      } catch {
        // Optional root file missing
      }
    }

    await collectFiles(path.join(rootDir, 'src'), rootDir, TEXT_EXTENSIONS, filePaths);

    const sections: string[] = [
      `================================================================================`,
      `NIELIT CONTACT — COMPLETE PROJECT CODE BUNDLE (SINGLE-FILE EXPORT)`,
      `Generated: ${new Date().toISOString()}`,
      `Files included: ${filePaths.length}`,
      ``,
      `HOW TO USE IN VS CODE COPILOT TO BUILD AN ANDROID APK:`,
      `1. Recreate each file below using its "===== FILE: <path> =====" header.`,
      `2. Also keep campus images inside public/assets/aistudio/ (WhatsApp images).`,
      `3. For an Android APK matching this exact mobile UI (with bottom navigation bar):`,
      `   - Option A (Recommended - 100% Identical UI): Wrap with Capacitor:`,
      `     npm install && npm install @capacitor/core @capacitor/cli @capacitor/android`,
      `     npx cap init "NIELIT Contact" "in.ac.nielit.gkp.contact" --web-dir dist`,
      `     npm run build && npx cap add android && npx cap sync android`,
      `     Then open android/ in Android Studio or run: cd android && ./gradlew assembleRelease`,
      `   - Option B (Native Flutter): Port screens using the included flutterPatchFiles.ts`,
      `     and connect SUPABASE_URL + SUPABASE_PUBLISHABLE_KEY via --dart-define-from-file.`,
      `4. Security note: Never commit .env, GEMINI_API_KEY, or Supabase service_role keys.`,
      `================================================================================\n`,
    ];

    for (const rel of filePaths) {
      const content = await fs.readFile(path.join(rootDir, rel), 'utf8');
      sections.push(`\n===== FILE: ${rel} =====\n${content}\n===== END FILE: ${rel} =====\n`);
    }

    const bundleText = sections.join('\n');
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="NIELIT_Contact_All_In_One_Code.txt"',
    );
    res.send(bundleText);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to build code bundle.';
    res.status(500).json({ error: message });
  }
});

// 6. WebSocket bridges for Gemini Live API (Voice + Live Translation)
const server = http.createServer(app);
const wss = new WebSocketServer({ noServer: true });

function sendWsJson(ws: WebSocket, payload: Record<string, unknown>) {
  if (ws.readyState === ws.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

server.on('upgrade', (request, socket, head) => {
  const url = new URL(request.url ?? '/', `http://${request.headers.host ?? 'localhost'}`);
  if (url.pathname !== '/ws/live-voice' && url.pathname !== '/ws/live-translate') {
    return;
  }

  wss.handleUpgrade(request, socket, head, async (clientWs) => {
    const isTranslate = url.pathname === '/ws/live-translate';
    const targetLang = url.searchParams.get('targetLang') || 'hi';
    const voiceName = url.searchParams.get('voiceName') || 'Zephyr';

    let session: Awaited<ReturnType<typeof ai.live.connect>> | null = null;
    try {
      session = await ai.live.connect({
        model: isTranslate ? 'gemini-3.5-live-translate-preview' : 'gemini-3.8-live',
        config: isTranslate
          ? {
              responseModalities: [Modality.AUDIO],
              inputAudioTranscription: {},
              outputAudioTranscription: {},
              translationConfig: {
                targetLanguageCode: targetLang,
                echoTargetLanguage: false,
              },
            }
          : {
              responseModalities: [Modality.AUDIO],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName },
                },
              },
              inputAudioTranscription: {},
              outputAudioTranscription: {},
              systemInstruction:
                'You are Mitra, the friendly spoken campus assistant for NIELIT Gorakhpur. Give concise, helpful spoken answers about courses, exams, attendance, and engineering topics.',
            },
        callbacks: {
          onopen: () => {
            sendWsJson(clientWs, { ready: true });
          },
          onmessage: (message: LiveServerMessage) => {
            const content = message.serverContent;
            if (content?.inputTranscription?.text) {
              sendWsJson(clientWs, {
                inputTranscript: content.inputTranscription.text,
              });
            }
            if (content?.outputTranscription?.text) {
              sendWsJson(clientWs, {
                outputTranscript: content.outputTranscription.text,
              });
            }
            for (const part of content?.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                sendWsJson(clientWs, { audio: part.inlineData.data });
              }
            }
            if (content?.interrupted) {
              sendWsJson(clientWs, { interrupted: true });
            }
            if (content?.turnComplete) {
              sendWsJson(clientWs, { turnComplete: true });
            }
          },
          onerror: (err) => {
            const errMsg = err instanceof Error ? err.message : 'Live session error';
            sendWsJson(clientWs, { error: errMsg });
          },
          onclose: () => {
            sendWsJson(clientWs, { closed: true });
          },
        },
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      sendWsJson(clientWs, { error: formatted.message });
      clientWs.close();
      return;
    }

    clientWs.on('message', (raw) => {
      if (!session) return;
      try {
        const parsed = JSON.parse(raw.toString()) as {
          audio?: string;
          text?: string;
        };
        if (parsed.audio) {
          session.sendRealtimeInput({
            audio: { data: parsed.audio, mimeType: 'audio/pcm;rate=16000' },
          });
        } else if (!isTranslate && parsed.text) {
          session.sendRealtimeInput({ text: parsed.text });
        }
      } catch {
        // Ignore malformed frame
      }
    });

    clientWs.on('close', () => {
      try {
        session?.close();
      } catch {
        // Ignore teardown errors
      }
    });
  });
});

async function startServer() {
  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    if (!process.env.DISABLE_HMR) {
      process.env.DISABLE_HMR = 'true';
    }
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: { server, path: '/__vite_ws' },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`NIELIT Contact server running on http://localhost:${PORT}`);
  });
}

void startServer();
