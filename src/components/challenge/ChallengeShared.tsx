// Shared by the challenge landing pages (/challenge and the short community page):
// one registration form, one WhatsApp link, one visit counter, one challenge key.
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { supabase } from "@/integrations/supabase/client";
import { trackEvent, trackMetaEvent } from "@/lib/analytics";
import { challengeVisitorId, firstViewInTab, isRegistered, markRegistered, randomId } from "@/lib/challengeSource";
import { CalendarPlus, Check, ClipboardList, Loader2, MessageCircle, Video } from "lucide-react";

// One row per challenge run in challenge_registrations; change both when the
// next challenge opens so its sign-ups stay separate.
// One key per round of the challenge, so each round's sign-ups and visits stay separate (and a participant of
// an earlier round can sign up again). The admin card switches between the rounds in CHALLENGE_ROUNDS.
export const CHALLENGE_KEY = "anonymous-to-expert-2027-01";
export const CHALLENGE_ROUNDS = [
  { key: "anonymous-to-expert-2027-01", label: "24-28.1.2027" },
  { key: "anonymous-to-expert-2026-12", label: "20-24.12.2026" },
  { key: "anonymous-to-expert-2026-11", label: "15-19.11.2026" },
];
export const WHATSAPP_GROUP_URL =
  "https://chat.whatsapp.com/Hm8shXY8X7BAUHsJePRw1H?s=cl&p=a&iam=2";
// One Zoom registration link for both live broadcasts.
export const ZOOM_REGISTER_URL = "https://us06web.zoom.us/meeting/register/pe4WkrzWSSuvHbQTCUoKLA";
// This round's own short questionnaire (Google Forms). Its name and e-mail fields open already filled from the
// sign-up, so every answer belongs to a registrant. The ids are the form's own field ids: a new form needs new ones.
const QUESTIONNAIRE = {
  url: "https://docs.google.com/forms/d/e/1FAIpQLSfdMJnXU_KWoi-FNRczj0DYZ7vj4MZfAe7wi4rXnLoU6YGIvw/viewform",
  nameField: "entry.1173027619",
  emailField: "entry.1664646060",
};

// The live broadcasts, for the "add to Google Calendar" buttons. Times are UTC (Israel is UTC+2 in January): 10:00-11:30.
const LIVES = [
  { id: "live1", label: "שלישי 26.1, 10:00", title: "שידור חי: להיות מומחה מבוקש | אליענה שפירא", start: "20270126T080000Z", end: "20270126T093000Z" },
  { id: "live2", label: "רביעי 27.1, 10:00", title: "שידור חי: פניות מתאימות, באופן קבוע | אליענה שפירא", start: "20270127T080000Z", end: "20270127T093000Z" },
];

const googleCalendarUrl = (live: (typeof LIVES)[number]) =>
  `https://calendar.google.com/calendar/render?${new URLSearchParams({
    action: "TEMPLATE",
    text: live.title,
    dates: `${live.start}/${live.end}`,
    details: `שידור חי בזום, חלק מאתגר "ממטפל אנונימי למומחה מבוקש".\nהקישור לזום: ${ZOOM_REGISTER_URL}`,
    location: ZOOM_REGISTER_URL,
    ctz: "Asia/Jerusalem",
  })}`;

// Public copy: gender-neutral, and outcomes only (never the method or the exercises).
export const CTA_LABEL = "כן! אני בפנים";

export const OUTCOMES = [
  'הצגה עצמית שמעוררת עניין, כזו שאחריה שואלים "ואיך אפשר להגיע אליך?"',
  'מסר שגורם לאנשים להרגיש "הגעתי לכתובת הנכונה".',
  "בהירות לגבי הדרך: איך יכירו ויעריכו את המומחיות שלך, גם מי שעוד לא מכיר אותך.",
  "כיוון ברור לפניות מתאימות, באופן קבוע.",
  "תודעה של מומחה, והצעד הבא שלך.",
];

