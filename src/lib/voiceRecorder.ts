import { supabase } from "@/integrations/supabase/client";

// Voice answers: record in the browser, convert to 16 kHz mono WAV, and have the transcribe-audio edge function
// write it down. WAV because browsers record in different formats (webm in Chrome, mp4 in Safari) and it is the one
// format they can all produce and the model always accepts.

export const MAX_RECORDING_SECONDS = 180;
const SAMPLE_RATE = 16000;
// Below this peak the recording is silence (a muted microphone); models tend to invent words for silence.
const SILENCE_PEAK = 0.01;

export type VoiceError = "unsupported" | "denied" | "no_mic" | "no_speech" | "failed";

export class VoiceInputError extends Error {
  constructor(public code: VoiceError) {
    super(code);
  }
}

export interface Recording {
  /** Ends the recording and returns the audio. */
  stop: () => Promise<Blob>;
  /** Ends the recording and drops the audio. */
  cancel: () => void;
}

export async function startRecording(): Promise<Recording> {
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
    throw new VoiceInputError("unsupported");
  }
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
  } catch (e) {
    const name = e instanceof DOMException ? e.name : "";
    if (name === "NotAllowedError" || name === "SecurityError") throw new VoiceInputError("denied");
    if (name === "NotFoundError") throw new VoiceInputError("no_mic");
    throw new VoiceInputError("failed");
  }
  const release = () => stream.getTracks().forEach((t) => t.stop());
  try {
    const recorder = new MediaRecorder(stream);
    const chunks: Blob[] = [];
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };
    // Also covers a recording the system ended by itself (a phone call, the microphone unplugged).
    const ended = new Promise<Blob>((resolve) => {
      recorder.onstop = () => {
        release();
        resolve(new Blob(chunks, { type: recorder.mimeType }));
      };
    });
    const end = () => {
      if (recorder.state !== "inactive") recorder.stop();
    };
    recorder.start();
    return {
      stop: () => {
        end();
        return ended;
      },
      cancel: () => {
        end();
        release();
      },
    };
  } catch {
    release();
    throw new VoiceInputError("unsupported");
  }
}

export function encodeWav(samples: Float32Array, sampleRate: number): ArrayBuffer {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  const tag = (at: number, text: string) => [...text].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  tag(0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  tag(8, "WAVE");
  tag(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  tag(36, "data");
  view.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return buffer;
}

async function toWav(recording: Blob): Promise<ArrayBuffer> {
  if (recording.size === 0) throw new VoiceInputError("no_speech");
  const ctx = new AudioContext();
  let decoded: AudioBuffer;
  try {
    decoded = await ctx.decodeAudioData(await recording.arrayBuffer());
  } finally {
    void ctx.close();
  }
  const seconds = Math.min(decoded.duration, MAX_RECORDING_SECONDS + 1);
  const offline = new OfflineAudioContext(1, Math.max(1, Math.ceil(seconds * SAMPLE_RATE)), SAMPLE_RATE);
  const source = offline.createBufferSource();
  source.buffer = decoded;
  source.connect(offline.destination);
  source.start();
  const samples = (await offline.startRendering()).getChannelData(0);
  if (!samples.some((s) => Math.abs(s) > SILENCE_PEAK)) throw new VoiceInputError("no_speech");
  return encodeWav(samples, SAMPLE_RATE);
}

export async function transcribe(recording: Blob): Promise<string> {
  try {
    const wav = await toWav(recording);
    const { data } = await supabase.auth.getSession();
    const resp = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/transcribe-audio`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${data.session?.access_token ?? ""}`,
        apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
        "Content-Type": "audio/wav",
      },
      body: wav,
      signal: AbortSignal.timeout(60_000),
    });
    if (!resp.ok) throw new VoiceInputError("failed");
    const text = ((await resp.json()) as { text?: string }).text?.trim();
    if (!text) throw new VoiceInputError("no_speech");
    return text;
  } catch (e) {
    throw e instanceof VoiceInputError ? e : new VoiceInputError("failed");
  }
}
