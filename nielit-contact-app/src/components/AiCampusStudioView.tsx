import { useEffect, useRef, useState } from 'react';
import {
  Bot,
  Box,
  Database,
  FileText,
  Network,
  Languages,
  Mic,
  MicOff,
  Send,
  Sparkles,
  Upload,
  Volume2,
} from 'lucide-react';
import { Pcm24kPlayer, float32ToInt16Base64 } from '../lib/livePcmAudio';
import { CloudVaultPanel } from './CloudVaultPanel';
import { Campus3DScene } from './three/Campus3DScene';

type StudioTab =
  | 'chat'
  | 'voice'
  | 'translate'
  | 'docs'
  | 'search'
  | 'scene3d'
  | 'vault';

const CHAT_PRESETS = [
  {
    id: 'advisor',
    label: 'Campus Advisor',
    prompt:
      'You are Mitra, the official NIELIT Gorakhpur campus academic advisor. Be concise, clear, and practical.',
  },
  {
    id: 'cse',
    label: 'CSE Code Tutor',
    prompt:
      'You are a Computer Science professor at NIELIT Gorakhpur helping students master Data Structures, OS, DBMS, and clean code.',
  },
  {
    id: 'ece',
    label: 'ECE Lab Mentor',
    prompt:
      'You are an Electronics & VLSI mentor at NIELIT Gorakhpur guiding circuit analysis, digital logic, and embedded labs.',
  },
  {
    id: 'exam',
    label: 'Exam Prep Coach',
    prompt:
      'You are an exam revision coach for NIELIT Gorakhpur B.Tech and Diploma students. Break down answers into key exam points.',
  },
];

const CHAT_MODES = [
  { id: 'general', label: 'General (Hydrogen)' },
  { id: 'fast', label: 'Fast (Flash Lite)' },
  { id: 'reasoning', label: 'Deep Reasoning' },
  { id: 'interactive', label: 'Interactive Mentor' },
];

const TRANSLATE_LANGS = [
  { code: 'hi', label: 'Hindi (हिन्दी)' },
  { code: 'en', label: 'English' },
  { code: 'es', label: 'Spanish (Español)' },
  { code: 'fr', label: 'French (Français)' },
  { code: 'de', label: 'German (Deutsch)' },
  { code: 'ja', label: 'Japanese (日本語)' },
  { code: 'ta', label: 'Tamil (தமிழ்)' },
  { code: 'bn', label: 'Bengali (বাংলা)' },
  { code: 'ar', label: 'Arabic (العربية)' },
];

const LIVE_VOICES = ['Zephyr', 'Kore', 'Puck', 'Charon', 'Fenrir'];

interface ChatMsg {
  role: 'user' | 'model';
  text: string;
}

interface DocAnalysisResult {
  documentTitle?: string;
  summary?: string;
  keyPoints?: string[];
  structuredData?: Array<{ label?: string; value?: string }>;
  answer?: string;
}

interface SemanticMatch {
  id: string;
  title: string;
  category: string;
  branch: string;
  content: string;
  similarity: number;
}

