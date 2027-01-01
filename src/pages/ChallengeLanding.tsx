import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { SEOHead } from "@/components/SEOHead";
import { trackEvent } from "@/lib/analytics";
import { resolveChallengeSource } from "@/lib/challengeSource";
import {
  CHALLENGE_DAYS,
  CTA_LABEL,
  CtaButton,
  OUTCOMES,
  RegistrationForm,
  useChallengeVisit,
} from "@/components/challenge/ChallengeShared";
import { Check, Quote, X } from "lucide-react";
import elianaPortrait from "@/assets/founders/eliana-portrait.jpg";
import elianaAbout from "@/assets/founders/eliana-about.webp";

// Copy rules for this page: no em dashes, and outcomes only: never spell out the
// challenge's method or exercises here. Wording on this page was chosen line by line by
// Eliana (Dec 2026); some lines are deliberately in the original masculine form.

const HOW = [
  { big: "5 ימים", small: "24-28 בינואר, ידע עמוק ותרגול פרקטי. בימים 1-2 סרטון קצר ומשימה מעשית, עם משוב אישי ממני" },
  { big: "2 שידורים חיים", small: "בזום, שלישי 26.1 ורביעי 27.1, בשעה 10:00 בבוקר" },
  { big: "קבוצה סגורה", small: "בווטסאפ, ואפשר לשתף אותי בפרטי בתובנות ובתרגילים" },
];

const FOR_YOU = [
  "יש לך שנים של ניסיון, וברור לך שהעבודה שלך טובה. רק שבחוץ, עוד לא ממש רואים את זה.",
  "כל פעם מחדש שמתעניין שפנה אליך נעלם ולא ממשיך לטיפול, משהו בביטחון שלך נסדק, ותחושת הדחייה הזו צובטת ואולי גם מערערת את תחושת המקצועיות שלך.",
  "יש סביבך קולגות, לא יותר מקצועיים ממך, עם יומן מלא ורשימת המתנה, ומשהו אצלך עדיין תקוע.",
  "כבר ניסית כמה דרכים לשווק שלא הצליחו, ומשהו בפנים עדיין לא מוכן לוותר על הקליניקה שחלמת עליה.",
];

const NOT_FOR = [
  "מה שחיפשת זה פתרון קסם, בלי תנועה ובלי לנסות דברים בשטח.",
  "מה שחיפשת זו נוסחה להעתיק, במקום לנסח משהו שהוא באמת שלך.",
  "אין לך כ-15 דקות ביום, בין 24 ל-28 בינואר.",
];

const TESTIMONIALS = [
  {
    text: "התהליך שעברתי היה באמת תהליך מאוד משמעותי, מאוד עמוק, קיבלתי המון ידע וכלים. היום מגיעים לקליניקה באמת מטופלים שאני רוצה לעבוד איתם, שאני שמחה לעבוד איתם, שהם טובים ומדויקים למה שאני רוצה לתת בעולם. אני יכולה להגיד שזה הקפיץ אותי בעשרות אחוזים. אם אני חושבת על עצמי חמישה חודשים אחורה, הייתי במקום אחר לגמרי, מדשדשת שם במחשבות של איך ואיפה. והיום אני עם הרבה פחות פחד, עם הרבה ידע איך לעשות את זה נכון, איך לשווק את זה נכון, איך לתמחר נכון.",
    by: "מטפלת שליוויתי",
  },
  {
    text: "אליענה ואריאל ממש נגעו במחסומים הרגשיים ובחלקים שעוצרים אותנו מבפנים. אני רואה את עצמי מאז שסיימתי את התוכנית, כותבת, מפרסמת ומקבלת משובים באמת חמים ומרגשים שלא חלמתי. את מגיעה לאנשים, אנשים מכירים אותך... מדהים, מדהים, מדהים.",
    by: "משתתפת בתוכנית",
  },
];


