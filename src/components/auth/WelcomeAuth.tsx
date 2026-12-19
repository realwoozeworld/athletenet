"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Eye,
  EyeOff,
} from "lucide-react";
import { ThemeToggle, useTheme } from "@/components/ui/ThemeToggle";
import { getSupabaseClient } from "@/lib/supabase";
import type { ProfileRole } from "@/lib/roles";

type AuthMode = "register" | "login";

const COPY = {
  ka: {
    headline: "კარიერის მართვის მაღალი სტანდარტი",
    subtitle: "დაამატე თამაშის ვიდეოები, გაიარე საცდელი გაწვევა და დაუკავშირდი წამყვან სკაუტებს.",
    register: "რეგისტრაცია",
    demoLogin: "დემო შესვლა",
    createAccount: "შექმენი ანგარიში",
    signIn: "ავტორიზაცია",
    athlete: "სპორტსმენი",
    scout: "სკაუტი",
    club: "კლუბის მენეჯერი",
    firstName: "სახელი",
    lastName: "გვარი",
    position: "პოზიცია",
    height: "სიმაღლე",
    passport: "პასპორტი",
    agencyLeague: "სააგენტო / ლიგა",
    licenseId: "ლიცენზიის ნომერი",
    scoutingRegion: "სკაუტინგის რეგიონი",
    clubName: "კლუბის სახელი",
    leagueDivision: "ლიგა / დივიზიონი",
    roleTitle: "თანამდებობა",
    email: "ელ-ფოსტა",
    password: "პაროლი",
    alreadyAccount: "უკვე გაქვს ანგარიში? შესვლა",
    needAccount: "არ გაქვს ანგარიში? რეგისტრაცია",
    togglePassword: "პაროლის ხილულობის გადართვა",
    missingCredentials: "გთხოვთ შეიყვანოთ ელ-ფოსტა და პაროლი.",
    firstEmail: "გთხოვთ ჯერ შეიყვანოთ ელ-ფოსტა.",
    resendFailed: "ბმულის გაგზავნა ვერ მოხერხდა.",
    resent: "დადასტურების ბმული ხელახლა გაიგზავნა.",
    provisioning: "სკაუტისა და კლუბის ანგარიშებს ადმინისტრატორი ანიჭებს. გთხოვთ, დაუკავშირდეთ თქვენს ორგანიზაციას.",
    confirmEmail: "გთხოვთ ჯერ დაადასტუროთ ელ-ფოსტა გამოგზავნილი ბმულით.",
    unexpectedAuth: "ავტორიზაციის დროს მოხდა შეცდომა.",
    accountCreated: "ანგარიში შეიქმნა! შეამოწმეთ ელ-ფოსტა დადასტურებისთვის, შემდეგ შედით.",
    resend: "ბმულის თავიდან გაგზავნა",
    regionPlaceholder: "ევროპა / კავკასია",
    titlePlaceholder: "გენერალური მენეჯერი / მთავარი მწვრთნელი",
    athleteDescription: "მოთამაშის პროფილი, ვიდეო ოთახი და სკაუტინგ დოსიე",
    scoutDescription: "სერტიფიცირებული სკაუტის წვდომა ტალანტებზე",
    clubDescription: "კლუბის საცდელი გაწვევების და შემადგენლობის მართვა",
    authError: "შესვლა ვერ მოხერხდა. შეამოწმეთ მონაცემები.",
    signupError: "ანგარიშის შექმნა ვერ მოხერხდა.",
  },
  en: {
    headline: "YOUR GAME IS YOUR RESUME",
    subtitle: "Post tagged Film Room possessions, apply to verified club tryouts in one click, and share your official scouting dossier.",
    register: "Create Account",
    demoLogin: "Quick Demo Login",
    createAccount: "Create Account",
    signIn: "Sign In",
    athlete: "Athlete",
    scout: "Scout",
    club: "Club Manager",
    firstName: "First Name",
    lastName: "Last Name",
    position: "Position",
    height: "Height",
    passport: "Passport",
    agencyLeague: "Agency / League",
    licenseId: "License ID",
    scoutingRegion: "Scouting Region",
    clubName: "Club Name",
    leagueDivision: "League / Division",
    roleTitle: "Role / Title",
    email: "Email",
    password: "Password",
    alreadyAccount: "Already have an account? Sign In",
    needAccount: "Need an account? Create Account",
    togglePassword: "Toggle password visibility",
    missingCredentials: "Please enter your email and password.",
    firstEmail: "Please enter your email first.",
    resendFailed: "Could not resend verification email.",
    resent: "Verification link resent to your email.",
    provisioning: "Scout and club accounts must be provisioned by an administrator. Contact your organization.",
    confirmEmail: "Please confirm your email address before signing in.",
    unexpectedAuth: "Unexpected authentication error.",
    accountCreated: "Account created! Check your inbox to confirm your email, then sign in.",
    resend: "Resend verification email",
    regionPlaceholder: "Europe / Caucasus",
    titlePlaceholder: "GM / Head Coach",
    athleteDescription: "Player profile, Film Room and scouting dossier",
    scoutDescription: "Verified scout access to talent & dossiers",
    clubDescription: "Manage club tryouts, openings & roster",
    authError: "Could not sign in. Please check your credentials.",
    signupError: "Could not create account.",
  },
} as const;