// Titles match the challenge graphic.
export const CHALLENGE_DAYS = [
  { num: "01", date: "ראשון 24.1", live: null, title: "מכירים אותך כמומחה", line: "המומחיות שלך, בתחום שאנשים באמת מחפשים." },
  { num: "02", date: "שני 25.1", live: null, title: "רוצים דווקא אותך", line: "מסר רלוונטי, שגורם לבחור דווקא בך." },
  { num: "03", date: "שלישי 26.1", live: "שידור חי, 10:00", title: "להיות מומחה מבוקש", line: "מפת הדרכים: איך יכירו ויעריכו אותך, גם מי שעוד לא מכיר אותך." },
  { num: "04", date: "רביעי 27.1", live: "שידור חי, 10:00", title: "פניות מתאימות, באופן קבוע", line: "המנגנון לקליניקה יציבה ומבוקשת." },
  { num: "05", date: "חמישי 28.1", live: null, title: "מסלול ההמראה", line: "תודעת מומחה לצמיחה מתמדת." },
];

/** Records the page visit once per tab session (admin card: visits vs sign-ups). */
export function useChallengeVisit(source: string | null) {
  useEffect(() => {
    trackEvent("challenge_view", { challenge: CHALLENGE_KEY, source: source ?? "direct" });
    // One row per tab session, for the visits-vs-sign-ups card on the admin page.
    const visitorId = challengeVisitorId() ?? randomId();
    if (firstViewInTab(CHALLENGE_KEY)) {
      const row = { challenge_key: CHALLENGE_KEY, source, visitor_id: visitorId };
      void (async () => {
        let { error } = await supabase
          .from("challenge_page_views")
          .insert({ ...row, already_registered: isRegistered(CHALLENGE_KEY) });
        // Before migration 20261102120000 the column does not exist: keep
        // recording the visit without the flag rather than losing it.
        if (error?.message.includes("already_registered")) {
          ({ error } = await supabase.from("challenge_page_views").insert(row));
        }
        if (error) console.warn("challenge view not recorded", error.message);
      })();
    }
  }, [source]);
}

export function CtaButton({ label, location }: { label: string; location: string }) {
  return (
    <Button
      asChild
      size="xl"
      className="bg-[#ff6f61] hover:bg-[#ff5a4d] text-white shadow-lg w-full sm:w-auto whitespace-normal h-auto py-4 text-lg"
    >
      <a href="#register" onClick={() => trackEvent("challenge_cta_click", { location })}>
        {label}
      </a>
    </Button>
  );
}

