import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

export const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

export interface CampusCorpusItem {
  id: string;
  title: string;
  category: string;
  branch: string;
  content: string;
}

const DEFAULT_CAMPUS_CORPUS: CampusCorpusItem[] = [
  {
    id: 'course-cse',
    title: 'B.Tech Computer Science & Engineering (CSE)',
    category: 'Course',
    branch: 'CSE',
    content:
      '4-year B.Tech programme at NIELIT Gorakhpur covering Software Development, Data Structures, Algorithms, Database Systems, Operating Systems, Computer Networks, Data Science, and AI & Machine Learning.',
  },
  {
    id: 'course-ece',
    title: 'B.Tech Electronics & Communications Engineering (ECE)',
    category: 'Course',
    branch: 'ECE',
    content:
      '4-year B.Tech programme at NIELIT Gorakhpur covering Digital Electronics, VLSI Design, Signals & Systems, Microcontrollers, Communication Systems, and Embedded Systems.',
  },
  {
    id: 'course-diploma',
    title: 'Diploma in Electronics & Short-Term IT Courses',
    category: 'Course',
    branch: 'DE',
    content:
      '3-year Diploma in Electronics (Circuit Design, Microcontrollers, Lab Practice) plus NIELIT CCC, O-Level, Python, Web Development, and Cyber Security programmes.',
  },
  {
    id: 'notice-midsem',
    title: 'Mid-Semester Examination Schedule',
    category: 'Notice',
    branch: 'ALL',
    content:
      'Mid-Semester examinations run from 1:00 PM in the main academic block. Confirm branch timetable and hall seating with the Examination Section.',
  },
  {
    id: 'notice-library',
    title: 'Library Extended Hours',
    category: 'Notice',
    branch: 'ALL',
    content:
      'NIELIT Gorakhpur Central Library reading room remains open until 8:00 PM during examination preparation weeks.',
  },
  {
    id: 'notice-project',
    title: 'Project Review Guidelines (CSE Dept)',
    category: 'Notice',
    branch: 'CSE',
    content:
      'Submit final semester project synopsis, architecture diagrams, and source repository link by 5:00 PM to the CSE project coordinator.',
  },
  {
    id: 'notes-ds',
    title: 'Data Structures & Algorithms — Unit 1–3 Lecture Notes',
    category: 'Notes',
    branch: 'CSE',
    content:
      'Complete lecture notes covering asymptotic complexity, arrays, linked lists, stacks, queues, binary search trees, AVL rotations, and graph traversals (BFS/DFS).',
  },
  {
    id: 'notes-de',
    title: 'Digital Electronics & Logic Gates — Lab & Theory PYQs',
    category: 'Notes',
    branch: 'ECE',
    content:
      'Previous year question papers and lab manual covering Karnaugh maps, combinational multiplexers, flip-flops, counters, and Verilog HDL simulation.',
  },
  {
    id: 'campus-admin',
    title: 'NIELIT Gorakhpur Campus & Student Helpdesk',
    category: 'Campus Info',
    branch: 'ALL',
    content:
      'Located at MMMUT Campus / Deoria Road, Gorakhpur (273010). Supports student attendance tracking, Lost & Found, Technical Helpdesk tickets, and solar-powered smart academic block.',
  },
];

const corpusEmbeddingCache = new Map<string, number[]>();
const customCorpusItems: CampusCorpusItem[] = [];

export function getAllCampusCorpus(): CampusCorpusItem[] {
  return [...DEFAULT_CAMPUS_CORPUS, ...customCorpusItems];
}

export function addCustomCorpusItem(item: Omit<CampusCorpusItem, 'id'>): CampusCorpusItem {
  const created: CampusCorpusItem = {
    ...item,
    id: `custom-${Date.now()}`,
  };
  customCorpusItems.unshift(created);
  return created;
}

export function cosineSimilarity(a: number[], b: number[]): number {
  const len = Math.min(a.length, b.length);
  if (len === 0) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}

export async function embedTextVector(text: string): Promise<number[]> {
  const result = await ai.models.embedContent({
    model: 'gemini-embedding-2',
    contents: text,
  });
  const values = result.embeddings?.[0]?.values;
  if (!values || values.length === 0) {
    throw new Error('Embedding API returned an empty vector.');
  }
  return values;
}

export async function embedMultimodalQuery(params: {
  text?: string;
  fileBuffer?: Buffer;
  fileMimeType?: string;
}): Promise<number[]> {
  const parts: Array<
    string | { inlineData: { data: string; mimeType: string } }
  > = [];
  if (params.text?.trim()) {
    parts.push(params.text.trim());
  }
  if (params.fileBuffer && params.fileMimeType) {
    parts.push({
      inlineData: {
        data: params.fileBuffer.toString('base64'),
        mimeType: params.fileMimeType,
      },
    });
  }
  const result = await ai.models.embedContent({
    model: 'gemini-embedding-2',
    contents: parts.length === 1 ? parts[0] : parts,
  });
  const values = result.embeddings?.[0]?.values;
  if (!values || values.length === 0) {
    throw new Error('Multimodal embedding failed to return a vector.');
  }
  return values;
}

export async function getCorpusEmbedding(item: CampusCorpusItem): Promise<number[]> {
  const cacheKey = `${item.id}:${item.title}:${item.content}`;
  const cached = corpusEmbeddingCache.get(cacheKey);
  if (cached) return cached;
  const vector = await embedTextVector(
    `${item.category} (${item.branch}): ${item.title}. ${item.content}`,
  );
  corpusEmbeddingCache.set(cacheKey, vector);
  return vector;
}

export function resolveFreeTierChatConfig(mode: string): {
  model: string;
  thinkingConfig?: { thinkingLevel: ThinkingLevel };
} {
  switch (mode) {
    case 'fast':
      return {
        model: 'gemini-3.1-flash-lite',
      };
    case 'reasoning':
      return {
        model: 'gemini-4-hydrogen',
        thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
      };
    case 'interactive':
      return {
        model: 'gemini-4-hydrogen',
        thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
      };
    case 'general':
    default:
      return {
        model: 'gemini-4-hydrogen',
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      };
  }
}

export const DOC_ANALYSIS_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    documentTitle: {
      type: Type.STRING,
      description: 'Detected title or topic of the uploaded file.',
    },
    summary: {
      type: Type.STRING,
      description: 'Concise executive summary grounded strictly in the document.',
    },
    keyPoints: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Bullet-point key takeaways extracted from the document.',
    },
    structuredData: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          label: { type: Type.STRING },
          value: { type: Type.STRING },
        },
      },
      description: 'Extracted structured metrics, dates, tables, or syllabus entities.',
    },
    answer: {
      type: Type.STRING,
      description: 'Direct answer to the user question grounded in the document.',
    },
  },
};
