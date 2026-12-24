import { supabase } from "@/integrations/supabase/client";

// Voice answers: record in the browser and have the transcribe-audio edge function write it down. The recording is
// sent as the browser made it (webm or mp4, about 4 KB a second), because the upload is a large part of the wait on
// a phone. Only if that fails is it converted to 16 kHz mono WAV (32 KB a second) and sent once more.

export const MAX_RECORDING_SECONDS = 180;
const SAMPLE_RATE = 16000;
const BITS_PER_SECOND = 32000;
const TRANSCRIBE_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/transcribe-audio`;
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
    const recorder = new MediaRecorder(stream, { audioBitsPerSecond: BITS_PER_SECOND });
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
    // Wakes the function while the person is speaking, so its start-up time is not added to the wait.
    void fetch(TRANSCRIBE_URL, { method: "OPTIONS" }).catch(() => undefined);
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

async function decode(recording: Blob): Promise<AudioBuffer> {
  const ctx = new AudioContext();
  try {
    return await ctx.decodeAudioData(await recording.arrayBuffer());
  } finally {
    void ctx.close();
  }
}

function isSilent(audio: AudioBuffer): boolean {
  const samples = audio.getChannelData(0);
  for (let i = 0; i < samples.length; i++) if (Math.abs(samples[i]) > SILENCE_PEAK) return false;
  return true;
}

async function toWav(audio: AudioBuffer): Promise<Blob> {
  const seconds = Math.min(audio.duration, MAX_RECORDING_SECONDS + 1);
  const offline = new OfflineAudioContext(1, Math.max(1, Math.ceil(seconds * SAMPLE_RATE)), SAMPLE_RATE);
  const source = offline.createBufferSource();
  source.buffer = audio;
  source.connect(offline.destination);
  source.start();
  return new Blob([encodeWav((await offline.startRendering()).getChannelData(0), SAMPLE_RATE)], { type: "audio/wav" });
}

/** The transcript, or null when the server could not transcribe this file. */
async function requestTranscript(audio: Blob, accessToken: string): Promise<string | null> {
  const resp = await fetch(TRANSCRIBE_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
      "Content-Type": audio.type || "application/octet-stream",
    },
    body: audio,
    signal: AbortSignal.timeout(45_000),
  });
  if (resp.status === 401) throw new VoiceInputError("failed"); // another format will not help
  if (!resp.ok) return null;
  return ((await resp.json()) as { text?: string }).text?.trim() ?? "";
}

export async function transcribe(recording: Blob): Promise<string> {
  if (recording.size === 0) throw new VoiceInputError("no_speech");
  try {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token ?? "";
    // Checked while the request is on its way, so it adds no waiting. A file this browser cannot decode is not
    // called silent.
    const decoding = decode(recording).catch(() => null);
    let text = await requestTranscript(recording, token);
    const audio = await decoding;
    if (audio && isSilent(audio)) throw new VoiceInputError("no_speech");
    if (text === null && audio) text = await requestTranscript(await toWav(audio), token);
    if (text === null) throw new VoiceInputError("failed");
    if (!text) throw new VoiceInputError("no_speech");
    return text;
  } catch (e) {
    throw e instanceof VoiceInputError ? e : new VoiceInputError("failed");
  }
}
