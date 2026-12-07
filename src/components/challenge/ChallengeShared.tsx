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
import { Check, Loader2, MessageCircle } from "lucide-react";

// One row per challenge run in challenge_registrations; change both when the
// next challenge opens so its sign-ups stay separate.
// One key per round of the challenge, so each round's sign-ups and visits stay separate (and a November participant
// can sign up again for December). The admin card switches between the rounds in CHALLENGE_ROUNDS.
export const CHALLENGE_KEY = "anonymous-to-expert-2026-12";
export const CHALLENGE_ROUNDS = [
  { key: "anonymous-to-expert-2026-12", label: "20-24.12.2026" },
  { key: "anonymous-to-expert-2026-11", label: "15-19.11.2026" },
];
export const WHATSAPP_GROUP_URL =
  "https://chat.whatsapp.com/IFMCf0oHa3A7wV2cUFErFJ";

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
  { num: "01", date: "ראשון 20.12", live: null, title: "מכירים אותך כמומחה", line: "המומחיות שלך, בתחום שאנשים באמת מחפשים." },
  { num: "02", date: "שני 21.12", live: null, title: "רוצים דווקא אותך", line: "מסר רלוונטי, שגורם לבחור דווקא בך." },
  { num: "03", date: "שלישי 22.12", live: "שידור חי, 9:00", title: "להיות מומחה מבוקש", line: "מפת הדרכים: איך יכירו ויעריכו אותך, גם מי שעוד לא מכיר אותך." },
  { num: "04", date: "רביעי 23.12", live: "שידור חי, 9:00", title: "פניות מתאימות, באופן קבוע", line: "המנגנון לקליניקה יציבה." },
  { num: "05", date: "חמישי 24.12", live: null, title: "לפרוס כנפיים", line: "תודעה של מומחה, לצמיחה מתמדת." },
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
          שם יקרה הכל, ושם יישלחו הקישורים לשני השידורים החיים.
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
          <p className="font-semibold text-primary mb-1">כדאי לשמור ביומן כבר עכשיו:</p>
          <p>ראשון 20.12 | יום 1 של האתגר</p>
          <p>שלישי 22.12, 9:00 | שידור חי ראשון</p>
          <p>רביעי 23.12, 9:00 | שידור חי שני</p>
        </div>
        <p className="text-foreground/80 leading-relaxed">
          ועד שנתחיל, שאלה קטנה לחשוב עליה:
          <br />
          כששואלים אותך במה העיסוק שלך, מה התשובה היום?
          <br />
          נעבוד עליה ביום הראשון.
        </p>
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
        <span>כן, אשמח לקבל במייל את התזכורות לאתגר ולשידורים, וגם תכנים ועדכונים (אפשר להסיר בכל רגע)</span>
      </label>
      {error && <p className="text-sm text-destructive font-medium" role="alert">{error}</p>}
      <Button
        type="submit"
        size="xl"
        disabled={status === "sending"}
        className="w-full bg-[#ff6f61] hover:bg-[#ff5a4d] text-white shadow-lg text-lg h-auto py-4 whitespace-normal"
      >
        {status === "sending" ? <Loader2 className="w-5 h-5 animate-spin" /> : CTA_LABEL}
      </Button>
      <p className="text-xs text-center text-muted-foreground">
        חינם, בלי כרטיס אשראי. ואם זה לא מתאים, יוצאים מהקבוצה בלחיצה.
      </p>
    </form>
  );
}