const hasSupabaseEnv = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

export function WelcomeAuth() {
  const router = useRouter();
  const { lang } = useTheme();
  const copy = COPY[lang];
  const toLocalizedAuthError = (message: string, action: "auth" | "signup") =>
    /email not confirmed|invalid login credentials|user not found/i.test(message)
      ? copy.authError
      : copy[action === "auth" ? "authError" : "signupError"];
  const [mode, setMode] = useState<AuthMode>("register");
  const [role, setRole] = useState<ProfileRole>("athlete");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  // Role-specific fields
  const [position, setPosition] = useState("SF");
  const [heightCm, setHeightCm] = useState("");
  const [passport, setPassport] = useState("");
  const [agency, setAgency] = useState("");
  const [licenseId, setLicenseId] = useState("");
  const [region, setRegion] = useState("");
  const [clubName, setClubName] = useState("");
  const [league, setLeague] = useState("");
  const [clubTitle, setClubTitle] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [needsVerification, setNeedsVerification] = useState(false);

  const handleResendVerification = async () => {
    if (!email.trim()) {
      setError(copy.firstEmail);
      return;
    }
    const supabase = getSupabaseClient();
    setLoading(true);
    setError(null);
    try {
      const { error: resendError } = await supabase.auth.resend({
        type: "signup",
        email: email.trim(),
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (resendError) {
        setError(copy.resendFailed);
        return;
      }
      setNotice(copy.resent);
    } catch {
      setError(copy.resendFailed);
    } finally {
      setLoading(false);
    }
  };

  const enterDemoSession = () => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(
        "athletenet-demo-session",
        JSON.stringify({
          name:
            `${firstName.trim()} ${lastName.trim()}`.trim() || "Athlete",
          role,
          email: email.trim(),
        })
      );
    }
    router.push("/app");
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (!email.trim() || !password.trim()) {
      setError(copy.missingCredentials);
      return;
    }

    if (!hasSupabaseEnv) {
      enterDemoSession();
      return;
    }

    if (mode === "register" && role !== "athlete") {
      setNotice(copy.provisioning);
      return;
    }

    const supabase = getSupabaseClient();
    setLoading(true);
    try {
      if (mode === "login") {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInError) {
          if (signInError.message.toLowerCase().includes("email not confirmed")) {
            setNeedsVerification(true);
            setError(copy.confirmEmail);
            setNotice(copy.confirmEmail);
          } else {
            setError(toLocalizedAuthError(signInError.message, "auth"));
          }
          return;
        }
        window.localStorage.removeItem("athletenet-demo-session");
        router.push("/app");
      } else {
        const fullName = `${firstName.trim()} ${lastName.trim()}`.trim();
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback`,
            data: {
              full_name: fullName || "Marcus Vance",
            },
          },
        });
        if (signUpError) {
          setError(toLocalizedAuthError(signUpError.message, "signup"));
          return;
        }
        if (data.session) {
          window.localStorage.removeItem("athletenet-demo-session");
          router.push("/app");
        } else {
          setNeedsVerification(true);
          setNotice(copy.accountCreated);
          setMode("login");
        }
      }
    } catch {
      setError(copy.unexpectedAuth);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen lg:h-dvh w-full flex-col lg:flex-row overflow-hidden bg-[var(--bg-primary)]">
      {/* Left Panel (60% width on desktop): 100vh Dark Basketball Court Backdrop */}
      <section className="relative flex min-h-[380px] w-full flex-col items-center justify-center overflow-hidden bg-[#090A0C] px-6 py-12 text-center text-[#F8FAFC] lg:h-dvh lg:w-[60%] lg:px-14">
        {/* Optional fallback: use /basketball-bg.gif with an <img> tag if preferred. */}
        <video
          autoPlay
          loop
          muted
          playsInline
          className="absolute inset-0 h-full w-full object-cover"
        >
          <source src="/basketball-bg.mp4" type="video/mp4" />
        </video>
        <div className="absolute inset-0 bg-[#090A0C]/75" />

        {/* Centered Emblem, Wordmark, Headline & Actions */}
        <div className="relative z-10 flex max-w-xl flex-col items-center space-y-6">
          <div className="flex items-center gap-3 text-white">
            <svg viewBox="0 0 40 40" aria-hidden="true" className="h-11 w-11 text-[#7CC4FA]">
              <circle cx="20" cy="20" r="13" fill="none" stroke="currentColor" strokeWidth="2" />
              <path d="M7 20h26M20 7c5 7 5 19 0 26M20 7c-5 7-5 19 0 26M8 14c7 2 17 2 24 0M8 26c7-2 17-2 24 0" fill="none" stroke="currentColor" strokeWidth="1.5" />
            </svg>
            <span className="font-display text-2xl font-extrabold tracking-tight">AthleteNet</span>
          </div>

          <h1 className="font-display text-3xl font-extrabold uppercase leading-[1.12] tracking-tight text-white sm:text-5xl">
            {copy.headline}
          </h1>

          <p className="max-w-md text-sm leading-relaxed text-[#94A3B8] sm:text-base">
            {copy.subtitle}
          </p>

          <div className="flex flex-col items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setMode("register")}
              className="button-primary rounded-xl px-8 py-3 font-display text-sm font-bold"
            >
              {copy.register}
            </button>

            <button
              type="button"
              onClick={enterDemoSession}
              className="text-xs font-medium text-[#94A3B8] underline underline-offset-4 transition hover:text-white"
            >
              {copy.demoLogin}
            </button>
          </div>
        </div>
      </section>

      {/* Right Panel (40% width on desktop): Clean Registration Panel */}
      <section className="relative flex w-full flex-col justify-center bg-[var(--bg-surface)] px-6 py-10 text-[var(--text-primary)] sm:px-10 lg:h-dvh lg:w-[40%] lg:border-l lg:border-[var(--border-subtle)]">
        <div className="absolute right-6 top-6">
          <ThemeToggle showLang />
        </div>

        <div className="mx-auto w-full max-w-sm space-y-6">
          <div className="text-center">
            <h2 className="font-display text-2xl font-extrabold tracking-tight">
              {mode === "register" ? copy.createAccount : copy.signIn}
            </h2>
            {mode === "register" && (
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                {role === "athlete"
                  ? copy.athleteDescription
                  : role === "scout"
                    ? copy.scoutDescription
                    : copy.clubDescription}
              </p>
            )}
          </div>

          {/* 3-Tab Role Segmented Control */}
          {mode === "register" && (
            <div className="grid grid-cols-3 gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-1">
              {(
                [
                  { id: "athlete", label: copy.athlete },
                  { id: "scout", label: copy.scout },
                  { id: "club", label: copy.club },
                ] as const
              ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setRole(item.id)}
                    className={`rounded-lg py-2 text-xs font-semibold transition ${
                      role === item.id
                        ? "bg-[#11141D] text-white"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-500">
              {error}
            </div>
          )}

          {notice && (
            <div className="flex flex-col gap-2 rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--accent-strong)]">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{notice}</span>
              </div>
              {needsVerification && (
                <button
                  type="button"
                  onClick={handleResendVerification}
                  disabled={loading}
                  className="self-start text-[11px] font-bold underline underline-offset-2 hover:opacity-80 disabled:opacity-50"
                >
                  {copy.resend}
                </button>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === "register" && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="firstName"
                    className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]"
                  >
                    {copy.firstName}
                  </label>
                  <input
                    id="firstName"
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder={copy.firstName}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2.5 text-sm outline-none transition focus:border-[var(--accent-strong)]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="lastName"
                    className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]"
                  >
                    {copy.lastName}
                  </label>
                  <input
                    id="lastName"
                    type="text"
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder={copy.lastName}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2.5 text-sm outline-none transition focus:border-[var(--accent-strong)]"
                  />
                </div>
              </div>
            )}

            {/* Role-Specific Registration Fields */}
            {mode === "register" && role === "athlete" && (
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label
                    htmlFor="position"
                    className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]"
                  >
                    {copy.position}
                  </label>
                  <select
                    id="position"
                    value={position}
                    onChange={(e) => setPosition(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-2.5 text-sm outline-none transition focus:border-[var(--accent-strong)]"
                  >
                    <option value="PG">PG</option>
                    <option value="SG">SG</option>
                    <option value="SF">SF</option>
                    <option value="PF">PF</option>
                    <option value="C">C</option>
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="heightCm"
                    className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]"
                  >
                    {copy.height}
                  </label>
                  <input
                    id="heightCm"
                    type="number"
                    value={heightCm}
                    onChange={(e) => setHeightCm(e.target.value)}
                    placeholder="205 cm"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2.5 text-sm outline-none transition focus:border-[var(--accent-strong)]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="passport"
                    className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]"
                  >
                    {copy.passport}
                  </label>
                  <input
                    id="passport"
                    type="text"
                    value={passport}
                    onChange={(e) => setPassport(e.target.value)}
                    placeholder="GE / EU"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2.5 text-sm outline-none transition focus:border-[var(--accent-strong)]"
                  />
                </div>
              </div>
            )}

            {mode === "register" && role === "scout" && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="agency"
                      className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]"
                    >
                      {copy.agencyLeague}
                    </label>
                    <input
                      id="agency"
                      type="text"
                      value={agency}
                      onChange={(e) => setAgency(e.target.value)}
                      placeholder="EuroLeague"
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2.5 text-sm outline-none transition focus:border-[var(--accent-strong)]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="licenseId"
                      className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]"
                    >
                      {copy.licenseId}
                    </label>
                    <input
                      id="licenseId"
                      type="text"
                      value={licenseId}
                      onChange={(e) => setLicenseId(e.target.value)}
                      placeholder="FIBA-SC-4092"
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2.5 text-sm outline-none transition focus:border-[var(--accent-strong)]"
                    />
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="region"
                    className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]"
                  >
                    {copy.scoutingRegion}
                  </label>
                  <input
                    id="region"
                    type="text"
                    value={region}
                    onChange={(e) => setRegion(e.target.value)}
                    placeholder={copy.regionPlaceholder}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2.5 text-sm outline-none transition focus:border-[var(--accent-strong)]"
                  />
                </div>
              </div>
            )}

            {mode === "register" && role === "club" && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="clubName"
                      className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]"
                    >
                      {copy.clubName}
                    </label>
                    <input
                      id="clubName"
                      type="text"
                      value={clubName}
                      onChange={(e) => setClubName(e.target.value)}
                      placeholder="BC Hamburg"
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2.5 text-sm outline-none transition focus:border-[var(--accent-strong)]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="league"
                      className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]"
                    >
                      {copy.leagueDivision}
                    </label>
                    <input
                      id="league"
                      type="text"
                      value={league}
                      onChange={(e) => setLeague(e.target.value)}
                      placeholder="Pro B Germany"
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2.5 text-sm outline-none transition focus:border-[var(--accent-strong)]"
                    />
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="clubTitle"
                    className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]"
                  >
                    {copy.roleTitle}
                  </label>
                  <input
                    id="clubTitle"
                    type="text"
                    value={clubTitle}
                    onChange={(e) => setClubTitle(e.target.value)}
                    placeholder={copy.titlePlaceholder}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2.5 text-sm outline-none transition focus:border-[var(--accent-strong)]"
                  />
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="email"
                className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]"
              >
                {copy.email}
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="marcus@athletenet.io"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2.5 text-sm outline-none transition focus:border-[var(--accent-strong)]"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]"
              >
                {copy.password}
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2.5 pr-10 text-sm outline-none transition focus:border-[var(--accent-strong)]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={copy.togglePassword}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="button-primary w-full rounded-xl px-4 py-3 font-display text-sm font-bold disabled:opacity-60"
            >
              {loading
                ? "..."
                : mode === "register"
                  ? copy.register
                  : copy.signIn}
            </button>
          </form>

          <div className="text-center">
            <button
              type="button"
              onClick={() => {
                setMode(mode === "register" ? "login" : "register");
                setError(null);
              }}
              className="text-xs font-semibold text-[var(--accent-strong)] hover:underline"
            >
              {mode === "register" ? copy.alreadyAccount : copy.needAccount}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