export function RegistrationForm({ source }: { source: string | null }) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const name = fullName.trim();
    const mail = email.trim().toLowerCase();
    if (name.length < 2) return setError("נא למלא שם מלא");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) return setError("כתובת המייל לא נראית תקינה");

    setStatus("sending");
    const { error: insertError } = await supabase.from("challenge_registrations").insert({
      challenge_key: CHALLENGE_KEY,
      full_name: name,
      email: mail,
      phone: null,
      source,
      marketing_consent: consent,
    });
    // 23505 = already registered with this email: still show the group link.
    if (insertError && insertError.code !== "23505") {
      setStatus("idle");
      setError("משהו השתבש בשליחה. אפשר לנסות שוב בעוד רגע.");
      return;
    }
    trackEvent("challenge_registered", { challenge: CHALLENGE_KEY, source: source ?? "direct" });
    trackMetaEvent("Lead", { content_name: CHALLENGE_KEY });
    markRegistered(CHALLENGE_KEY);
    setStatus("done");
  };

  if (status === "done") {
    return (
      <div className="text-center space-y-5 py-4">
        <span className="icon-chip">
          <Check className="w-7 h-7" />
        </span>
        <h3 className="text-2xl md:text-3xl font-display text-primary">נרשמת לאתגר :)</h3>
        <p className="text-lg text-foreground/80 leading-relaxed">
          נשאר צעד אחד חשוב: להצטרף לקבוצת הווטסאפ הסגורה של האתגר.
          <br />
          שם יקרה הכל. הקישור לשני השידורים החיים כבר מחכה לך כאן למטה.
        </p>
        <Button
          asChild
          size="xl"
          className="bg-[#25D366] hover:bg-[#1ebe5a] text-white shadow-lg w-full sm:w-auto"
        >
          <a
            href={WHATSAPP_GROUP_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackEvent("challenge_whatsapp_click", { challenge: CHALLENGE_KEY })}
          >
            <MessageCircle className="w-5 h-5" />
            הצטרפות לקבוצת הווטסאפ
          </a>
        </Button>
        <div className="text-foreground/80 leading-relaxed pt-2">
          <p className="font-semibold text-primary mb-1">כדאי לשריין ביומן כבר עכשיו:</p>
          <p>ראשון 24.1 | יום 1 של האתגר</p>
          <p>שלישי 26.1, 10:00 | שידור חי ראשון</p>
          <p>רביעי 27.1, 10:00 | שידור חי שני</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          {LIVES.map((live) => (
            <Button key={live.id} asChild variant="outline" className="h-auto py-3 whitespace-normal">
              <a
                href={googleCalendarUrl(live)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`הוספה ל-Google Calendar: ${live.label}`}
                onClick={() => trackEvent("challenge_calendar_click", { challenge: CHALLENGE_KEY, live: live.id })}
              >
                <CalendarPlus className="w-4 h-4 shrink-0" />
                <span>
                  <span className="block font-semibold">{live.label}</span>
                  <span className="block text-xs font-normal">הוספה ל-Google Calendar</span>
                </span>
              </a>
            </Button>
          ))}
        </div>
        <div className="rounded-2xl bg-secondary/60 p-5 space-y-3">
          <p className="font-semibold text-primary">הקישור לשידורים החיים בזום</p>
          <p className="text-foreground/80 leading-relaxed">רישום קצר אחד, לשני השידורים.</p>
          <Button asChild size="lg" className="w-full sm:w-auto whitespace-normal h-auto py-3">
            <a
              href={ZOOM_REGISTER_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEvent("challenge_zoom_click", { challenge: CHALLENGE_KEY })}
            >
              <Video className="w-5 h-5" />
              לרישום לשידורים בזום
            </a>
          </Button>
        </div>
        <div className="rounded-2xl bg-secondary/60 p-5 space-y-3">
          <p className="font-semibold text-primary">3 דקות שיעזרו לי לדייק את האתגר בשבילך</p>
          <p className="text-foreground/80 leading-relaxed">שאלון קצר, 6 שאלות.</p>
          {/* A GET form and not a link: the browser builds the prefilled address on submit, so the name and e-mail are
              never in a link on the page, where the analytics scripts (GA, Clarity, Meta) record clicked addresses. */}
          <form
            action={QUESTIONNAIRE.url}
            method="get"
            target="_blank"
            rel="noopener noreferrer"
            onSubmit={() => trackEvent("challenge_questionnaire_click", { challenge: CHALLENGE_KEY })}
          >
            <input type="hidden" name="usp" value="pp_url" />
            <input type="hidden" name="hl" value="iw" /> {/* lays the form out right to left */}
            <input type="hidden" name={QUESTIONNAIRE.nameField} value={fullName.trim()} />
            <input type="hidden" name={QUESTIONNAIRE.emailField} value={email.trim().toLowerCase()} />
            <Button type="submit" size="lg" variant="outline" className="w-full sm:w-auto whitespace-normal h-auto py-3">
              <ClipboardList className="w-5 h-5" />
              לשאלון הקצר
            </Button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div className="space-y-1.5">
        <Label htmlFor="ch-name">שם מלא <span className="text-accent">*</span></Label>
        <Input id="ch-name" autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} className="h-12 text-base bg-background" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="ch-email">מייל <span className="text-accent">*</span></Label>
        <Input id="ch-email" type="email" dir="ltr" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="h-12 text-base bg-background text-right" />
      </div>
      <label className="flex items-start gap-2.5 text-sm text-foreground/75 cursor-pointer pt-1">
        <Checkbox checked={consent} onCheckedChange={(v) => setConsent(v === true)} className="mt-0.5" />
        <span>כן, אשמח לקבל במייל את התזכורות לאתגר ולשידורים, וגם תכנים ועדכונים (אפשר להסיר בכל עת)</span>
      </label>
      {error && <p className="text-sm text-destructive font-medium" role="alert">{error}</p>}
      <Button
        type="submit"
        size="xl"
        disabled={status === "sending"}
        className="w-full bg-[#ff6f61] hover:bg-[#ff5a4d] text-white shadow-lg text-lg h-auto py-4 whitespace-normal"
      >
        {status === "sending" ? <Loader2 className="w-5 h-5 animate-spin" /> : "כן, צרפי אותי לאתגר!"}
      </Button>
      <p className="text-xs text-center text-muted-foreground">האתגר ללא עלות</p>
    </form>
  );
}
