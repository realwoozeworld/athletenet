"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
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

const hasSupabaseEnv = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

export function WelcomeAuth() {
  const router = useRouter();
  const { lang } = useTheme();
  const [mode, setMode] = useState<AuthMode>("register");
  const [role, setRole] = useState<ProfileRole>("athlete");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const isKa = lang === "ka";

  const enterDemoSession = () => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(
        "athletenet-demo-session",
        JSON.stringify({
          name:
            `${firstName.trim()} ${lastName.trim()}`.trim() || "Marcus Vance",
          role,
          email: email.trim() || "marcus.vance@athletenet.io",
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
      setError(
        isKa
          ? "გთხოვთ შეიყვანოთ ელ-ფოსტა და პაროლი."
          : "Please enter your email and password."
      );
      return;
    }

    if (!hasSupabaseEnv) {
      enterDemoSession();
      return;
    }

    if (mode === "register" && role !== "athlete") {
      setNotice(
        isKa
          ? "სკაუტისა და კლუბის ანგარიშებს ადმინისტრატორი ანიჭებს. გთხოვთ, დაუკავშირდეთ თქვენს ორგანიზაციას."
          : "Scout and club accounts must be provisioned by an administrator. Contact your organization."
      );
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
          setError(signInError.message);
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
            data: {
              full_name: fullName || "Marcus Vance",
            },
          },
        });
        if (signUpError) {
          setError(signUpError.message);
          return;
        }
        if (data.session) {
          window.localStorage.removeItem("athletenet-demo-session");
          router.push("/app");
        } else {
          setNotice(
            isKa
              ? "ანგარიში შეიქმნა! შეამოწმეთ ელ-ფოსტა დადასტურებისთვის, შემდეგ შედით."
              : "Account created! Check your inbox to confirm your email, then sign in."
          );
          setMode("login");
        }
      }
    } catch {
      setError(
        isKa
          ? "ავტორიზაციის დროს მოხდა შეცდომა."
          : "Unexpected authentication error."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen lg:h-dvh w-full flex-col lg:flex-row overflow-hidden bg-[var(--bg-primary)]">
      {/* Left Panel (60% width on desktop): 100vh Dark Basketball Court Backdrop */}
      <section className="relative flex min-h-[380px] w-full flex-col items-center justify-center overflow-hidden bg-[#090B10] px-6 py-12 text-center text-[#F8FAFC] lg:h-dvh lg:w-[60%] lg:px-14">
        {/* Basketball Court Vector Backdrop + #090B10/75 Vignette */}
        <div className="pointer-events-none absolute inset-0">
          <Image
            src="/court-action.svg"
            alt=""
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 60vw"
            className="object-cover opacity-80"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#090B10]/85 via-[#090B10]/65 to-[#090B10]/45" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#090B10]/55 via-transparent to-[#090B10]/35" />
        </div>

        {/* Centered Emblem, Wordmark, Headline & Actions */}
        <div className="relative z-10 flex max-w-xl flex-col items-center space-y-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center text-white">
              <svg
                viewBox="0 0 40 40"
                fill="none"
                aria-hidden="true"
                className="h-10 w-10"
              >
                <path
                  d="M20 3 35 12v16L20 37 5 28V12L20 3Z"
                  stroke="currentColor"
                  strokeWidth="2.4"
                />
                <path
                  d="m20 3 4.5 10.3L35 12M5 12l10.5 1.3L20 3m0 34-4.5-10.3L5 28m30 0-10.5-1.3L20 37m-4.5-23.7L10 22l5.5 2.7L20 37m4.5-23.7L30 22l-5.5 2.7L20 37M5 12l5 10m20 0 5-10"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <span className="font-display text-2xl font-extrabold tracking-tight text-white">
              Athlete<span className="text-[#7CC4FA]">Net</span>
            </span>
          </div>

          <h1 className="font-display text-3xl font-extrabold uppercase leading-[1.12] tracking-tight text-white sm:text-5xl">
            {isKa
              ? "კარიერის / მართვის მაღალი წნეხი"
              : "YOUR GAME IS YOUR RESUME"}
          </h1>

          <p className="max-w-md text-sm leading-relaxed text-[#94A3B8] sm:text-base">
            {isKa
              ? "გამოაქვეყნე თამაშის ჰაილაითები, გაიარე ტრაიუტები 1-კლიკით და დაუკავშირდი ევროპის წამყვან სკაუტებს."
              : "Post tagged Film Room possessions, apply to verified club tryouts in one click, and share your official scouting dossier."}
          </p>

          <div className="flex flex-col items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setMode("register")}
              className="button-primary rounded-xl px-8 py-3 font-display text-sm font-bold"
            >
              {isKa ? "რეგისტრაცია" : "Create Account"}
            </button>

            <button
              type="button"
              onClick={enterDemoSession}
              className="text-xs font-medium text-[#94A3B8] underline underline-offset-4 transition hover:text-white"
            >
              {isKa
                ? "სისტემაში შესვლა / Quick Demo Login"
                : "Quick Demo Login"}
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
              {mode === "register"
                ? isKa
                  ? "შექმენი ანგარიში"
                  : "Create Account"
                : isKa
                  ? "ავტორიზაცია"
                  : "Sign In"}
            </h2>
          </div>

          {/* 3-Tab Role Segmented Control */}
          {mode === "register" && (
            <div className="grid grid-cols-3 gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-1">
              {(
                [
                  { id: "athlete", label: "Athlete" },
                  { id: "scout", label: "Scout" },
                  { id: "club", label: "Club Manager" },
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
            <div className="flex items-start gap-2 rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--accent-strong)]">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{notice}</span>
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
                    {isKa ? "სახელი" : "First Name"}
                  </label>
                  <input
                    id="firstName"
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder={isKa ? "სახელი" : "First Name"}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2.5 text-sm outline-none transition focus:border-[var(--accent-strong)]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="lastName"
                    className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]"
                  >
                    {isKa ? "გვარი" : "Last Name"}
                  </label>
                  <input
                    id="lastName"
                    type="text"
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder={isKa ? "გვარი" : "Last Name"}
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
                {isKa ? "ელ-ფოსტა" : "Email"}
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
                {isKa ? "პაროლი" : "Password"}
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
                  aria-label="Toggle password visibility"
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
                  ? isKa
                    ? "რეგისტრაცია"
                    : "Create Account"
                  : isKa
                    ? "შესვლა"
                    : "Sign In"}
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
              {mode === "register"
                ? isKa
                  ? "უკვე გაქვს ანგარიში? შესვლა"
                  : "Already have an account? Sign In"
                : isKa
                  ? "არ გაქვს ანგარიში? რეგისტრაცია"
                  : "Need an account? Create Account"}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
