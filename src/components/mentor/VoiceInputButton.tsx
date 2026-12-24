import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import { Loader2, Mic, Square, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  MAX_RECORDING_SECONDS,
  startRecording,
  transcribe,
  VoiceInputError,
  type Recording,
  type VoiceError,
} from "@/lib/voiceRecorder";

const ERRORS: Record<VoiceError, { he: string; en: string }> = {
  unsupported: {
    he: "אי אפשר להקליט בדפדפן הזה. כדאי לפתוח את האתר בכרום או בספארי.",
    en: "Recording isn't available in this browser. Try Chrome or Safari.",
  },
  denied: {
    he: "אין גישה למיקרופון. אפשר לאשר אותה בהגדרות הדפדפן ולנסות שוב.",
    en: "No access to the microphone. Allow it in the browser settings and try again.",
  },
  no_mic: { he: "לא נמצא מיקרופון במכשיר.", en: "No microphone was found." },
  no_speech: { he: "לא שמענו דיבור בהקלטה. אפשר לנסות שוב.", en: "We couldn't hear any speech. Please try again." },
  failed: { he: "התמלול לא הצליח. אפשר לנסות שוב או להקליד.", en: "Transcription failed. Try again or type instead." },
};

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

interface Props {
  isRTL: boolean;
  disabled?: boolean;
  /** Gets the transcript. sendNow is true only when the person pressed "send" (see VoiceInputHandle.send);
   *  otherwise the text goes into the box to be checked. */
  onText: (text: string, sendNow: boolean) => void;
  /** True from the start of a recording until its text has arrived (or it was cancelled or failed). */
  onActiveChange?: (active: boolean) => void;
}

export interface VoiceInputHandle {
  /** The composer's send button while a recording is on: ends it and sends the text as soon as it is ready.
   *  Pressed while the text is still being prepared, it does the same. */
  send: () => void;
}

/** Microphone button for a chat composer. While in use, a status line takes the first row of the composer, which
 *  must be a wrapping flex container. */
export const VoiceInputButton = forwardRef<VoiceInputHandle, Props>(function VoiceInputButton(
  { isRTL, disabled, onText, onActiveChange },
  ref,
) {
  const [phase, setPhase] = useState<"idle" | "starting" | "recording" | "transcribing">("idle");
  const [seconds, setSeconds] = useState(0);
  const recordingRef = useRef<Recording | null>(null);
  const mountedRef = useRef(true);
  const [sendNow, setSendNow] = useState(false);
  const sendNowRef = useRef(false);
  const runRef = useRef(0); // raised by cancel, so a transcript that arrives afterwards is dropped
  const onTextRef = useRef(onText);
  onTextRef.current = onText;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      recordingRef.current?.cancel(); // leaving the page must turn the microphone off
      recordingRef.current = null;
    };
  }, []);

  const showError = useCallback(
    (e: unknown) => {
      const text = ERRORS[e instanceof VoiceInputError ? e.code : "failed"];
      toast.error(isRTL ? text.he : text.en);
    },
    [isRTL],
  );

  const active = phase === "recording" || phase === "transcribing";
  const onActiveChangeRef = useRef(onActiveChange);
  onActiveChangeRef.current = onActiveChange;
  useEffect(() => onActiveChangeRef.current?.(active), [active]);

  const markSendNow = (value: boolean) => {
    sendNowRef.current = value;
    setSendNow(value);
  };

  const start = async () => {
    setPhase("starting");
    markSendNow(false);
    try {
      const recording = await startRecording();
      if (!mountedRef.current) return recording.cancel();
      recordingRef.current = recording;
      setSeconds(0);
      setPhase("recording");
    } catch (e) {
      if (!mountedRef.current) return;
      setPhase("idle");
      showError(e);
    }
  };

  const finish = useCallback(async () => {
    const recording = recordingRef.current;
    if (!recording) return;
    recordingRef.current = null;
    const run = ++runRef.current;
    const current = () => mountedRef.current && runRef.current === run;
    setPhase("transcribing");
    try {
      const text = await transcribe(await recording.stop());
      if (current()) onTextRef.current(text, sendNowRef.current);
    } catch (e) {
      if (current()) showError(e);
    } finally {
      if (current()) setPhase("idle");
    }
  }, [showError]);

  useImperativeHandle(ref, () => ({
    send: () => {
      if (!active) return;
      markSendNow(true);
      void finish(); // does nothing when the recording has already ended
    },
  }));

  const cancel = () => {
    runRef.current++;
    recordingRef.current?.cancel();
    recordingRef.current = null;
    setPhase("idle");
  };

  useEffect(() => {
    if (phase !== "recording") return;
    const startedAt = Date.now();
    const timer = setInterval(() => {
      const s = Math.floor((Date.now() - startedAt) / 1000);
      setSeconds(Math.min(s, MAX_RECORDING_SECONDS));
      if (s >= MAX_RECORDING_SECONDS) void finish();
    }, 250);
    return () => clearInterval(timer);
  }, [phase, finish]);

  const recording = phase === "recording";
  const busy = phase === "starting" || phase === "transcribing";
  const label = recording
    ? isRTL ? "סיום ההקלטה" : "Stop recording"
    : isRTL ? "הקלטת תשובה במקום הקלדה" : "Record your answer instead of typing";

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="icon"
        onClick={recording ? finish : start}
        disabled={busy || (disabled && !recording)}
        aria-label={label}
        title={label}
        className={
          "order-3 md:order-none h-[48px] w-[48px] flex-shrink-0 " +
          (recording
            ? "border-destructive bg-destructive text-destructive-foreground hover:bg-destructive/90 hover:text-destructive-foreground"
            : "border-mentor-border/60 bg-card text-foreground hover:bg-mentor-accent/10 hover:text-foreground")
        }
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : recording ? <Square className="h-4 w-4 fill-current" /> : <Mic className="h-5 w-5" />}
      </Button>

      {active && (
        <div
          role="status"
          className="-order-1 basis-full flex items-center justify-center gap-2 md:gap-3 pb-1 text-xs text-foreground/80"
        >
          {recording ? (
            <>
              <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-destructive" />
              <span aria-hidden="true" dir="ltr" className="shrink-0 tabular-nums">
                {clock(seconds)}
                <span className="hidden md:inline"> / {clock(MAX_RECORDING_SECONDS)}</span>
              </span>
              <span>
                {isRTL
                  ? "מקליטים, בלי פרטים מזהים של מטופלים. חץ: שליחה מיד. ריבוע: עצירה ותיקון."
                  : "Recording. No identifying patient details, please. Arrow: send now. Square: stop and edit."}
              </span>
            </>
          ) : (
            <span>
              {sendNow
                ? isRTL ? "מתמללים ושולחים…" : "Transcribing and sending…"
                : isRTL ? "מתמללים. הטקסט יופיע בתיבה ואפשר לתקן לפני השליחה." : "Transcribing. You can edit the text before sending."}
            </span>
          )}
          <button type="button" onClick={cancel} className="inline-flex shrink-0 items-center gap-1 p-1 underline">
            <X className="h-3 w-3" />
            {isRTL ? "ביטול" : "Cancel"}
          </button>
        </div>
      )}
    </>
  );
});
