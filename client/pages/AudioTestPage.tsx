import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AudioRecorder,
  BlobVisualizer,
  Button,
  Card,
  Input,
  MicVisualizer,
  PageLayout,
  WaveVisualizer,
  useApp,
} from 'ugly-app/client';
import type {
  AudioVisualizer,
  BlobStyleType,
  BlobVisualizerFunctions,
} from 'ugly-app/client';

// ─── Types ───────────────────────────────────────────────────────────────────

/** Raw WebSocket-like interface used by STT/TTS sections for streaming audio. */
interface RawSocket {
  send(msg: unknown): void;
  on(e: string, h: (m: unknown) => void): void;
  off(e: string, h: (m: unknown) => void): void;
}

type Tab = 'stt' | 'tts';
type STTMode = 'continuous' | 'push-to-talk';

type CanvasVizType = 'wave';
type VizType = CanvasVizType | 'mic' | BlobStyleType;

const vizOptions: { key: VizType; label: string }[] = [
  { key: 'wave', label: 'Wave' },
  { key: 'mic', label: 'Mic Bars' },
  { key: 'organic', label: 'Blob: Organic' },
  { key: 'metaball', label: 'Blob: Metaball' },
  { key: 'siri', label: 'Blob: Siri' },
  { key: 'particle', label: 'Blob: Particle' },
  { key: 'orbs', label: 'Blob: Orbs' },
];

const canvasVizTypes = new Set<string>(['wave']);
const blobVizTypes = new Set<string>([
  'organic',
  'metaball',
  'siri',
  'particle',
  'orbs',
]);