export function AiCampusStudioView() {
  const [activeTab, setActiveTab] = useState<StudioTab>('chat');
  const [sceneFullscreen, setSceneFullscreen] = useState(false);

  // Chatbot state
  const [chatMode, setChatMode] = useState('general');
  const [presetId, setPresetId] = useState('advisor');
  const [systemInstruction, setSystemInstruction] = useState(CHAT_PRESETS[0].prompt);
  const [chatInput, setChatInput] = useState('');
  const [chatHistory, setChatHistory] = useState<ChatMsg[]>([
    {
      role: 'model',
      text: 'Namaste! Ask me anything about NIELIT Gorakhpur courses, CSE/ECE subjects, coding, or exam preparation.',
    },
  ]);
  const [chatBusy, setChatBusy] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  // Live Voice & Live Translation shared WebSocket refs
  const [voiceActive, setVoiceActive] = useState(false);
  const [voiceName, setVoiceName] = useState('Zephyr');
  const [voiceStatus, setVoiceStatus] = useState('Ready to start real-time voice');
  const [voiceTranscripts, setVoiceTranscripts] = useState<
    Array<{ who: 'You' | 'Mitra'; text: string }>
  >([]);

  const [translateActive, setTranslateActive] = useState(false);
  const [targetLang, setTargetLang] = useState('hi');
  const [translateStatus, setTranslateStatus] = useState(
    'Speak in any language for real-time speech translation',
  );
  const [translateTranscripts, setTranslateTranscripts] = useState<
    Array<{ who: 'Input' | 'Translated'; text: string }>
  >([]);

  const wsRef = useRef<WebSocket | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const playerRef = useRef<Pcm24kPlayer | null>(null);

  // Doc Analyzer state
  const [docFile, setDocFile] = useState<File | null>(null);
  const [docQuestion, setDocQuestion] = useState('');
  const [docBusy, setDocBusy] = useState(false);
  const [docError, setDocError] = useState<string | null>(null);
  const [docResult, setDocResult] = useState<{
    fileName: string;
    mimeType: string;
    analysis: DocAnalysisResult;
  } | null>(null);

  // Semantic Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchMedia, setSearchMedia] = useState<File | null>(null);
  const [searchBusy, setSearchBusy] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searchResults, setSearchResults] = useState<SemanticMatch[]>([]);
  const [newIndexTitle, setNewIndexTitle] = useState('');
  const [newIndexContent, setNewIndexContent] = useState('');
  const [indexNotice, setIndexNotice] = useState<string | null>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory]);

  const stopLiveAudioSession = () => {
    try {
      processorRef.current?.disconnect();
    } catch {
      // ignore
    }
    processorRef.current = null;
    mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
    mediaStreamRef.current = null;
    if (inputCtxRef.current && inputCtxRef.current.state !== 'closed') {
      void inputCtxRef.current.close();
    }
    inputCtxRef.current = null;
    playerRef.current?.close();
    playerRef.current = null;
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    setVoiceActive(false);
    setTranslateActive(false);
  };

  useEffect(() => {
    return () => {
      stopLiveAudioSession();
    };
  }, []);

  const startLiveSession = async (kind: 'voice' | 'translate') => {
    stopLiveAudioSession();
    const setStatus = kind === 'voice' ? setVoiceStatus : setTranslateStatus;
    setStatus('Requesting microphone & connecting...');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const qs =
        kind === 'voice'
          ? `voiceName=${encodeURIComponent(voiceName)}`
          : `targetLang=${encodeURIComponent(targetLang)}`;
      const path = kind === 'voice' ? '/ws/live-voice' : '/ws/live-translate';
      const ws = new WebSocket(`${proto}//${window.location.host}${path}?${qs}`);
      wsRef.current = ws;

      const player = new Pcm24kPlayer();
      playerRef.current = player;

      const inputCtx = new AudioContext({ sampleRate: 16000 });
      inputCtxRef.current = inputCtx;
      const source = inputCtx.createMediaStreamSource(stream);
      const processor = inputCtx.createScriptProcessor(4096, 1, 1);
      processorRef.current = processor;

      ws.onopen = () => {
        source.connect(processor);
        processor.connect(inputCtx.destination);
        if (kind === 'voice') {
          setVoiceActive(true);
          setVoiceStatus('Listening · 16kHz mic connected');
        } else {
          setTranslateActive(true);
          setTranslateStatus('Live translator active · Speak now');
        }
      };

      processor.onaudioprocess = (event) => {
        if (ws.readyState !== WebSocket.OPEN) return;
        const floatSamples = event.inputBuffer.getChannelData(0);
        const base64Audio = float32ToInt16Base64(floatSamples);
        ws.send(JSON.stringify({ audio: base64Audio }));
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(String(event.data)) as {
            audio?: string;
            inputTranscript?: string;
            outputTranscript?: string;
            interrupted?: boolean;
            error?: string;
            ready?: boolean;
          };

          if (msg.error) {
            setStatus(`Error: ${msg.error}`);
            stopLiveAudioSession();
            return;
          }
          if (msg.interrupted) {
            player.interrupt();
          }
          if (msg.audio) {
            player.enqueue(msg.audio);
          }
          if (msg.inputTranscript) {
            if (kind === 'voice') {
              setVoiceTranscripts((prev) => [
                ...prev.slice(-14),
                { who: 'You', text: msg.inputTranscript! },
              ]);
            } else {
              setTranslateTranscripts((prev) => [
                ...prev.slice(-14),
                { who: 'Input', text: msg.inputTranscript! },
              ]);
            }
          }
          if (msg.outputTranscript) {
            if (kind === 'voice') {
              setVoiceTranscripts((prev) => [
                ...prev.slice(-14),
                { who: 'Mitra', text: msg.outputTranscript! },
              ]);
            } else {
              setTranslateTranscripts((prev) => [
                ...prev.slice(-14),
                { who: 'Translated', text: msg.outputTranscript! },
              ]);
            }
          }
        } catch {
          // Ignore malformed WS packets
        }
      };

      ws.onerror = () => {
        setStatus('WebSocket connection failed.');
        stopLiveAudioSession();
      };

      ws.onclose = () => {
        setVoiceActive(false);
        setTranslateActive(false);
      };
    } catch (err) {
      setStatus(
        err instanceof Error ? err.message : 'Microphone permission denied.',
      );
      stopLiveAudioSession();
    }
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatInput.trim();
    if (!trimmed || chatBusy) return;

    const prevHistory = [...chatHistory];
    setChatHistory((prev) => [
      ...prev,
      { role: 'user', text: trimmed },
      { role: 'model', text: '' },
    ]);
    setChatInput('');
    setChatBusy(true);
    setChatError(null);

    try {
      const resp = await fetch('/api/gemini/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: prevHistory,
          systemInstruction,
          mode: chatMode,
        }),
      });

      if (!resp.ok || !resp.body) {
        const errJson = await resp.json().catch(() => ({}));
        throw new Error(errJson.error || 'Chat request failed.');
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n\n');
        buffer = lines.pop() ?? '';

        for (const chunk of lines) {
          if (!chunk.startsWith('data: ')) continue;
          const jsonStr = chunk.slice(6).trim();
          if (!jsonStr) continue;
          const payload = JSON.parse(jsonStr) as {
            text?: string;
            error?: string;
          };
          if (payload.error) {
            setChatError(payload.error);
          } else if (payload.text) {
            setChatHistory((prev) => {
              const next = [...prev];
              const last = next[next.length - 1];
              if (last && last.role === 'model') {
                next[next.length - 1] = {
                  ...last,
                  text: last.text + payload.text,
                };
              }
              return next;
            });
          }
        }
      }
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Chat stream error.');
    } finally {
      setChatBusy(false);
    }
  };

  const handleAnalyzeDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docFile) {
      setDocError('Select a PDF, DOCX, XLSX, or PPTX file first.');
      return;
    }
    setDocBusy(true);
    setDocError(null);
    try {
      const form = new FormData();
      form.append('file', docFile);
      if (docQuestion.trim()) {
        form.append('question', docQuestion.trim());
      }
      const resp = await fetch('/api/gemini/analyze-doc', {
        method: 'POST',
        body: form,
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Document analysis failed.');
      }
      setDocResult(data);
    } catch (err) {
      setDocError(err instanceof Error ? err.message : 'Analysis failed.');
    } finally {
      setDocBusy(false);
    }
  };

  const handleSemanticSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim() && !searchMedia) {
      setSearchError('Enter a question or upload an image/audio clip to match.');
      return;
    }
    setSearchBusy(true);
    setSearchError(null);
    try {
      const form = new FormData();
      if (searchQuery.trim()) form.append('query', searchQuery.trim());
      if (searchMedia) form.append('media', searchMedia);
      const resp = await fetch('/api/gemini/embed-search', {
        method: 'POST',
        body: form,
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Semantic search failed.');
      setSearchResults(Array.isArray(data.results) ? data.results : []);
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : 'Search error.');
    } finally {
      setSearchBusy(false);
    }
  };

  const handleAddCorpusEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newIndexTitle.trim() || !newIndexContent.trim()) return;
    setIndexNotice(null);
    try {
      const resp = await fetch('/api/gemini/embed-corpus', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newIndexTitle.trim(),
          content: newIndexContent.trim(),
        }),
      });
      if (!resp.ok) throw new Error('Could not index note.');
      setNewIndexTitle('');
      setNewIndexContent('');
      setIndexNotice('Added to live semantic search index.');
    } catch (err) {
      setIndexNotice(err instanceof Error ? err.message : 'Failed to index.');
    }
  };

  const tabs: Array<{ id: StudioTab; label: string; icon: typeof Bot }> = [
    { id: 'chat', label: 'AI Chatbot', icon: Bot },
    { id: 'voice', label: 'Live Voice', icon: Volume2 },
    { id: 'translate', label: 'Live Translate', icon: Languages },
    { id: 'docs', label: 'Analyze Docs', icon: FileText },
    { id: 'search', label: 'Smart Search', icon: Network },
    { id: 'scene3d', label: '3D Campus', icon: Box },
    { id: 'vault', label: 'SQL & Auth', icon: Database },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#1B2A31]">
            NIELIT Smart Campus Lab
          </h1>
          <p className="mt-0.5 text-xs text-[#68777A]">
            Gemini AI Chat, Real-Time Voice &amp; Translation, Document Analysis, Semantic Search, 3D Campus &amp; Cloud Databases
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5 rounded-2xl border border-[#E2E2D9] bg-white p-1.5">
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                if (activeTab !== tab.id) {
                  stopLiveAudioSession();
                }
                setActiveTab(tab.id);
              }}
              className={`inline-flex min-h-[38px] items-center gap-2 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                active
                  ? 'bg-[#12344E] text-white'
                  : 'text-[#68777A] hover:bg-[#F8F7F1] hover:text-[#12344E]'
              }`}
            >
              <tab.icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {activeTab === 'chat' && (
        <div className="grid gap-4 lg:grid-cols-12">
          <div className="space-y-4 rounded-2xl border border-[#E2E2D9] bg-white p-5 lg:col-span-4">
            <div>
              <label className="block text-xs font-bold text-[#12344E]">
                Response Mode
              </label>
              <select
                value={chatMode}
                onChange={(e) => setChatMode(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] px-3 py-2 text-sm"
              >
                {CHAT_MODES.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#12344E]">
                Chatbot Role Preset
              </label>
              <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                {CHAT_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setPresetId(p.id);
                      setSystemInstruction(p.prompt);
                    }}
                    className={`rounded-xl border px-2.5 py-2 text-left text-xs font-semibold ${
                      presetId === p.id
                        ? 'border-[#12344E] bg-[#EAF2F5] text-[#12344E]'
                        : 'border-[#E2E2D9] bg-[#F8F7F1] text-[#68777A]'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#12344E]">
                System Instruction
              </label>
              <textarea
                rows={4}
                value={systemInstruction}
                onChange={(e) => setSystemInstruction(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] px-3 py-2 text-xs text-[#1B2A31]"
              />
            </div>
          </div>

          <div className="flex h-[520px] flex-col rounded-2xl border border-[#E2E2D9] bg-white p-5 lg:col-span-8">
            <div className="flex-1 space-y-3 overflow-y-auto pr-1">
              {chatHistory.map((msg, idx) => (
                <div
                  key={idx}
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm whitespace-pre-wrap ${
                    msg.role === 'model'
                      ? 'border border-[#E2E2D9] bg-[#F8F7F1] text-[#1B2A31]'
                      : 'ml-auto bg-[#12344E] text-white'
                  }`}
                >
                  {msg.text || (chatBusy && idx === chatHistory.length - 1 ? '...' : '')}
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>

            {chatError && (
              <p className="mt-2 text-xs font-semibold text-[#E4895E]">{chatError}</p>
            )}

            <form onSubmit={handleSendChat} className="mt-3 flex gap-2">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Ask a multi-turn question..."
                className="flex-1 rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] px-4 py-2.5 text-sm focus:border-[#12344E] focus:outline-none"
              />
              <button
                type="submit"
                disabled={chatBusy}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#12344E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#176A75] disabled:opacity-60"
              >
                <Send className="h-4 w-4" />
                Send
              </button>
            </form>
          </div>
        </div>
      )}

      {activeTab === 'voice' && (
        <div className="mx-auto max-w-2xl space-y-4 rounded-3xl border border-[#E2E2D9] bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[#1B2A31]">
                Real-Time Voice Conversation
              </h2>
              <p className="text-xs text-[#68777A]">
                Two-way 16kHz mic input &amp; 24kHz audio playback via Gemini Live API (gemini-3.8-live)
              </p>
            </div>
            <select
              value={voiceName}
              disabled={voiceActive}
              onChange={(e) => setVoiceName(e.target.value)}
              className="rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] px-3 py-2 text-xs font-semibold text-[#12344E]"
            >
              {LIVE_VOICES.map((v) => (
                <option key={v} value={v}>
                  Voice: {v}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#F8F7F1] p-4">
            <span className="text-xs font-semibold text-[#12344E]">{voiceStatus}</span>
            {voiceActive ? (
              <button
                type="button"
                onClick={stopLiveAudioSession}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#E4895E] px-5 py-2 text-xs font-bold text-white"
              >
                <MicOff className="h-4 w-4" /> Stop Voice
              </button>
            ) : (
              <button
                type="button"
                onClick={() => startLiveSession('voice')}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#12344E] px-5 py-2 text-xs font-bold text-white hover:bg-[#176A75]"
              >
                <Mic className="h-4 w-4" /> Start Conversation
              </button>
            )}
          </div>

          <div className="max-h-72 space-y-2 overflow-y-auto rounded-2xl border border-[#E2E2D9] bg-[#F8F7F1] p-4">
            {voiceTranscripts.length === 0 ? (
              <p className="text-xs text-[#68777A]">
                Start the session and speak naturally into your microphone.
              </p>
            ) : (
              voiceTranscripts.map((t, i) => (
                <div key={i} className="text-sm">
                  <span className="font-bold text-[#12344E]">{t.who}: </span>
                  <span className="text-[#1B2A31]">{t.text}</span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {activeTab === 'translate' && (
        <div className="mx-auto max-w-2xl space-y-4 rounded-3xl border border-[#E2E2D9] bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[#1B2A31]">
                Live Speech-to-Speech Translation
              </h2>
              <p className="text-xs text-[#68777A]">
                Real-time interpreter powered by gemini-3.5-live-translate-preview
              </p>
            </div>
            <select
              value={targetLang}
              disabled={translateActive}
              onChange={(e) => setTargetLang(e.target.value)}
              className="rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] px-3 py-2 text-xs font-semibold text-[#12344E]"
            >
              {TRANSLATE_LANGS.map((l) => (
                <option key={l.code} value={l.code}>
                  Target: {l.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#F8F7F1] p-4">
            <span className="text-xs font-semibold text-[#12344E]">{translateStatus}</span>
            {translateActive ? (
              <button
                type="button"
                onClick={stopLiveAudioSession}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#E4895E] px-5 py-2 text-xs font-bold text-white"
              >
                <MicOff className="h-4 w-4" /> Stop Translator
              </button>
            ) : (
              <button
                type="button"
                onClick={() => startLiveSession('translate')}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#12344E] px-5 py-2 text-xs font-bold text-white hover:bg-[#176A75]"
              >
                <Languages className="h-4 w-4" /> Start Live Translation
              </button>
            )}
          </div>

          <div className="max-h-72 space-y-2 overflow-y-auto rounded-2xl border border-[#E2E2D9] bg-[#F8F7F1] p-4">
            {translateTranscripts.length === 0 ? (
              <p className="text-xs text-[#68777A]">
                Live input &amp; translated speech transcripts appear here as you talk.
              </p>
            ) : (
              translateTranscripts.map((t, i) => (
                <div
                  key={i}
                  className={`rounded-xl px-3 py-2 text-sm ${
                    t.who === 'Translated'
                      ? 'border border-[#E2E2D9] bg-white text-[#12344E]'
                      : 'text-[#46575D]'
                  }`}
                >
                  <span className="font-bold">{t.who}: </span>
                  <span>{t.text}</span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {activeTab === 'docs' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleAnalyzeDoc}
            className="space-y-4 rounded-2xl border border-[#E2E2D9] bg-white p-5 lg:col-span-5"
          >
            <div>
              <h2 className="font-display text-lg font-bold text-[#1B2A31]">
                Analyze Docs &amp; Files
              </h2>
              <p className="mt-0.5 text-xs text-[#68777A]">
                Upload PDF, Word (.docx), Excel (.xlsx), or PowerPoint (.pptx) for Gemini 4 Hydrogen extraction
              </p>
            </div>

            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-dashed border-[#12344E]/40 bg-[#F8F7F1] px-4 py-3 text-xs font-semibold text-[#12344E]">
              <span className="flex items-center gap-2 truncate">
                <Upload className="h-4 w-4 shrink-0" />
                {docFile ? docFile.name : 'Choose .pdf, .docx, .xlsx, or .pptx'}
              </span>
              <input
                type="file"
                accept=".pdf,.docx,.xlsx,.pptx,.txt,.csv"
                className="hidden"
                onChange={(e) => setDocFile(e.target.files?.[0] ?? null)}
              />
            </label>

            <textarea
              rows={3}
              value={docQuestion}
              onChange={(e) => setDocQuestion(e.target.value)}
              placeholder="Ask a specific question about the document (or leave blank for full summary & key points)..."
              className="w-full rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] px-3.5 py-2.5 text-sm"
            />

            {docError && (
              <p className="text-xs font-semibold text-[#E4895E]">{docError}</p>
            )}

            <button
              type="submit"
              disabled={docBusy}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#12344E] text-sm font-semibold text-white hover:bg-[#176A75] disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" />
              {docBusy ? 'Analyzing with Gemini...' : 'Analyze Document'}
            </button>
          </form>

          <div className="rounded-2xl border border-[#E2E2D9] bg-white p-5 lg:col-span-7">
            {!docResult ? (
              <div className="flex h-full min-h-[240px] items-center justify-center text-center text-sm text-[#68777A]">
                Upload a syllabus PDF, lab spreadsheet, or lecture deck to extract key points and structured answers.
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <div className="text-xs font-bold uppercase text-[#176A75]">
                    {docResult.fileName}
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#1B2A31]">
                    {docResult.analysis.documentTitle || 'Document Summary'}
                  </h3>
                  <p className="mt-1.5 text-sm text-[#46575D]">
                    {docResult.analysis.summary}
                  </p>
                </div>

                {docResult.analysis.answer && (
                  <div className="rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] p-3.5">
                    <div className="text-xs font-bold text-[#12344E]">Answer</div>
                    <p className="mt-1 text-sm text-[#1B2A31]">
                      {docResult.analysis.answer}
                    </p>
                  </div>
                )}

                {docResult.analysis.keyPoints && docResult.analysis.keyPoints.length > 0 && (
                  <div>
                    <div className="text-xs font-bold text-[#12344E]">Key Points</div>
                    <ul className="mt-1.5 space-y-1 text-sm text-[#46575D]">
                      {docResult.analysis.keyPoints.map((kp, i) => (
                        <li key={i}>· {kp}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {docResult.analysis.structuredData &&
                  docResult.analysis.structuredData.length > 0 && (
                    <div>
                      <div className="text-xs font-bold text-[#12344E]">
                        Extracted Data
                      </div>
                      <div className="mt-1.5 grid gap-2 sm:grid-cols-2">
                        {docResult.analysis.structuredData.map((row, i) => (
                          <div
                            key={i}
                            className="rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] p-2.5"
                          >
                            <div className="text-[11px] font-bold text-[#176A75]">
                              {row.label}
                            </div>
                            <div className="text-xs text-[#1B2A31]">{row.value}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'search' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <form
              onSubmit={handleSemanticSearch}
              className="space-y-3 rounded-2xl border border-[#E2E2D9] bg-white p-5"
            >
              <h2 className="font-display text-lg font-bold text-[#1B2A31]">
                Smart Search &amp; Match
              </h2>
              <p className="text-xs text-[#68777A]">
                Multimodal vector matching via gemini-embedding-2 (text, image, or audio query)
              </p>

              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by meaning (e.g. exam hall rules, binary trees, solar lab)..."
                className="w-full rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] px-3.5 py-2.5 text-sm"
              />

              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-dashed border-[#12344E]/40 bg-[#F8F7F1] px-3.5 py-2.5 text-xs font-semibold text-[#12344E]">
                <span className="truncate">
                  {searchMedia ? searchMedia.name : 'Optional: match an image or audio clip'}
                </span>
                <input
                  type="file"
                  accept="image/*,audio/*"
                  className="hidden"
                  onChange={(e) => setSearchMedia(e.target.files?.[0] ?? null)}
                />
              </label>

              {searchError && (
                <p className="text-xs font-semibold text-[#E4895E]">{searchError}</p>
              )}

              <button
                type="submit"
                disabled={searchBusy}
                className="min-h-[42px] w-full rounded-xl bg-[#12344E] text-sm font-semibold text-white hover:bg-[#176A75] disabled:opacity-60"
              >
                {searchBusy ? 'Computing Embeddings...' : 'Rank Semantic Matches'}
              </button>
            </form>

            <form
              onSubmit={handleAddCorpusEntry}
              className="space-y-2.5 rounded-2xl border border-[#E2E2D9] bg-white p-5"
            >
              <div className="text-xs font-bold text-[#12344E]">
                Add Note to Vector Index
              </div>
              <input
                type="text"
                value={newIndexTitle}
                onChange={(e) => setNewIndexTitle(e.target.value)}
                placeholder="Note title..."
                className="w-full rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] px-3 py-2 text-sm"
              />
              <textarea
                rows={2}
                value={newIndexContent}
                onChange={(e) => setNewIndexContent(e.target.value)}
                placeholder="Content to index..."
                className="w-full rounded-xl border border-[#E2E2D9] bg-[#F8F7F1] px-3 py-2 text-sm"
              />
              {indexNotice && (
                <p className="text-xs font-semibold text-[#176A75]">{indexNotice}</p>
              )}
              <button
                type="submit"
                className="min-h-[38px] w-full rounded-xl border border-[#12344E] text-xs font-semibold text-[#12344E] hover:bg-[#EAF2F5]"
              >
                Add to Campus Search Index
              </button>
            </form>
          </div>

          <div className="space-y-3 rounded-2xl border border-[#E2E2D9] bg-white p-5 lg:col-span-7">
            <h3 className="font-display text-base font-bold text-[#1B2A31]">
              Cosine Similarity Matches
            </h3>
            {searchResults.length === 0 ? (
              <p className="text-sm text-[#68777A]">
                Run a semantic query to rank NIELIT courses, notices, and notes by cosine similarity.
              </p>
            ) : (
              searchResults.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-[#E2E2D9] bg-[#F8F7F1] p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-display text-sm font-bold text-[#12344E]">
                      {item.title}
                    </div>
                    <span className="text-xs font-extrabold tabular-nums text-[#176A75]">
                      {item.similarity}% match
                    </span>
                  </div>
                  <div className="mt-0.5 text-[11px] font-semibold text-[#68777A]">
                    {item.category} · {item.branch}
                  </div>
                  <p className="mt-1.5 text-xs text-[#46575D]">{item.content}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {activeTab === 'scene3d' && (
        <Campus3DScene
          isFullscreen={sceneFullscreen}
          onToggleFullscreen={() => setSceneFullscreen((v) => !v)}
        />
      )}

      {activeTab === 'vault' && <CloudVaultPanel />}
    </div>
  );
}