const ChallengeLanding = () => {
  const [params] = useSearchParams();
  const [source] = useState(() => resolveChallengeSource(params));

  useChallengeVisit(source);

  return (
    <div dir="rtl" className="min-h-screen bg-background text-foreground font-body">
      <SEOHead
        title="אתגר להיות מומחה מבוקש - עם אליענה שפירא"
        description="אתגר חינמי של 5 ימים (24-28.1) למטפלים, יועצים ומאמנים שרוצים קליניקה מלאה ומבוקשת, בדרך אותנטית שמכבדת את המקצועיות שלהם. עם אליענה שפירא."
        canonicalUrl="/challenge"
        ogImage="/og-challenge-2027-01.jpg"
      />


      {/* Hero */}
      <section className="band band-charcoal band-grain">
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div
            className="absolute -top-40 -left-40 w-[500px] h-[500px] rounded-full blur-[150px]"
            style={{ background: "hsl(var(--accent) / 0.18)" }}
          />
          <div
            className="absolute -bottom-40 -right-40 w-[400px] h-[400px] rounded-full blur-[150px]"
            style={{ background: "hsl(var(--primary) / 0.4)" }}
          />
        </div>
        <div className="container mx-auto px-4 pt-5 relative z-10 flex items-center justify-between gap-4">
          <span className="text-background/90 font-display text-lg">אליענה שפירא</span>
          <a
            href="#register"
            onClick={() => trackEvent("challenge_cta_click", { location: "top_bar" })}
            className="rounded-full border border-background/30 px-4 py-1.5 text-sm text-background/90 hover:bg-background/10 transition-colors"
          >
            להרשמה לאתגר
          </a>
        </div>
        <div className="container mx-auto px-4 pt-10 pb-16 md:pt-16 md:pb-24 relative z-10">
          <div className="grid lg:grid-cols-[1.25fr_1fr] gap-10 lg:gap-14 items-center">
            <div>
              <p className="section-eyebrow">הזמנה לאתגר חינמי · 5 ימים · 24-28 בינואר</p>
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-display tracking-tight text-background leading-[1.2] mb-6">
                ממטפל אנונימי
                <br />
                למומחה מבוקש בתחומך!
              </h1>
              <p className="text-xl md:text-2xl text-background/85 leading-relaxed mb-4">
                כזה שמעריכים את המומחיות שלו, ממליצים עליו ופונים אליו כל הזמן.
              </p>
              <p className="text-lg text-background/65 leading-relaxed mb-8 max-w-xl">
                למטפלים, יועצים ומאמנים, אנשי מקצוע רציניים שרוצים קליניקה מלאה ומבוקשת, בדרך אותנטית שמכבדת את המקצועיות שלהם.
              </p>
              <CtaButton label={CTA_LABEL} location="hero" />
              <p className="text-sm text-background/60 mt-3">5 ימים | ללא עלות</p>
            </div>
            <div className="relative max-w-sm mx-auto lg:max-w-none w-full">
              <div className="absolute inset-0 translate-x-3 translate-y-3 rounded-[2rem] border border-[hsl(var(--terracotta)/0.5)]" />
              <img
                src={elianaPortrait}
                alt="אליענה שפירא"
                className="relative rounded-[2rem] w-full aspect-square object-cover shadow-[var(--shadow-elevated)]"
              />
            </div>
          </div>
        </div>
      </section>

      {/* The empty room */}
      <section className="band band-burgundy band-grain">
        <div className="container mx-auto px-4 py-16 md:py-24 max-w-3xl text-center">
          <p className="text-xl md:text-2xl leading-loose text-primary-foreground/85">
            הכנת את הכל.
            <br />
            את החדר המזמין, הקליניקה המוארת, הכורסאות הנוחות.
            <br />
            כל הידע שצברת, הניסיון, הכישרון, הרצון להעניק...
          </p>
          <p className="text-3xl md:text-4xl font-display mt-8 mb-10">ורק המטופל לא בא.</p>
          <p className="text-lg md:text-xl text-primary-foreground/80 leading-relaxed">
            מה מעכב אותו?
            <br />
            למה אין מספיק אנשים שפונים אליך ורוצים לעבוד דווקא איתך?
          </p>
        </div>
      </section>

      {/* Reframe: depth vs breadth */}
      <section className="container mx-auto px-4 py-16 md:py-24 max-w-3xl">
        <div className="space-y-6 text-lg leading-relaxed text-foreground/85">
          <p>
            כשאתה מנסה להבין למה יש כזה פער בין היכולות הגבוהות שלך לבין מספר הפונים המצומצם, זה יכול לדכדך. לפעמים אתה מסביר לעצמך שכנראה אתה לא מספיק טוב, או שפשוט חסרה לך הכריזמה או היכולת השיווקית שהייתה ממלאת לך את הקליניקה.
          </p>
          <p className="text-xl text-primary font-semibold">
            אבל האמת היא שהפער הזה לא קשור ביכולות האישיות או המקצועיות שלך, אלא בפעולות שעשית לקידום הקליניקה.
          </p>
        </div>

        <div className="my-12 rounded-3xl bg-secondary p-8 md:p-10 text-center">
          <p className="text-2xl md:text-3xl font-display text-primary leading-snug">
            עד היום, המשוואה בראש שלנו היא:
            <br />
            יותר מקצועיות = יותר מטופלים
          </p>
        </div>

        <div className="space-y-6 text-lg leading-relaxed text-foreground/85">
          <p>
            עשית הכשרות, צברת תעודות והתמקצעת בלי סוף, ובגלל זה העבודה שלך כל כך טובה.
            <br />
            ברור לך איזה שינוי קורה אצלך בחדר וכמה טוב לאנשים שעובדים איתך, ובכל זאת משהו לא מתרומם וכל המקצועיות שלך לא מביאה מספיק פניות.
          </p>
          <p className="font-semibold text-foreground">
            כי עבודה מעולה שקורית מאחורי דלת סגורה לא מקבלת תהודה. וגם המטופלים הכי מרוצים לא תמיד ממליצים.
          </p>
          <p className="py-4 text-center text-3xl md:text-4xl font-display text-primary leading-snug" dir="rtl">
            מקצועיות ≠ ביקוש
          </p>
          <p>
            <span className="font-semibold text-primary">מה שחסר לך זו ההשקעה לרוחב:</span> ליצור תהודה לעבודה שלך, שיותר אנשים ישמעו עליך, יבינו את הערך שיש לך לתת וירצו להגיע דווקא אליך.
          </p>
          <p>
            ואני יודעת שזה יכול להרגיש כמו חידה: מסביבך מטפלים ומאמנים לא יותר טובים ממך מקבלים פניות והפניות, ואולי אפילו יש להם רשימת המתנה. איך הם עושים את זה, ומה הם יודעים שאני לא?
          </p>
        </div>

        <div className="mt-12 text-center space-y-6">
          <p className="text-2xl md:text-3xl font-display text-primary leading-snug">
            היית רוצה לפתור סוף סוף את התעלומה?
          </p>
          <p className="text-lg leading-relaxed text-foreground/85">
            הכנתי לך אתגר ללא עלות, שבו אגלה לך את השלבים להפוך ממטפל שהוא מומחה בתוך החדר, לכזה שגם בחוץ מכירים בערך הגדול שהוא נותן ורוצים לעבוד דווקא איתו.
          </p>
          <p className="text-lg leading-relaxed text-foreground/85">
            האתגר יתקיים בקבוצת ווטסאפ סגורה, עם תכנים מוקלטים, משימות קצרות ו-2 שידורי לייב איתי. בכל יום נלמד שלב נוסף בדרך להפוך למומחה מבוקש.
          </p>
          <CtaButton label="כן! אני רוצה להיות מומחה מבוקש" location="after_story" />
        </div>
      </section>

      {/* The five days */}
      <section className="bg-secondary/60">
        <div className="container mx-auto px-4 py-16 md:py-24 max-w-4xl">
          <div className="text-center"><p className="section-eyebrow">האתגר</p></div>
          <h2 className="text-3xl md:text-4xl font-display text-primary text-center">מה נגלה באתגר</h2>
          <span className="section-divider mb-10" />
          <ol className="space-y-4">
            {CHALLENGE_DAYS.map((d) => (
              <li
                key={d.num}
                className="flex gap-5 items-start rounded-2xl bg-card p-6 shadow-[var(--shadow-soft)] border border-border"
              >
                <span className="text-3xl md:text-4xl font-display text-accent leading-none shrink-0 w-12 text-center">
                  {d.num}
                </span>
                <div>
                  <p className="text-sm text-muted-foreground mb-1">
                    {d.date}
                    {d.live && <span className="font-semibold text-accent"> · {d.live}</span>}
                  </p>
                  <p className="text-xl md:text-2xl font-display text-primary">{d.title}</p>
                  <p className="text-lg text-foreground/80 leading-relaxed mt-1">{d.line}</p>
                </div>
              </li>
            ))}
          </ol>
          <h3 className="text-2xl md:text-4xl font-display text-primary text-center mt-12 leading-snug">
            יותר אנשים מתאימים פונים אליך לטיפול,
            <br className="hidden sm:block" /> כשהם בטוחים שהגיעו למקום הנכון.
          </h3>
        </div>
      </section>

      {/* How it works + outcomes */}
      <section className="container mx-auto px-4 py-16 md:py-24 max-w-4xl">
        <div className="text-center"><p className="section-eyebrow">המבנה</p></div>
          <h2 className="text-3xl md:text-4xl font-display text-primary text-center">איך זה עובד?</h2>
          <span className="section-divider mb-10" />
        <div className="grid sm:grid-cols-3 gap-4 mb-14 text-center">
          {HOW.map((s) => (
            <div key={s.big} className="rounded-2xl border border-border bg-card p-6">
              <p className="text-2xl font-display text-accent mb-2">{s.big}</p>
              <p className="text-foreground/75 leading-relaxed">{s.small}</p>
            </div>
          ))}
        </div>

        <div className="rounded-3xl bg-primary text-primary-foreground p-8 md:p-12">
          <h3 className="text-2xl md:text-3xl font-display mb-8">עם מה יוצאים מהאתגר</h3>
          <ul className="space-y-4">
            {OUTCOMES.map((o) => (
              <li key={o} className="flex items-start gap-3 rounded-xl bg-primary-foreground/10 px-5 py-4 text-lg leading-relaxed">
                <Check className="w-5 h-5 shrink-0 mt-1 text-[hsl(var(--terracotta))]" />
                {o}
              </li>
            ))}
          </ul>
          <p className="mt-8 text-primary-foreground/80 leading-relaxed">
            ולאורך הדרך: נרי, המנטור AI שלי, עוזר לנסח, ואני קוראת את מה ששולחים לי בפרטי, ומגיבה.
          </p>
        </div>
      </section>

      {/* Testimonials */}
      <section className="bg-secondary/60">
        <div className="container mx-auto px-4 py-16 md:py-24 max-w-5xl">
          <div className="text-center"><p className="section-eyebrow">המלצות</p></div>
          <h2 className="text-3xl md:text-4xl font-display text-primary text-center">
            מה מספרים אנשי מקצוע שקיבלו ממני הדרכה וליווי
          </h2>
          <span className="section-divider mb-10" />
          <div className="grid md:grid-cols-2 gap-6 mb-14">
            {TESTIMONIALS.map((t) => (
              <figure key={t.by} className="card-asym bg-card p-7 shadow-[var(--shadow-soft)] border border-border flex flex-col">
                <Quote className="w-8 h-8 text-accent/40 mb-3" />
                <blockquote className="text-lg leading-relaxed text-foreground/85 flex-1">{t.text}</blockquote>
                <figcaption className="mt-5 text-sm font-semibold text-primary">{t.by}</figcaption>
              </figure>
            ))}
          </div>

          <p className="text-center text-muted-foreground mb-6">ומה אומרים אנשים בכירים בתחום הפסיכותרפיה:</p>
          <figure className="rounded-3xl border-2 border-primary/15 bg-card p-8 md:p-10 max-w-3xl mx-auto">
            <blockquote className="text-lg md:text-xl leading-relaxed text-foreground/85">
              "המדריך שכתבו ד"ר אריאל שפירא ואליענה שפירא, "על שפת הקליניקה", נותן מקום לשאלות שכל מטפל מכיר, ובתהליך כמו טיפולי מוליך את המעיין בו למפגש עם עצמי בעל ערך, הנותן מקום לעצמי המטפל המקצועי וחש בנוח במקום זה. מצאתי את המדריך רלוונטי לכל מטפל, ומצמיח את כולנו להיות אנשי מקצוע מקצועיים וטובים יותר."
            </blockquote>
            <figcaption className="mt-6">
              <span className="font-bold text-primary">פרופ' יוני גז</span>
              <span className="text-muted-foreground">, מרצה וחוקר במכללה האקדמית אחווה</span>
            </figcaption>
          </figure>
        </div>
      </section>

      {/* Reassurance */}
      <section className="container mx-auto px-4 py-16 md:py-24 max-w-3xl text-center space-y-6">
        <p className="text-lg leading-relaxed text-foreground/85">
          לקחתי את הניסיון המצטבר שלי, יותר מעשור של עבודה כמטפלת רגשית, ואת מה שלמדתי ממטפלים שליוויתי בשנים האחרונות, וריכזתי באתגר עקרונות עומק שיעזרו לך להפוך למומחה מבוקש.
        </p>
        <p className="text-xl md:text-2xl font-display text-primary leading-snug">
          וחשוב לי לומר לך: לא חסרה לך כריזמה, ולא צריך להשתמש בשיטות מניפולטיביות.
        </p>
        <p className="text-lg leading-relaxed text-foreground/85">
          להפך. יש לך כל כך הרבה עומק מקצועי, שרק צריך להנגיש אותו החוצה, בדרך שמרגישה לך נכונה. כך גם המטופלים שצריכים אותך יכירו בך כסמכות מקצועית, וזה גם מה שתמיד רצית.
        </p>
        <CtaButton label={CTA_LABEL} location="reassurance" />
      </section>

      {/* For you if / less for you if */}
      <section className="band band-burgundy band-grain">
        <div className="container mx-auto px-4 py-16 md:py-24 max-w-3xl">
          <div className="text-center"><p className="section-eyebrow">למי זה מתאים</p></div>
          <h2 className="text-3xl md:text-4xl font-display text-center">האתגר הזה בשבילך אם:</h2>
          <span className="section-divider mb-10" />
          <ul className="space-y-5">
            {FOR_YOU.map((f) => (
              <li key={f} className="flex gap-4 text-lg leading-relaxed text-primary-foreground/90">
                <Check className="w-6 h-6 shrink-0 mt-1 text-[hsl(var(--terracotta))]" />
                <span>{f}</span>
              </li>
            ))}
          </ul>
          <div className="mt-10 border-t border-primary-foreground/15 pt-8">
            <h3 className="text-2xl font-display mb-6">האתגר פחות מתאים אם:</h3>
            <ul className="space-y-4">
              {NOT_FOR.map((f) => (
                <li key={f} className="flex gap-4 text-lg leading-relaxed text-primary-foreground/80">
                  <X className="w-6 h-6 shrink-0 mt-1 text-primary-foreground/50" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* About */}
      <section className="container mx-auto px-4 py-16 md:py-24 max-w-5xl">
        <div className="grid md:grid-cols-[1fr_1.6fr] gap-10 items-center">
          <img
            src={elianaAbout}
            alt="אליענה שפירא"
            loading="lazy"
            className="rounded-full w-56 h-56 md:w-72 md:h-72 object-cover mx-auto shadow-[var(--shadow-card)]"
          />
          <div className="space-y-4 text-lg leading-relaxed text-foreground/85">
            <h2 className="text-3xl md:text-4xl font-display text-primary">קצת עליי</h2>
            <p className="font-semibold text-foreground">
              היי, אני אליענה שפירא, מטפלת זוגית ויועצת חינוכית (M.A). בשנים האחרונות אני מנחה ומלווה מטפלים, יועצים ומאמנים לקליניקה מבוקשת ורווחית.
            </p>
            <p>
              תמיד היה לי ברור שיום אחד תהיה לי קליניקה, אבל שנים זה הרגיש לי מסובך מדי. ראיתי גם מטפלים מעולים סביבי שמונעים מעצמם הגשמה, רק כי שיווק נראה להם אגרסיבי, חשוף או פשוט לא מתאים לאופי שלהם.
            </p>
            <p>
              לפני כמה שנים הקמתי יחד עם בעלי, ד"ר אריאל שפירא, פסיכולוג קליני, את "על שפת הקליניקה": קהילה של אלפי מטפלים ומאמנים שרוצים קליניקה מלאה באופן שמתאים לערכים שלהם. <strong className="text-foreground">שיווק מודע</strong> מאפשר לנו לשדר את הערך והמומחיות שלנו בעולם מתוך הקשבה עמוקה למטופלים שלנו.
            </p>
            <p>
              היום אני עוזרת למטפלים, יועצים ומאמנים להביא לידי ביטוי את המתנה המקצועית שלהם, באופן שמשקף את הידע והכישרון שלהם ומאפשר נתינה גדולה, תגמול משמח ותחושת משמעות.
            </p>
          </div>
        </div>
      </section>

      {/* Registration */}
      <section id="register" className="bg-secondary/60 scroll-mt-4">
        <div className="container mx-auto px-4 py-16 md:py-24">
          <div className="max-w-lg mx-auto">
            <div className="text-center mb-8">
              <h2 className="text-3xl md:text-4xl font-display text-primary mb-3">רוצה להיות מומחה מבוקש?</h2>
              <p className="text-lg text-foreground/80">מחכה לך באתגר!</p>
              <p className="text-sm text-muted-foreground mt-2">5 ימים · 24-28 בינואר · ווטסאפ + 2 שידורים חיים · חינם</p>
            </div>
            <div className="rounded-3xl bg-card p-6 md:p-8 shadow-[var(--shadow-elevated)] border border-border">
              <RegistrationForm source={source} />
            </div>
            <p className="mt-10 text-center text-xl md:text-2xl font-display text-primary leading-snug">
              הגיע הזמן שגם מחוץ לקליניקה יכירו את המומחיות שלך וירצו לפנות דווקא אליך!
            </p>
          </div>
        </div>
      </section>

      <footer className="py-8 text-center text-sm text-muted-foreground">
        © {new Date().getFullYear()} אליענה שפירא · TherapyKeys
      </footer>
    </div>
  );
};

export default ChallengeLanding;