interface LogEntry {
  ts: number;
  msg: string;
  kind: 'info' | 'ok' | 'err';
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function fmt(ms: number): string {
  return ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(1)}s`;
}

function createCanvasViz(_type: CanvasVizType): AudioVisualizer {
  return new WaveVisualizer();
}

function pcm16ToFloat32(buffer: ArrayBuffer): Float32Array {
  const int16 = new Int16Array(buffer);
  const float32 = new Float32Array(int16.length);
  for (let i = 0; i < int16.length; i++) {
    float32[i] = (int16[i] ?? 0) / 32768;
  }
  return float32;
}

// ─── Canvas Visualizer Wrapper ───────────────────────────────────────────────

function CanvasVizView({
  type,
  analyzer,
}: {
  type: CanvasVizType;
  analyzer: AnalyserNode | null;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const vizRef = useRef<AudioVisualizer | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const viz = createCanvasViz(type);
    vizRef.current = viz;
    if (analyzer) viz.setAnalyzer(analyzer);
    void viz.attach(canvas);
    return () => {
      viz.detach();
      vizRef.current = null;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type]);

  useEffect(() => {
    vizRef.current?.setAnalyzer(analyzer);
  }, [analyzer]);

  return (
    <canvas
      ref={canvasRef}
      width={600}
      height={200}
      style={{ width: '100%', height: 200, borderRadius: 8, background: '#111' }}
    />
  );
}

// ─── Visualizer Switcher ─────────────────────────────────────────────────────

function VisualizerView({
  vizType,
  analyzer,
}: {
  vizType: VizType;
  analyzer: AnalyserNode | null;
}) {
  const blobRef = useRef<BlobVisualizerFunctions>(null);

  useEffect(() => {
    blobRef.current?.setAnalyzer(analyzer);
  }, [analyzer]);

  if (canvasVizTypes.has(vizType)) {
    return <CanvasVizView type={vizType as CanvasVizType} analyzer={analyzer} />;
  }
  if (vizType === 'mic') {
    return analyzer ? (
      <MicVisualizer analyzer={analyzer} height={200} />
    ) : (
      <div style={{ height: 200, background: '#111', borderRadius: 8 }} />
    );
  }
  if (blobVizTypes.has(vizType)) {
    return (
      <div style={{ height: 300, position: 'relative' }}>
        <BlobVisualizer
          blobRef={blobRef}
          style={vizType as BlobStyleType}
        />
      </div>
    );
  }
  return null;
}

// ─── Mic Analyzer Hook ──────────────────────────────────────────────────────

function useMicAnalyzer() {
  const ctxRef = useRef<AudioContext | null>(null);
  const analyzerRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [analyzer, setAnalyzer] = useState<AnalyserNode | null>(null);

  const start = useCallback(async () => {
    if (ctxRef.current) return analyzerRef.current;
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true },
    });
    const ctx = new AudioContext();
    const source = ctx.createMediaStreamSource(stream);
    const node = ctx.createAnalyser();
    node.fftSize = 2048;
    source.connect(node);
    ctxRef.current = ctx;
    analyzerRef.current = node;
    streamRef.current = stream;
    setAnalyzer(node);
    return node;
  }, []);

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => { t.stop(); });
    void ctxRef.current?.close().catch(() => { /* noop */ });
    ctxRef.current = null;
    analyzerRef.current = null;
    streamRef.current = null;
    setAnalyzer(null);
  }, []);

  return { analyzer, start, stop };
}

// ─── TTS Output Analyzer Hook ───────────────────────────────────────────────

function useTTSAnalyzer() {
  const ctxRef = useRef<AudioContext | null>(null);
  const analyzerRef = useRef<AnalyserNode | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const [analyzer, setAnalyzer] = useState<AnalyserNode | null>(null);

  const init = useCallback(() => {
    if (ctxRef.current) return;
    const ctx = new AudioContext({ sampleRate: 24000 });
    const node = ctx.createAnalyser();
    node.fftSize = 2048;
    const gain = ctx.createGain();
    gain.connect(node);
    node.connect(ctx.destination);
    ctxRef.current = ctx;
    analyzerRef.current = node;
    gainRef.current = gain;
    setAnalyzer(node);
  }, []);

  const playChunk = useCallback((base64Audio: string) => {
    const ctx = ctxRef.current;
    const gain = gainRef.current;
    if (!ctx || !gain) return;
    const binary = atob(base64Audio);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    const float32 = pcm16ToFloat32(bytes.buffer);
    const buffer = ctx.createBuffer(1, float32.length, 24000);
    buffer.getChannelData(0).set(float32);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(gain);
    source.start();
  }, []);

  const close = useCallback(() => {
    void ctxRef.current?.close().catch(() => { /* noop */ });
    ctxRef.current = null;
    analyzerRef.current = null;
    gainRef.current = null;
    setAnalyzer(null);
  }, []);

  return { analyzer, init, playChunk, close };
}

// ─── STT Section ─────────────────────────────────────────────────────────────

let sttCounter = 0;

function STTSection({ socket }: { socket: RawSocket }) {
  const [sttMode, setSTTMode] = useState<STTMode>('continuous');
  const [vizType, setVizType] = useState<VizType>('mic');
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [transcriptHistory, setTranscriptHistory] = useState<string[]>([]);
  const [logs, setLogs] = useState<LogEntry[]>([]);

  const mic = useMicAnalyzer();
  const streamIdRef = useRef<string | null>(null);
  const recorderRef = useRef<AudioRecorder | null>(null);
  const chunkCountRef = useRef(0);

  function addLog(msg: string, kind: LogEntry['kind'] = 'info') {
    const prefix = '[STT]';
    if (kind === 'err') console.error(prefix, msg);
    else console.log(prefix, msg);
    setLogs((prev) => [...prev, { ts: Date.now(), msg, kind }]);
  }

  const handleMessage = useCallback(  
    (msg: unknown) => {
      const m = msg as { type: string; streamId: string; text?: string; isFinal?: boolean; message?: string };
      if (m.streamId !== streamIdRef.current) return;
      if (m.type === 'stt:transcript') {
        addLog(`Transcript${m.isFinal ? ' (final)' : ''}: ${m.text ?? ''}`, m.isFinal ? 'ok' : 'info');
        setTranscript(m.text ?? '');
        if (m.isFinal && m.text) {
          setTranscriptHistory((prev) => [...prev, m.text!]);
          setTranscript('');
        }
      } else if (m.type === 'stt:error') {
        addLog(`STT error: ${m.message ?? 'unknown'}`, 'err');
        stopListening();
      } else if (m.type === 'stt:stopped') {
        addLog(`STT stopped — sent ${chunkCountRef.current} audio chunks`, 'ok');
      }
    },
    [],
  );

  async function startListening() {
    const streamId = `stt-${++sttCounter}`;
    streamIdRef.current = streamId;
    setTranscript('');
    setLogs([]);
    chunkCountRef.current = 0;

    const started = Date.now();
    addLog(`Mode: ${sttMode}${sttMode === 'continuous' ? ' (VAD enabled)' : ''}`);

    socket.on('message', handleMessage);

    const startMsg = {
      type: 'stt:start' as const,
      streamId,
      mode: sttMode === 'continuous' ? ('realtime' as const) : ('batch' as const),
      enableVAD: sttMode === 'continuous',
    };
    socket.send(startMsg);

    // Wait for ready
    await new Promise<void>((resolve) => {
      const readyHandler = (msg: unknown) => {
        const m = msg as { type: string; streamId: string };
        if (m.type === 'stt:ready' && m.streamId === streamId) {
          socket.off('message', readyHandler);
          resolve();
        }
      };
      socket.on('message', readyHandler);
      setTimeout(() => {
        socket.off('message', readyHandler);
        resolve();
      }, 5000);
    });

    addLog(`Ready in ${fmt(Date.now() - started)}`, 'ok');

    // Start mic for visualization
    await mic.start();

    // Start recording with AudioRecorder (uses AudioWorkletNode)
    if (!recorderRef.current) recorderRef.current = new AudioRecorder();
    await recorderRef.current.start((audio) => {
      chunkCountRef.current++;
      socket.send({ type: 'stt:audio', streamId: streamIdRef.current, audio });
    });
    addLog('Recording started', 'ok');

    setListening(true);
    addLog('Listening…');
  }

  function stopListening() {
    recorderRef.current?.stop();
    mic.stop();
    if (streamIdRef.current) {
      socket.send({ type: 'stt:stop', streamId: streamIdRef.current });
    }
    socket.off('message', handleMessage);
    setListening(false);
  }

  // Push-to-talk handlers
  function handlePTTDown() {
    if (!listening) void startListening();
  }
  function handlePTTUp() {
    if (listening) stopListening();
  }

  // Cleanup on unmount
  useEffect(() => {  
    return () => {
      recorderRef.current?.stop();
      mic.stop();
      if (streamIdRef.current) {
        socket.send({ type: 'stt:stop', streamId: streamIdRef.current });
      }
      socket.off('message', handleMessage);
    };
  }, []);

  return (
    <div>
      {/* Mode toggle */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
        {(['continuous', 'push-to-talk'] as STTMode[]).map((m) => (
          <button
            key={m}
            onClick={() => { if (!listening) setSTTMode(m); }}
            style={{ fontWeight: sttMode === m ? 'bold' : 'normal' }}
          >
            {m === 'continuous' ? 'Continuous (VAD)' : 'Push to Talk'}
          </button>
        ))}
      </div>

      {/* Visualizer picker */}
      <div style={{ marginBottom: 12 }}>
        <label>Visualizer: </label>
        <select
          value={vizType}
          onChange={(e) => { setVizType(e.target.value as VizType); }}
        >
          {vizOptions.map((v) => (
            <option key={v.key} value={v.key}>{v.label}</option>
          ))}
        </select>
      </div>

      {/* Visualizer */}
      <Card>
        <VisualizerView vizType={vizType} analyzer={mic.analyzer} />
      </Card>

      {/* Controls */}
      <div style={{ marginTop: 12 }}>
        {sttMode === 'continuous' ? (
          <Button
            onClick={listening ? stopListening : () => void startListening()}
          >
            {listening ? 'Stop Listening' : 'Start Listening'}
          </Button>
        ) : (
          <button
            onPointerDown={handlePTTDown}
            onPointerUp={handlePTTUp}
            onPointerLeave={listening ? handlePTTUp : undefined}
            style={{
              padding: '8px 16px',
              fontSize: 16,
              borderRadius: 8,
              border: 'none',
              cursor: 'pointer',
              background: listening
                ? 'var(--app-error, #dc2626)'
                : 'var(--app-primary, #2563eb)',
              color: '#fff',
              userSelect: 'none',
              touchAction: 'none',
            }}
          >
            {listening ? 'Release to Stop' : 'Hold to Talk'}
          </button>
        )}
      </div>

      {/* Transcript */}
      {(transcript || transcriptHistory.length > 0) && (
        <Card>
          <p><strong>Transcript</strong></p>
          {transcriptHistory.map((t, i) => (
            <p key={i}>{t}</p>
          ))}
          {transcript && (
            <p style={{ opacity: 0.6, fontStyle: 'italic' }}>{transcript}</p>
          )}
        </Card>
      )}

      {/* Logs */}
      {logs.length > 0 && (
        <div style={{ marginTop: 8, fontSize: '0.85em', opacity: 0.7 }}>
          {logs.map((entry, i) => (
            <div key={i}>
              {entry.kind === 'err' ? '✗' : entry.kind === 'ok' ? '✓' : '·'}{' '}
              {entry.msg}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── TTS Section ─────────────────────────────────────────────────────────────

let ttsCounter = 0;

function TTSSection({ socket }: { socket: RawSocket }) {
  const [text, setText] = useState('');
  const [voice, setVoice] = useState('');
  const [vizType, setVizType] = useState<VizType>('wave');
  const [playing, setPlaying] = useState(false);
  const [currentWord, setCurrentWord] = useState('');
  const [wordHistory, setWordHistory] = useState<{ word: string; active: boolean }[]>([]);
  const [logs, setLogs] = useState<LogEntry[]>([]);

  const ttsAudio = useTTSAnalyzer();
  const streamIdRef = useRef<string | null>(null);
  const activeWordIdxRef = useRef(-1);

  function addLog(msg: string, kind: LogEntry['kind'] = 'info') {
    const prefix = '[TTS]';
    if (kind === 'err') console.error(prefix, msg);
    else console.log(prefix, msg);
    setLogs((prev) => [...prev, { ts: Date.now(), msg, kind }]);
  }

  const handleMessage = useCallback(  
    (msg: unknown) => {
      const m = msg as { type: string; streamId: string; audio?: string; word?: string; message?: string };
      if ((m as { streamId?: string }).streamId !== streamIdRef.current) return;

      if (m.type === 'tts:chunk' && m.audio) {
        ttsAudio.playChunk(m.audio);
        addLog(`Received audio chunk (${m.audio.length} b64 chars)`);
      } else if (m.type === 'tts:word' && m.word) {
        setCurrentWord(m.word);
        activeWordIdxRef.current++;
        const idx = activeWordIdxRef.current;
        setWordHistory((prev) => {
          const next = prev.map((w) => ({ ...w, active: false }));
          if (idx < next.length) {
            next[idx] = { ...next[idx]!, active: true };
          }
          return next;
        });
      } else if (m.type === 'tts:done') {
        setPlaying(false);
        setCurrentWord('');
        addLog('Playback complete', 'ok');
        socket.off('message', handleMessage);
      } else if (m.type === 'tts:error') {
        setPlaying(false);
        addLog(`TTS error: ${m.message ?? 'unknown'}`, 'err');
        socket.off('message', handleMessage);
      }
    },
    [],
  );

  function handlePlay() {
    if (!text.trim()) return;
    const streamId = `tts-${++ttsCounter}`;
    streamIdRef.current = streamId;
    activeWordIdxRef.current = -1;

    setPlaying(true);
    setCurrentWord('');
    setLogs([]);

    // Build word list for transcript highlighting
    const words = text.trim().split(/\s+/).map((w) => ({ word: w, active: false }));
    setWordHistory(words);

    ttsAudio.init();
    addLog(`Voice: ${voice || 'default'}`);
    addLog('Streaming…');

    socket.on('message', handleMessage);
    socket.send({
      type: 'tts:start',
      streamId,
      text: text.trim(),
      voice: voice || undefined,
      requestVisemes: false,
    });
  }

  function handleStop() {
    if (streamIdRef.current) {
      socket.send({ type: 'tts:cancel', streamId: streamIdRef.current });
    }
    socket.off('message', handleMessage);
    setPlaying(false);
    setCurrentWord('');
  }

  useEffect(() => {  
    return () => {
      if (streamIdRef.current) {
        socket.send({ type: 'tts:cancel', streamId: streamIdRef.current });
      }
      socket.off('message', handleMessage);
      ttsAudio.close();
    };
  }, []);

  return (
    <div>
      {/* Visualizer picker */}
      <div style={{ marginBottom: 12 }}>
        <label>Visualizer: </label>
        <select
          value={vizType}
          onChange={(e) => { setVizType(e.target.value as VizType); }}
        >
          {vizOptions.map((v) => (
            <option key={v.key} value={v.key}>{v.label}</option>
          ))}
        </select>
      </div>

      {/* Visualizer */}
      <Card>
        <VisualizerView vizType={vizType} analyzer={ttsAudio.analyzer} />
      </Card>

      {/* Input */}
      <div style={{ marginTop: 12 }}>
        <Input
          label="Text to speak"
          value={text}
          onChange={setText}
          placeholder="Enter text for TTS…"
        />
        <Input
          label="Voice ID (optional)"
          value={voice}
          onChange={setVoice}
          placeholder="e.g. inworld-alex"
        />
        <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
          <Button onClick={() => { handlePlay(); }} disabled={playing || !text.trim()}>
            {playing ? 'Playing…' : 'Play'}
          </Button>
          {playing && <Button onClick={handleStop}>Stop</Button>}
        </div>
      </div>

      {/* Word-by-word transcript */}
      {wordHistory.length > 0 && (
        <Card>
          <p><strong>Transcript</strong></p>
          <p style={{ lineHeight: 1.8 }}>
            {wordHistory.map((w, i) => (
              <span
                key={i}
                style={{
                  padding: '2px 4px',
                  borderRadius: 4,
                  background: w.active ? 'var(--app-primary, #3b82f6)' : 'transparent',
                  color: w.active ? 'white' : 'inherit',
                  transition: 'background 0.15s',
                }}
              >
                {w.word}{' '}
              </span>
            ))}
          </p>
          {currentWord && (
            <p style={{ fontSize: '0.85em', opacity: 0.6 }}>
              Current: {currentWord}
            </p>
          )}
        </Card>
      )}

      {/* Logs */}
      {logs.length > 0 && (
        <div style={{ marginTop: 8, fontSize: '0.85em', opacity: 0.7 }}>
          {logs.map((entry, i) => (
            <div key={i}>
              {entry.kind === 'err' ? '✗' : entry.kind === 'ok' ? '✓' : '·'}{' '}
              {entry.msg}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Main Page ───────────────────────────────────────────────────────────────

export default function AudioTestPage(): React.ReactElement {
  const { socket } = useApp();
  const [tab, setTab] = useState<Tab>('stt');

  return (
    <PageLayout
      header={
        <div>
          <a href="/test">← Tests</a>
        </div>
      }
    >
      <div>
        <h1>Audio Test — TTS & STT</h1>

        {/* Tab toggle */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
          {([
            { key: 'stt' as Tab, label: 'Speech-to-Text' },
            { key: 'tts' as Tab, label: 'Text-to-Speech' },
          ]).map((t) => (
            <button
              key={t.key}
              onClick={() => { setTab(t.key); }}
              style={{ fontWeight: tab === t.key ? 'bold' : 'normal' }}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'stt' ? (
          <STTSection socket={socket as unknown as RawSocket} />
        ) : (
          <TTSSection socket={socket as unknown as RawSocket} />
        )}
      </div>
    </PageLayout>
  );
}
