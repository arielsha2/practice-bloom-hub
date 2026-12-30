import { useEffect, useState } from "react";
import { CARD_TOOL, LETTER_TOOL, logToolStep } from "@/lib/toolFunnel";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { toast } from "sonner";
import { Header } from "@/components/landing/Header";
import { Footer } from "@/components/landing/Footer";
import { SEOHead } from "@/components/SEOHead";
import { CheckCircle, User, UserPlus, Mail, KeyRound, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { trackEvent } from "@/lib/analytics";
import { SignupFlow } from "@/components/auth/SignupFlow";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { codeFromPaste, onlyDigits } from "@/lib/otpCode";
import { OtpResendButton } from "@/components/auth/OtpResendButton";

type AuthMode = "login" | "signup" | "forgot" | "reset";
type ResetStatus = "idle" | "loading" | "ready" | "error";

const normalizeEmail = (e: string) => e.trim().toLowerCase();

export default function Auth() {
  const { user, signIn, loading, resetPasswordForEmail, updatePassword } = useAuth();
  const { t, isRTL } = useLanguage();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // ?next=diagnosis lets the free-diagnosis marketing hook send both brand
  // new and already-logged-in visitors straight into the conversation
  // instead of the generic /dashboard — see SignupFlow's skipPassword prop
  // for the new-visitor half of this.
  const nextParam = searchParams.get("next");
  const diagnosisRedirect =
    nextParam === "diagnosis"
      ? isRTL
        ? "/ai-assistants/practice-diagnosis"
        : "/en/ai-assistants/practice-diagnosis"
      : null;

  // ?next=bot:<key> sends someone who opened a tool link while signed out back to that tool after login
  // (the purchase confirmation email links straight to a tool page).
  const botNext = /^bot:([a-z0-9-]{1,40})$/.exec(nextParam ?? "")?.[1] ?? null;
  const botRedirect = botNext ? (isRTL ? `/ai-assistants/${botNext}` : `/en/ai-assistants/${botNext}`) : null;

  // ?next=report sends someone who opened the "my diagnosis report" link in an e-mail back to their stored report
  // after login (the diagnosis page opens it for ?report=1).
  const reportRedirect = nextParam === "report"
    ? (isRTL ? "/ai-assistants/practice-diagnosis?report=1" : "/en/ai-assistants/practice-diagnosis?report=1")
    : null;
  // ?next=challenge-card: the first free challenge tool (the professional business card), sent as homework.
  // Like the diagnosis it skips the password step: a new visitor goes from "e-mail + code" straight to the tool.
  // ?next=challenge-letter: the second one (day 2, the four lines and the personal letter), same flow.
  const challengeRedirect = nextParam === "challenge-card" ? "/challenge-tools/card" : nextParam === "challenge-letter" ? "/challenge-tools/letter" : null;
  const funnelTool = nextParam === "challenge-letter" ? LETTER_TOOL : CARD_TOOL;
  // ?next=experts-lessons: the recorded lessons of the "המומחים" program, for enrolled members.
  const expertsRedirect = nextParam === "experts-lessons" ? "/hamumchim/lessons" : null;
  const afterLoginPath = diagnosisRedirect ?? botRedirect ?? reportRedirect ?? challengeRedirect ?? expertsRedirect ?? "/dashboard";
  useEffect(() => {
    if (challengeRedirect) logToolStep("auth_shown", funnelTool);
  }, [challengeRedirect, funnelTool]);

  const initialMode = (searchParams.get("mode") as AuthMode) || "login";
  const [mode, setMode] = useState<AuthMode>(
    ["login", "signup", "forgot", "reset"].includes(initialMode) ? initialMode : "login",
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [resetStatus, setResetStatus] = useState<ResetStatus>("idle");

  // Login method: password or email code (OTP)
  const [loginMethod, setLoginMethod] = useState<"password" | "code">("password");
  const [codeStep, setCodeStep] = useState<"email" | "otp">("email");
  const [otp, setOtp] = useState("");

  // Resume incomplete signup (session exists but no password yet).
  // We detect this from profiles.password_set and route into the SignupFlow's
  // password step, so the user never gets stranded after a step-3 network failure.
  const [resumePasswordSetup, setResumePasswordSetup] = useState<{ email: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    const checkResume = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user || cancelled) return;
      const { data } = await supabase
        .from("profiles")
        .select("password_set, email")
        .eq("id", session.user.id)
        .maybeSingle();
      if (cancelled) return;
      if (data && data.password_set === false) {
        setResumePasswordSetup({ email: data.email ?? session.user.email ?? "" });
        setMode("signup");
      }
    };
    if (mode !== "reset") checkResume();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Handle password reset tokens from URL (both hash and query params)
  useEffect(() => {
    const handleRecoveryToken = async () => {
      const hash = window.location.hash;
      const hashParams = hash ? new URLSearchParams(hash.substring(1)) : null;

      const errorParam = hashParams?.get("error") || searchParams.get("error");
      if (errorParam) {
        setMode("reset");
        setResetStatus("error");
        return;
      }

      const accessToken = hashParams?.get("access_token");
      const refreshToken = hashParams?.get("refresh_token");
      const type = hashParams?.get("type");

      if (accessToken && refreshToken && (type === "recovery" || type === "invite")) {
        setMode("reset");
        setResetStatus("loading");
        const { error } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });
        if (error) {
          setResetStatus("error");
        } else {
          const { data: { session } } = await supabase.auth.getSession();
          setResetStatus(session ? "ready" : "error");
          if (session) navigate("/auth?mode=reset", { replace: true });
        }
        return;
      }

      const code = searchParams.get("code");
      if (code) {
        setMode("reset");
        setResetStatus("loading");
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) {
          setResetStatus("error");
        } else {
          const { data: { session } } = await supabase.auth.getSession();
          setResetStatus(session ? "ready" : "error");
          if (session) navigate("/auth?mode=reset", { replace: true });
        }
        return;
      }

      if (searchParams.get("mode") === "reset") {
        setMode("reset");
        setResetStatus("loading");
        const { data: { session } } = await supabase.auth.getSession();
        setResetStatus(session ? "ready" : "error");
      }
    };
    handleRecoveryToken();
  }, [searchParams, navigate]);

  useEffect(() => {
    if (user && !loading && mode !== "reset" && !resumePasswordSetup) {
      navigate(afterLoginPath);
    }
  }, [user, loading, navigate, mode, resumePasswordSetup, afterLoginPath]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      if (mode === "login") {
        const normalized = normalizeEmail(email);
        const { error } = await signIn(normalized, password);
        if (error) {
          // SECURITY DECISION: this app is publicly accessible at /auth, so we do NOT
          // distinguish between "email not found" and "wrong password" — that would
          // enable user enumeration. We show a single message and offer reset as the
          // path for users who signed up via magic link and have no password yet.
          toast.error(isRTL ? "פרטים שגויים. אם נרשמת בעבר ללא סיסמה — אפס/י סיסמה למטה." : "Invalid credentials. If you signed up without a password, reset it below.");
        } else {
          trackEvent("form_submission", { form: "login", location: "auth_page" });
          // Check if password_set is false — incomplete signup, route to step 3
          const { data: { session } } = await supabase.auth.getSession();
          if (session?.user) {
            const { data: prof } = await supabase
              .from("profiles")
              .select("password_set, email")
              .eq("id", session.user.id)
              .maybeSingle();
            if (prof?.password_set === false) {
              setResumePasswordSetup({ email: prof.email ?? session.user.email ?? "" });
              setMode("signup");
              return;
            }
          }
          toast.success(t("auth.loginSuccess"));
          navigate(afterLoginPath);
        }
      } else if (mode === "forgot") {
        const { error } = await resetPasswordForEmail(normalizeEmail(email));
        if (error) toast.error(error.message);
        else {
          trackEvent("form_submission", { form: "forgot_password", location: "auth_page" });
          setResetSent(true);
        }
      } else if (mode === "reset") {
        if (password !== confirmPassword) {
          toast.error(t("auth.passwordMismatch"));
          return;
        }
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) {
          toast.error(t("auth.resetLinkInvalidBody"));
          setResetStatus("error");
          return;
        }
        const { error } = await updatePassword(password);
        if (error) {
          toast.error(error.message);
        } else {
          // Mark password_set = true so user is no longer flagged as incomplete
          if (session.user) {
            await supabase
              .from("profiles")
              .update({ password_set: true })
              .eq("id", session.user.id);
          }
          trackEvent("form_submission", { form: "password_reset", location: "auth_page" });
          toast.success(t("auth.passwordUpdated"));
          navigate("/dashboard");
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const callFn = async (fnName: string, payload: unknown) => {
    const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/${fnName}`;
    const resp = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
      },
      body: JSON.stringify(payload),
    });
    const body = await resp.json().catch(() => ({}));
    return { ok: resp.ok, status: resp.status, body } as const;
  };

  const handleSendLoginCode = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const normalized = normalizeEmail(email);
    if (!normalized) return toast.error(isRTL ? "נא להזין כתובת אימייל" : "Please enter an email address");
    setIsSubmitting(true);
    const { ok, status, body } = await callFn("signup-send-otp", { email: normalized });
    setIsSubmitting(false);
    if (challengeRedirect) logToolStep(ok ? "code_sent" : "code_send_failed", funnelTool);
    if (!ok) {
      if (status === 429) return toast.error(isRTL ? `נסה/י שוב בעוד ${body?.retry_after ?? 60} שניות` : `Try again in ${body?.retry_after ?? 60} seconds`);
      return toast.error(isRTL ? "לא הצלחנו לשלוח את הקוד. נסה/י שוב." : "We couldn't send the code. Please try again.");
    }
    setEmail(normalized);
    setCodeStep("otp");
    toast.success(isRTL ? "שלחנו לך קוד למייל" : "We sent a code to your email");
  };

  const handleVerifyLoginCode = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (otp.length !== 6) return toast.error(isRTL ? "הזן/י את כל 6 הספרות" : "Enter all 6 digits");
    setIsSubmitting(true);
    const { ok, body } = await callFn("signup-verify-otp", { email, code: otp });
    if (!ok || !body?.token_hash) {
      setIsSubmitting(false);
      if (challengeRedirect) logToolStep("code_wrong", funnelTool);
      if (body?.error === "expired") return toast.error(isRTL ? "הקוד פג תוקף — שלח/י קוד חדש" : "Code expired — send a new code");
      if (body?.error === "too_many_attempts") return toast.error(isRTL ? "יותר מדי ניסיונות — שלח/י קוד חדש" : "Too many attempts — send a new code");
      return toast.error(isRTL ? "הקוד שגוי" : "Invalid code");
    }
    const { error: verifyErr } = await supabase.auth.verifyOtp({
      type: "magiclink",
      token_hash: body.token_hash,
    });
    setIsSubmitting(false);
    if (verifyErr) {
      return toast.error(isRTL ? "לא הצלחנו להשלים את ההתחברות. נסה/י שוב." : "Login failed. Please try again.");
    }
    trackEvent("form_submission", { form: "login_code", location: "auth_page" });
    if (challengeRedirect) logToolStep("signed_in", funnelTool);
    toast.success(t("auth.loginSuccess"));
    navigate(afterLoginPath);
  };

  const resendLoginCode = async () => {
    const { ok } = await callFn("signup-send-otp", { email });
    if (!ok) {
      toast.error(isRTL ? "השליחה נכשלה" : "Failed to send");
      throw new Error("send failed");
    }
    toast.success(isRTL ? "שלחנו קוד חדש למייל" : "We sent a new code to your email");
  };

  const getTitle = () => {
    if (resumePasswordSetup) return isRTL ? "השלמת ההרשמה" : "Complete your signup";
    switch (mode) {
      case "login":
        return t("auth.loginTitle");
      case "signup":
        if (diagnosisRedirect) return isRTL ? "הרשמה לאבחון החינמי" : "Sign up for the free diagnosis";
        if (challengeRedirect) return isRTL ? "הרשמה לכלי האתגר" : "Sign up for the challenge tool";
        return isRTL ? "הרשמה למנטור" : "Sign up for the Mentor";
      case "forgot":
        return t("auth.forgotTitle");
      case "reset":
        return t("auth.resetTitle");
    }
  };

  const getSubtitle = () => {
    if (resumePasswordSetup) return isRTL ? "נשארה רק בחירת סיסמה כדי לסיים." : "Just choose a password to finish.";
    switch (mode) {
      case "login":
        return t("auth.loginSubtitle");
      case "signup":
        if (diagnosisRedirect || challengeRedirect) return isRTL ? "2 שלבים פשוטים: מייל → קוד אימות, ומתחילים" : "2 simple steps: email → verification code, then start";
        return isRTL ? "3 שלבים פשוטים: מייל → אימות → סיסמה" : "3 simple steps: email → verify → password";
      case "forgot":
        return t("auth.forgotSubtitle");
      case "reset":
        return t("auth.resetSubtitle");
    }
  };

  const ModeIcon = (() => {
    if (resumePasswordSetup) return KeyRound;
    switch (mode) {
      case "login":
        return User;
      case "signup":
        return UserPlus;
      case "forgot":
        return Mail;
      case "reset":
        return KeyRound;
    }
  })();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div
      className={`min-h-screen flex flex-col bg-secondary ${isRTL ? "rtl" : "ltr"}`}
      dir={isRTL ? "rtl" : "ltr"}
    >
      <SEOHead
        title={isRTL ? "התחברות | TherapyKeys" : "Sign in | TherapyKeys"}
        description={isRTL ? "כניסה לאזור האישי בפלטפורמת TherapyKeys." : "Sign in to your personal area on TherapyKeys."}
        canonicalUrl="/auth"
        noindex
      />
      <Header />

      <main className="flex-1 flex items-center justify-center pt-24 pb-12 px-4">
        <Card className="w-full max-w-md shadow-card border border-border/50 bg-card">
          <CardHeader className="text-center">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
              <ModeIcon className="w-8 h-8 text-primary" />
            </div>
            <CardTitle className="text-2xl md:text-3xl font-serif font-medium text-foreground">
              {getTitle()}
            </CardTitle>
            <CardDescription>{getSubtitle()}</CardDescription>
          </CardHeader>
          <CardContent>
            {mode === "signup" ? (
              <SignupFlow
                startStep={resumePasswordSetup ? 3 : 1}
                initialEmail={resumePasswordSetup?.email ?? ""}
                redirectTo={diagnosisRedirect ?? botRedirect ?? challengeRedirect ?? expertsRedirect ?? (isRTL ? "/mentor" : "/en/mentor")}
                skipPassword={(!!diagnosisRedirect || !!challengeRedirect) && !resumePasswordSetup}
                purpose={challengeRedirect ? "challenge-tool" : "diagnosis"}
                funnelTool={funnelTool}
              />
            ) : mode === "forgot" && resetSent ? (
              <div className="text-center space-y-4">
                <CheckCircle className="w-16 h-16 text-success mx-auto" />
                <p className="text-muted-foreground">{t("auth.resetSent")}</p>
                <button
                  type="button"
                  onClick={() => {
                    setMode("login");
                    setResetSent(false);
                  }}
                  className="text-sm text-primary hover:underline transition-colors"
                >
                  {t("auth.backToLogin")}
                </button>
              </div>
            ) : (
              <>
                {mode === "login" && (
                  <div className="mb-4 grid grid-cols-2 gap-1 rounded-lg bg-muted p-1 text-sm">
                    <button
                      type="button"
                      onClick={() => {
                        setLoginMethod("password");
                        setCodeStep("email");
                        setOtp("");
                      }}
                      className={`rounded-md py-2 transition-colors ${
                        loginMethod === "password"
                          ? "bg-background shadow-sm font-semibold text-foreground"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {isRTL ? "מייל + סיסמה" : "Email + password"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setLoginMethod("code");
                        setPassword("");
                      }}
                      className={`rounded-md py-2 transition-colors ${
                        loginMethod === "code"
                          ? "bg-background shadow-sm font-semibold text-foreground"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {isRTL ? "מייל + קוד" : "Email + code"}
                    </button>
                  </div>
                )}

                {mode === "login" && loginMethod === "code" ? (
                  codeStep === "email" ? (
                    <form onSubmit={handleSendLoginCode} className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="email-code">{t("auth.email")}</Label>
                        <Input
                          id="email-code"
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="email@example.com"
                          required
                          autoComplete="email"
                        />
                        <p className="text-xs text-muted-foreground">
                          {isRTL ? "נשלח לכתובת זו קוד חד-פעמי בן 6 ספרות." : "We'll send a 6-digit one-time code to this address."}
                        </p>
                      </div>
                      <Button type="submit" variant="cta" className="w-full" disabled={isSubmitting}>
                        {isSubmitting ? <Loader2 className="w-4 h-4 me-2 animate-spin" /> : <Mail className="w-4 h-4 me-2" />}
                        {isRTL ? "שלח/י לי קוד" : "Send me a code"}
                      </Button>
                    </form>
                  ) : (
                    <form onSubmit={handleVerifyLoginCode} className="space-y-4 text-center">
                      <p className="text-sm text-muted-foreground">
                        {isRTL ? <>שלחנו קוד בן 6 ספרות ל-<span className="font-semibold text-foreground">{email}</span></> : <>We sent a 6-digit code to <span className="font-semibold text-foreground">{email}</span></>}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {isRTL ? "לא מוצא/ת את המייל? כדאי לבדוק גם בתיקיית הספאם/קידומים." : "Don't see it? Worth checking your spam/promotions folder."}
                      </p>
                      <div className="flex justify-center" dir="ltr">
                        <InputOTP
                          maxLength={6}
                          value={otp}
                          onChange={(v) => setOtp(onlyDigits(v))}
                          pasteTransformer={codeFromPaste}
                          inputMode="numeric"
                          autoFocus
                          onComplete={() => handleVerifyLoginCode()}
                          containerClassName="justify-center"
                        >
                          <InputOTPGroup>
                            <InputOTPSlot index={0} />
                            <InputOTPSlot index={1} />
                            <InputOTPSlot index={2} />
                            <InputOTPSlot index={3} />
                            <InputOTPSlot index={4} />
                            <InputOTPSlot index={5} />
                          </InputOTPGroup>
                        </InputOTP>
                      </div>
                      <Button type="submit" variant="cta" className="w-full" disabled={isSubmitting || otp.length !== 6}>
                        {isSubmitting ? <Loader2 className="w-4 h-4 me-2 animate-spin" /> : null}
                        {isRTL ? "אמת/י והתחבר/י" : "Verify and sign in"}
                      </Button>
                      <OtpResendButton onResend={resendLoginCode} disabled={isSubmitting} />
                      <button
                        type="button"
                        onClick={() => {
                          setCodeStep("email");
                          setOtp("");
                        }}
                        className="text-xs text-muted-foreground hover:text-primary"
                      >
                        {isRTL ? "מייל שגוי? התחל/י מחדש" : "Wrong email? Start over"}
                      </button>
                    </form>
                  )
                ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  {(mode === "login" || mode === "forgot") && (
                    <div className="space-y-2">
                      <Label htmlFor="email">{t("auth.email")}</Label>
                      <Input
                        id="email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="email@example.com"
                        required
                        autoComplete="email"
                      />
                    </div>
                  )}

                  {mode === "login" && (
                    <div className="space-y-2">
                      <Label htmlFor="password">{t("auth.password")}</Label>
                      <Input
                        id="password"
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        required
                        autoComplete="current-password"
                        minLength={6}
                      />
                    </div>
                  )}

                  {mode === "reset" && resetStatus === "loading" && (
                    <div className="text-center py-4">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto" />
                      <p className="mt-2 text-muted-foreground">{t("auth.preparingReset")}</p>
                    </div>
                  )}

                  {mode === "reset" && resetStatus === "error" && (
                    <div className="text-center py-4 space-y-4">
                      <div className="text-destructive text-4xl">⚠️</div>
                      <h3 className="font-semibold text-foreground">{t("auth.resetLinkInvalidTitle")}</h3>
                      <p className="text-muted-foreground text-sm">{t("auth.resetLinkInvalidBody")}</p>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          setMode("forgot");
                          setResetStatus("idle");
                          setPassword("");
                          setConfirmPassword("");
                          navigate("/auth", { replace: true });
                        }}
                      >
                        {t("auth.requestNewResetLink")}
                      </Button>
                    </div>
                  )}

                  {mode === "reset" && resetStatus === "ready" && (
                    <>
                      <div className="space-y-2">
                        <Label htmlFor="password">{t("auth.newPassword")}</Label>
                        <Input
                          id="password"
                          type="password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="••••••••"
                          required
                          minLength={8}
                          autoComplete="new-password"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="confirmPassword">{t("auth.confirmPassword")}</Label>
                        <Input
                          id="confirmPassword"
                          type="password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="••••••••"
                          required
                          minLength={8}
                          autoComplete="new-password"
                        />
                      </div>
                    </>
                  )}

                  {(mode !== "reset" || resetStatus === "ready") && (
                    <Button type="submit" variant="cta" className="w-full" disabled={isSubmitting}>
                      {isSubmitting
                        ? t("auth.loading")
                        : mode === "login"
                          ? t("auth.loginButton")
                          : mode === "forgot"
                            ? t("auth.sendResetLink")
                            : t("auth.updatePassword")}
                    </Button>
                  )}
                </form>
                )}


                {mode === "login" && loginMethod === "password" && (
                  <div className="mt-4 text-center">
                    <button
                      type="button"
                      onClick={() => {
                        setMode("forgot");
                      }}
                      className="text-sm text-muted-foreground hover:text-primary transition-colors"
                    >
                      {t("auth.forgotPassword")}
                    </button>
                  </div>
                )}

                {mode === "login" && (
                  <div className="mt-6 text-center">
                    <button
                      type="button"
                      onClick={() => setMode("signup")}
                      className="text-sm text-muted-foreground hover:text-primary transition-colors"
                    >
                      {t("auth.noAccount")}
                    </button>
                  </div>
                )}

                {(mode === "forgot" || mode === "reset") && (
                  <div className="mt-6 text-center">
                    <button
                      type="button"
                      onClick={() => setMode("login")}
                      className="text-sm text-muted-foreground hover:text-primary transition-colors"
                    >
                      {t("auth.backToLogin")}
                    </button>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </main>

      <Footer />
    </div>
  );
}
