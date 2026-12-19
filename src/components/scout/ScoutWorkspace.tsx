"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  BadgeCheck,
  ClipboardList,
  LogOut,
  MessageCircle,
  Search,
  Send,
  ShieldCheck,
  X,
} from "lucide-react";
import { ThemeToggle, useTheme } from "@/components/ui/ThemeToggle";
import {
  DEMO_APPLICANTS,
  DEMO_MESSAGES,
  DEMO_PIPELINE,
  DEMO_PROSPECTS,
  DEMO_TRYOUTS,
  type PipelineEntry,
  type RecruiterApplicant,
  type RecruiterMessage,
} from "@/components/scout/demo-data";
import { ScoutingRadarChart } from "@/components/scout/ScoutingRadarChart";
import type {
  ApplicationStatus,
  ProfileRole,
  ProfileRow,
  ShortlistStage,
  TryoutRow,
} from "@/lib/database.types";
import { isMissingSchemaTableError } from "@/lib/supabase-errors";
import { getSupabaseClient } from "@/lib/supabase";

type RecruiterTab =
  | "radar"
  | "pipeline"
  | "tryouts"
  | "film"
  | "messages"
  | "profile";
type PassportFilter = "all" | "eu" | "usa" | "georgia";

interface ScoutWorkspaceProps {
  role: ProfileRole;
  userId: string | null;
  demoMode: boolean;
  roleError: string | null;
}

interface TryoutDraft {
  club_name: string;
  league: string;
  position_needed: string;
  passport_req: string;
  deadline: string;
  location: string;
  salary_tier: string;
}

const hasSupabaseEnv = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);
const EMPTY_TRYOUT: TryoutDraft = {
  club_name: "",
  league: "",
  position_needed: "",
  passport_req: "",
  deadline: "",
  location: "",
  salary_tier: "Professional",
};
const STAGES: { id: ShortlistStage; label: string }[] = [
  { id: "watching", label: "Watching" },
  { id: "reviewed", label: "Film Reviewed" },
  { id: "invited", label: "Trial Invited" },
];

const recruiterNav: { id: RecruiterTab; label: string }[] = [
  { id: "radar", label: "Talent Radar" },
  { id: "pipeline", label: "Shortlist Pipeline" },
  { id: "tryouts", label: "Manage Tryouts" },
  { id: "film", label: "Film Feed" },
  { id: "messages", label: "Messages" },
  { id: "profile", label: "Club / Agency Profile" },
];

function getPositionCode(position: string | null) {
  const normal = (position ?? "").trim().toUpperCase();
  if (normal === "POINT GUARD") return "PG";
  if (normal === "SHOOTING GUARD") return "SG";
  if (normal === "SMALL FORWARD" || normal === "WING / FORWARD") return "SF";
  if (normal === "POWER FORWARD") return "PF";
  if (normal === "CENTER") return "C";
  return normal;
}

function getMatchPercent(profile: ProfileRow) {
  const height = profile.height_cm ?? 0;
  const points = profile.ppg ?? 0;
  const verified = profile.is_verified ? 4 : 0;
  return Math.min(
    99,
    Math.max(62, Math.round(65 + (height - 180) * 0.28 + points * 0.45 + verified))
  );
}

function getTryoutTitle(tryout: TryoutRow) {
  return `${tryout.club_name} - ${tryout.league} Trial - ${tryout.position_needed}`;
}

function initials(name: string) {
  return name
    .split(/[\s-]+/)
    .map((part) => part[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function Avatar({
  name,
  className = "",
}: {
  name: string;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] font-display text-xs font-bold text-[var(--text-primary)] ${className}`}
    >
      {initials(name)}
    </span>
  );
}

export function ScoutWorkspace({
  role,
  userId,
  demoMode,
  roleError,
}: ScoutWorkspaceProps) {
  const router = useRouter();
  const { lang } = useTheme();
  const isKa = lang === "ka";
  const [activeTab, setActiveTab] = useState<RecruiterTab>("radar");
  const [prospects, setProspects] = useState<ProfileRow[]>(DEMO_PROSPECTS);
  const [pipeline, setPipeline] = useState<PipelineEntry[]>(DEMO_PIPELINE);
  const [openings, setOpenings] = useState<TryoutRow[]>(DEMO_TRYOUTS);
  const [applicants, setApplicants] =
    useState<RecruiterApplicant[]>(DEMO_APPLICANTS);
  const [messages, setMessages] = useState<RecruiterMessage[]>(DEMO_MESSAGES);
  const [selectedAthleteId, setSelectedAthleteId] = useState<string | null>(
    DEMO_PROSPECTS[0].id
  );
  const [drawerAthlete, setDrawerAthlete] = useState<ProfileRow | null>(null);
  const [positionFilter, setPositionFilter] = useState("all");
  const [heightFilter, setHeightFilter] = useState(180);
  const [passportFilter, setPassportFilter] =
    useState<PassportFilter>("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [ppgFilter, setPpgFilter] = useState(0);
  const [search, setSearch] = useState("");
  const [chatSearch, setChatSearch] = useState("");
  const [messageDraft, setMessageDraft] = useState("");
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [tryoutModalOpen, setTryoutModalOpen] = useState(false);
  const [tryoutDraft, setTryoutDraft] = useState<TryoutDraft>(EMPTY_TRYOUT);
  const [loading, setLoading] = useState(false);
  const [pendingAction, setPendingAction] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [taggedPosts, setTaggedPosts] = useState<string[]>([]);
  const [schemaFallback, setSchemaFallback] = useState(false);

  const liveAccountMode = hasSupabaseEnv && !demoMode && Boolean(userId);
  const recruiterMode = liveAccountMode && !schemaFallback;

  useEffect(() => {
    if (!recruiterMode || !userId) return;
    let active = true;

    const loadRecruiterData = async () => {
      setLoading(true);
      setError(null);
      const supabase = getSupabaseClient();
      const [profileResult, tryoutResult, shortlistResult, applicationResult, messageResult] =
        await Promise.all([
          supabase
            .from("profiles")
            .select("*")
            .eq("role", "athlete")
            .neq("id", userId)
            .order("ppg", { ascending: false }),
          supabase.from("tryouts").select("*").order("created_at", { ascending: false }),
          supabase.from("shortlists").select("*").eq("scout_id", userId),
          supabase
            .from("tryout_applications")
            .select("*")
            .order("created_at", { ascending: false }),
          supabase
            .from("messages")
            .select("*")
            .or(`sender_id.eq.${userId},receiver_id.eq.${userId}`)
            .order("created_at", { ascending: true }),
        ]);
      if (!active) return;

      const failures = [
        profileResult.error,
        tryoutResult.error,
        shortlistResult.error,
        applicationResult.error,
        messageResult.error,
      ].filter((item) => item !== null);
      if (failures.some(isMissingSchemaTableError)) {
        setSchemaFallback(true);
        setNotice(
          "Supabase marketplace tables are missing. Using demo data; run supabase/schema.sql in the Supabase SQL Editor to enable live data."
        );
        setLoading(false);
        return;
      }
      if (failures.length > 0) {
        setError(failures.map((item) => item.message).join(" | "));
      }

      const people = profileResult.data ?? [];
      const trials = tryoutResult.data ?? [];
      if (profileResult.data) setProspects(people);
      if (tryoutResult.data) setOpenings(trials);
      if (shortlistResult.data) {
        setPipeline(
          shortlistResult.data.map((item) => ({
            id: item.id,
            athlete_id: item.athlete_id,
            stage: item.stage,
            private_note: item.private_note,
            created_at: item.created_at,
          }))
        );
      }
      if (applicationResult.data) {
        const joinedApplicants = applicationResult.data.map((application) => {
          const prospect = people.find(
            (person) => person.id === application.athlete_id
          );
          return {
            id: application.id,
            tryout_id: application.tryout_id,
            athlete_id: application.athlete_id,
            status: application.status,
            created_at: application.created_at,
            match_percent: prospect ? getMatchPercent(prospect) : 0,
          };
        });
        setApplicants(joinedApplicants);
      }
      if (messageResult.data) {
        setMessages(
          messageResult.data.map((item) => ({
            id: item.id,
            sender_id: item.sender_id ?? "",
            receiver_id: item.receiver_id ?? "",
            body: item.content,
            created_at: item.created_at,
          }))
        );
      }
      setSelectedAthleteId((current) => current ?? people[0]?.id ?? null);
      setLoading(false);
    };

    void loadRecruiterData();
    return () => {
      active = false;
    };
  }, [recruiterMode, userId]);

  const filteredProspects = useMemo(() => {
    const query = search.trim().toLowerCase();
    return prospects
      .filter((person) => {
        const matchesPosition =
          positionFilter === "all" ||
          getPositionCode(person.position) === positionFilter;
        const matchesHeight = (person.height_cm ?? 0) >= heightFilter;
        const passport = (person.passport ?? "").toLowerCase();
        const matchesPassport =
          passportFilter === "all" ||
          (passportFilter === "eu" &&
            (passport.includes("eu") || passport.includes("fiba"))) ||
          (passportFilter === "usa" && passport.includes("usa")) ||
          (passportFilter === "georgia" && passport.includes("georgia"));
        const status = (person.status ?? "").toLowerCase();
        const matchesStatus =
          statusFilter === "all" ||
          (statusFilter === "open" && status.includes("open")) ||
          (statusFilter === "contract" && status.includes("contract"));
        const matchesPoints = (person.ppg ?? 0) >= ppgFilter;
        const matchesQuery =
          !query ||
          person.full_name.toLowerCase().includes(query) ||
          (person.team ?? "").toLowerCase().includes(query) ||
          (person.country ?? "").toLowerCase().includes(query);
        return (
          matchesPosition &&
          matchesHeight &&
          matchesPassport &&
          matchesStatus &&
          matchesPoints &&
          matchesQuery
        );
      })
      .sort((a, b) => (b.ppg ?? 0) - (a.ppg ?? 0));
  }, [
    heightFilter,
    passportFilter,
    positionFilter,
    ppgFilter,
    prospects,
    search,
    statusFilter,
  ]);

  const selectedChat = prospects.find(
    (person) => person.id === selectedAthleteId
  );
  const filteredChatList = prospects.filter((person) =>
    person.full_name.toLowerCase().includes(chatSearch.toLowerCase())
  );
  const activeMessages = messages.filter(
    (message) =>
      selectedAthleteId !== null &&
      ((message.sender_id === userId && message.receiver_id === selectedAthleteId) ||
        (message.sender_id === selectedAthleteId &&
          (message.receiver_id === userId ||
            message.receiver_id === "demo-recruiter")))
  );
  const applicationRows = applicants
    .map((application) => ({
      application,
      athlete: prospects.find(
        (person) => person.id === application.athlete_id
      ),
      tryout: openings.find((item) => item.id === application.tryout_id),
    }))
    .filter(
      (row): row is {
        application: RecruiterApplicant;
        athlete: ProfileRow;
        tryout: TryoutRow | undefined;
      } => row.athlete !== undefined
    );

  const reportFailure = (message: string) => {
    setError(message);
    setNotice(null);
  };

  const addToShortlist = async (athlete: ProfileRow) => {
    setError(null);
    setNotice(null);
    if (pipeline.some((entry) => entry.athlete_id === athlete.id)) {
      setNotice(`${athlete.full_name} is already in your pipeline.`);
      return;
    }

    setPendingAction(true);
    let entry: PipelineEntry;
    if (recruiterMode && userId) {
      const { data, error: insertError } = await getSupabaseClient()
        .from("shortlists")
        .insert({
          scout_id: userId,
          athlete_id: athlete.id,
          stage: "watching",
          private_note: "",
        })
        .select("*")
        .single();
      if (insertError) {
        setPendingAction(false);
        reportFailure(insertError.message);
        return;
      }
      entry = {
        id: data.id,
        athlete_id: data.athlete_id,
        stage: data.stage,
        private_note: data.private_note,
        created_at: data.created_at,
      };
    } else {
      entry = {
        id: `demo-shortlist-${Date.now()}`,
        athlete_id: athlete.id,
        stage: "watching",
        private_note: "",
        created_at: new Date().toISOString(),
      };
    }
    setPipeline((current) => [entry, ...current]);
    setPendingAction(false);
    setNotice(`${athlete.full_name} added to your shortlist.`);
  };

  const updatePipelineStage = async (
    entry: PipelineEntry,
    stage: ShortlistStage
  ) => {
    if (recruiterMode) {
      const { error: updateError } = await getSupabaseClient()
        .from("shortlists")
        .update({ stage })
        .eq("id", entry.id);
      if (updateError) {
        reportFailure(updateError.message);
        return;
      }
    }
    setPipeline((current) =>
      current.map((item) => (item.id === entry.id ? { ...item, stage } : item))
    );
  };

  const savePrivateNote = async (entry: PipelineEntry) => {
    const private_note = noteDrafts[entry.id] ?? entry.private_note;
    if (private_note === entry.private_note) return;
    if (recruiterMode) {
      const { error: updateError } = await getSupabaseClient()
        .from("shortlists")
        .update({ private_note })
        .eq("id", entry.id);
      if (updateError) {
        reportFailure(updateError.message);
        return;
      }
    }
    setPipeline((current) =>
      current.map((item) =>
        item.id === entry.id ? { ...item, private_note } : item
      )
    );
  };

  const sendMessage = async (athleteId: string, body: string) => {
    const cleanBody = body.trim();
    if (!cleanBody) return false;
    if (recruiterMode && userId) {
      const { data, error: insertError } = await getSupabaseClient()
        .from("messages")
        .insert({
          sender_id: userId,
          receiver_id: athleteId,
          content: cleanBody,
        })
        .select("*")
        .single();
      if (insertError) {
        reportFailure(insertError.message);
        return false;
      }
      setMessages((current) => [
        ...current,
        {
          id: data.id,
          sender_id: data.sender_id ?? userId,
          receiver_id: data.receiver_id ?? athleteId,
          body: data.content,
          created_at: data.created_at,
        },
      ]);
    } else {
      setMessages((current) => [
        ...current,
        {
          id: `demo-message-${Date.now()}`,
          sender_id: "demo-recruiter",
          receiver_id: athleteId,
          body: cleanBody,
          created_at: new Date().toISOString(),
        },
      ]);
    }
    return true;
  };

  const inviteAthlete = async (
    athlete: ProfileRow,
    opening?: TryoutRow
  ) => {
    setError(null);
    const selectedOpening = opening ?? openings[0];
    const invitation = selectedOpening
      ? `OFFICIAL TRIAL INVITATION\n${selectedOpening.club_name} / ${selectedOpening.league}\n${getTryoutTitle(selectedOpening)}\n${selectedOpening.deadline} / ${selectedOpening.location}\nCompensation: ${selectedOpening.salary_tier}`
      : "OFFICIAL TRIAL INVITATION\nPlease reply to arrange the trial date and terms.";
    const sent = await sendMessage(athlete.id, invitation);
    if (!sent) return;

    const entry = pipeline.find((item) => item.athlete_id === athlete.id);
    if (entry && entry.stage !== "invited") {
      await updatePipelineStage(entry, "invited");
    }
    if (opening) {
      const applicant = applicants.find(
        (item) =>
          item.athlete_id === athlete.id && item.tryout_id === opening.id
      );
      if (applicant && recruiterMode) {
        const { error: updateError } = await getSupabaseClient()
          .from("tryout_applications")
          .update({ status: "invited" })
          .eq("id", applicant.id);
        if (updateError) {
          reportFailure(updateError.message);
          return;
        }
      }
      setApplicants((current) =>
        current.map((item) =>
          item.athlete_id === athlete.id && item.tryout_id === opening.id
            ? { ...item, status: "invited" }
            : item
        )
      );
    }
    setSelectedAthleteId(athlete.id);
    setActiveTab("messages");
    setNotice(`Official invitation sent to ${athlete.full_name}.`);
  };

  const handleApplicationStatus = async (
    application: RecruiterApplicant,
    status: ApplicationStatus
  ) => {
    setError(null);
    if (recruiterMode) {
      const { error: updateError } = await getSupabaseClient()
        .from("tryout_applications")
        .update({ status })
        .eq("id", application.id);
      if (updateError) {
        reportFailure(updateError.message);
        return;
      }
    }
    setApplicants((current) =>
      current.map((item) =>
        item.id === application.id ? { ...item, status } : item
      )
    );
    if (status === "invited") {
      const athlete = prospects.find(
        (person) => person.id === application.athlete_id
      );
      const opening = openings.find(
        (item) => item.id === application.tryout_id
      );
      if (athlete) await inviteAthlete(athlete, opening);
    }
  };

  const publishTryout = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setPendingAction(true);
    let created: TryoutRow;
    if (recruiterMode && userId) {
      const { data, error: insertError } = await getSupabaseClient()
        .from("tryouts")
        .insert({
          ...tryoutDraft,
          creator_id: userId,
        })
        .select("*")
        .single();
      if (insertError) {
        setPendingAction(false);
        reportFailure(insertError.message);
        return;
      }
      created = data;
    } else {
      created = {
        id: `demo-tryout-${Date.now()}`,
        ...tryoutDraft,
        creator_id: null,
        created_at: new Date().toISOString(),
      };
    }
    setOpenings((current) => [created, ...current]);
    setTryoutDraft(EMPTY_TRYOUT);
    setTryoutModalOpen(false);
    setPendingAction(false);
    setNotice("Tryout posted. It is now visible in the open opportunities list.");
  };

  const sendComposerMessage = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedAthleteId || !messageDraft.trim()) return;
    const sent = await sendMessage(selectedAthleteId, messageDraft);
    if (sent) setMessageDraft("");
  };

  const handleSignOut = async () => {
    setError(null);
    if (typeof window !== "undefined") {
      window.localStorage.removeItem("athletenet-demo-session");
    }
    if (liveAccountMode) {
      const { error: signOutError } =
        await getSupabaseClient().auth.signOut();
      if (signOutError) {
        reportFailure(signOutError.message);
        return;
      }
    }
    router.push("/");
  };

  const openScoutMessages = (athlete: ProfileRow) => {
    setSelectedAthleteId(athlete.id);
    setActiveTab("messages");
  };

  const renderTalentRadar = () => (
    <div className="space-y-5">
      <SectionHeading
        title="Talent Radar"
        description="Filter verified international prospects and build your next recruitment class."
      />
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <label className="space-y-1.5 text-xs font-semibold">
            Position
            <select
              value={positionFilter}
              onChange={(event) => setPositionFilter(event.target.value)}
              className="filter-control"
            >
              <option value="all">All positions</option>
              {["PG", "SG", "SF", "PF", "C"].map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1.5 text-xs font-semibold">
            Min height <span className="tabular-nums text-[var(--accent-strong)]">{heightFilter} cm</span>
            <input
              type="range"
              min={175}
              max={215}
              step={1}
              value={heightFilter}
              onChange={(event) => setHeightFilter(Number(event.target.value))}
              className="block h-10 w-full accent-[var(--accent-strong)]"
              aria-label="Minimum height in centimeters"
            />
          </label>
          <label className="space-y-1.5 text-xs font-semibold">
            Passport
            <select
              value={passportFilter}
              onChange={(event) =>
                setPassportFilter(event.target.value as PassportFilter)
              }
              className="filter-control"
            >
              <option value="all">All passports</option>
              <option value="eu">EU / FIBA</option>
              <option value="usa">USA</option>
              <option value="georgia">Georgia</option>
            </select>
          </label>
          <label className="space-y-1.5 text-xs font-semibold">
            Contract status
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="filter-control"
            >
              <option value="all">All statuses</option>
              <option value="open">Open to Offers</option>
              <option value="contract">Under Contract</option>
            </select>
          </label>
          <label className="space-y-1.5 text-xs font-semibold">
            Min PPG <span className="tabular-nums text-[var(--accent-strong)]">{ppgFilter}</span>
            <input
              type="range"
              min={0}
              max={25}
              step={1}
              value={ppgFilter}
              onChange={(event) => setPpgFilter(Number(event.target.value))}
              className="block h-10 w-full accent-[var(--accent-strong)]"
              aria-label="Minimum points per game"
            />
          </label>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-5 py-4">
          <div>
            <h2 className="font-display text-sm font-bold">
              International Prospects
            </h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              {filteredProspects.length} athletes match your filters
            </p>
          </div>
          <div className="relative w-full sm:max-w-xs">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search athlete, team, country"
              className="filter-control pl-9"
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-left text-xs">
            <thead className="bg-[var(--bg-subtle)] text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">
              <tr>
                <th className="px-5 py-3">Athlete</th>
                <th className="px-4 py-3">Profile</th>
                <th className="px-4 py-3">Passport</th>
                <th className="px-4 py-3">PPG / RPG / APG</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-5 py-3 text-right">Recruit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {filteredProspects.map((person) => {
                const inPipeline = pipeline.some(
                  (entry) => entry.athlete_id === person.id
                );
                return (
                  <tr
                    key={person.id}
                    className="transition hover:bg-[var(--bg-subtle)]/70"
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <Avatar name={person.full_name} className="h-9 w-9" />
                        <div>
                          <p className="flex items-center gap-1.5 font-display font-bold">
                            {person.full_name}
                            {person.is_verified && (
                              <BadgeCheck className="h-3.5 w-3.5 text-[var(--accent-strong)]" />
                            )}
                          </p>
                          <p className="mt-0.5 text-[10px] text-[var(--text-secondary)]">
                            {person.team ?? "Independent"} / {person.country ?? "International"}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="font-bold">
                        {getPositionCode(person.position)}
                      </span>
                      <span className="ml-2 tabular-nums text-[var(--text-secondary)]">
                        {person.height_cm ?? "—"} cm / {person.wingspan_cm ?? "—"} cm
                      </span>
                    </td>
                    <td className="max-w-36 truncate px-4 py-3.5 text-[var(--text-secondary)]">
                      {person.passport ?? "Not listed"}
                    </td>
                    <td className="px-4 py-3.5 font-display font-bold tabular-nums">
                      {person.ppg ?? "—"} / {person.rpg ?? "—"} / {person.apg ?? "—"}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center whitespace-nowrap rounded-full border border-[var(--border-subtle)] px-2.5 py-1 text-[9px] font-bold uppercase tracking-wide ${
                          person.status?.toLowerCase().includes("open")
                            ? "text-[var(--text-primary)]"
                            : "text-[var(--text-secondary)]"
                        }`}
                      >
                        {person.status?.toLowerCase().includes("open")
                          ? "Open to Offers"
                          : "Under Contract"}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setDrawerAthlete(person)}
                          className="inline-flex items-center rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5 font-semibold hover:border-[var(--accent-strong)]"
                        >
                          Inspect
                        </button>
                        <button
                          type="button"
                          disabled={pendingAction || inPipeline}
                          onClick={() => void addToShortlist(person)}
                          className="button-primary inline-flex items-center rounded-lg px-2.5 py-1.5 font-semibold disabled:bg-[var(--bg-subtle)] disabled:text-[var(--text-secondary)]"
                        >
                          {inPipeline ? "Shortlisted" : "Shortlist"}
                        </button>
                        <button
                          type="button"
                          onClick={() => openScoutMessages(person)}
                          aria-label={`Message ${person.full_name}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5 font-semibold hover:border-[var(--accent-strong)]"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          Message
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {filteredProspects.length === 0 && (
            <EmptyState
              title="No prospects match these filters"
              description="Broaden your height, position, passport, or scoring criteria."
            />
          )}
        </div>
      </div>
    </div>
  );

  const renderPipeline = () => (
    <div className="space-y-5">
      <SectionHeading
        title="Shortlist Pipeline"
        description="Keep private scouting notes and move prospects toward a trial."
      />
      <div className="grid gap-4 lg:grid-cols-3">
        {STAGES.map((stage) => {
          const entries = pipeline.filter((entry) => entry.stage === stage.id);
          return (
            <section
              key={stage.id}
              className="min-h-72 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
            >
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-3.5">
                <h2 className="font-display text-sm font-bold">{stage.label}</h2>
                <span className="tabular-nums rounded-full bg-[var(--bg-subtle)] px-2 py-0.5 text-[10px] font-bold text-[var(--text-secondary)]">
                  {entries.length}
                </span>
              </div>
              <div className="space-y-3 p-3">
                {entries.map((entry) => {
                  const athlete = prospects.find(
                    (person) => person.id === entry.athlete_id
                  );
                  if (!athlete) return null;
                  return (
                    <article
                      key={entry.id}
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setDrawerAthlete(athlete)}
                          className="flex min-w-0 items-center gap-2 text-left"
                        >
                          <Avatar name={athlete.full_name} className="h-9 w-9" />
                          <span className="min-w-0">
                            <span className="block truncate font-display text-xs font-bold">
                              {athlete.full_name}
                            </span>
                            <span className="mt-0.5 block text-[10px] text-[var(--text-secondary)]">
                              {getPositionCode(athlete.position)} / {athlete.height_cm} cm / {athlete.country}
                            </span>
                          </span>
                        </button>
                      </div>
                      <label className="mt-3 block text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                        Private scouting note
                        <textarea
                          rows={3}
                          value={noteDrafts[entry.id] ?? entry.private_note}
                          onChange={(event) =>
                            setNoteDrafts((current) => ({
                              ...current,
                              [entry.id]: event.target.value,
                            }))
                          }
                          onBlur={() => void savePrivateNote(entry)}
                          placeholder="Add your private evaluation..."
                          className="filter-control mt-1.5 resize-y text-xs font-normal normal-case tracking-normal"
                        />
                      </label>
                      {entry.stage !== "invited" ? (
                        <button
                          type="button"
                          onClick={() =>
                            entry.stage === "reviewed"
                              ? void inviteAthlete(athlete)
                              : void updatePipelineStage(entry, "reviewed")
                          }
                          className="button-primary mt-3 w-full rounded-lg px-3 py-2 text-[11px] font-bold"
                        >
                          {entry.stage === "watching"
                            ? "Move to Film Reviewed"
                            : "Send Trial Invitation"}
                        </button>
                      ) : (
                        <span className="mt-3 flex items-center gap-1.5 text-[10px] font-semibold text-[var(--accent-strong)]">
                          Trial invitation sent
                        </span>
                      )}
                    </article>
                  );
                })}
                {entries.length === 0 && (
                  <p className="rounded-lg border border-dashed border-[var(--border-subtle)] px-3 py-7 text-center text-xs text-[var(--text-secondary)]">
                    No athletes in this stage.
                  </p>
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );

  const renderTryouts = () => (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <SectionHeading
          title="Manage Tryouts"
          description="Publish openings and review incoming athlete applications."
        />
        <button
          type="button"
          onClick={() => setTryoutModalOpen(true)}
          className="button-primary inline-flex items-center gap-2 rounded-lg px-4 py-2.5 font-display text-xs font-bold"
        >
          Post New Tryout
        </button>
      </div>

      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-sm font-bold">Active openings</h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              {openings.length} published opportunities
            </p>
          </div>
        </div>
        <div className="space-y-3">
          {openings.map((opening) => (
            <div
              key={opening.id}
              className="flex flex-col gap-3 rounded-lg border border-[var(--border-subtle)] p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[var(--bg-subtle)] font-display text-xs font-extrabold text-[var(--accent-strong)]">
                  {initials(opening.club_name)}
                </div>
                <div>
                  <p className="font-display text-sm font-bold">
                    {getTryoutTitle(opening)}
                  </p>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    {opening.club_name} / {opening.league} / {opening.position_needed}
                  </p>
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-[var(--text-secondary)]">
                    <span>{opening.deadline}</span>
                    <span>{opening.location}</span>
                    <span>{opening.salary_tier}</span>
                  </p>
                </div>
              </div>
              <span className="w-fit rounded-full border border-[var(--border-subtle)] px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                Open
              </span>
            </div>
          ))}
          {openings.length === 0 && (
            <EmptyState
              title="No active openings"
              description="Post your first tryout to start receiving athlete applications."
            />
          )}
        </div>
      </section>

      <section className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="border-b border-[var(--border-subtle)] px-5 py-4">
          <h2 className="font-display text-sm font-bold">Incoming applicants</h2>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Review fit, open a dossier, and manage trial invitations.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-xs">
            <thead className="bg-[var(--bg-subtle)] text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">
              <tr>
                <th className="px-5 py-3">Athlete</th>
                <th className="px-4 py-3">Opening</th>
                <th className="px-4 py-3">Profile match</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-5 py-3 text-right">Review</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {applicationRows.map(({ application, athlete, tryout }) => (
                <tr key={application.id}>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2.5">
                      <Avatar name={athlete.full_name} className="h-8 w-8" />
                      <div>
                        <p className="font-display font-bold">
                          {athlete.full_name}
                        </p>
                        <p className="mt-0.5 text-[10px] text-[var(--text-secondary)]">
                          {getPositionCode(athlete.position)} / {athlete.country}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="max-w-52 truncate px-4 py-3 text-[var(--text-secondary)]">
                    {tryout ? getTryoutTitle(tryout) : "Opening no longer active"}
                  </td>
                  <td className="px-4 py-3">
                    <span className="tabular-nums font-bold text-[var(--accent-strong)]">
                      {application.match_percent}%
                    </span>
                  </td>
                  <td className="px-4 py-3 capitalize text-[var(--text-secondary)]">
                    {application.status}
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setDrawerAthlete(athlete)}
                        className="rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5 font-semibold hover:border-[var(--accent-strong)]"
                      >
                        View Dossier
                      </button>
                      {application.status === "pending" && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              void handleApplicationStatus(
                                application,
                                "invited"
                              )
                            }
                            className="button-primary rounded-lg px-2.5 py-1.5 font-semibold"
                          >
                            Invite to Trial
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void handleApplicationStatus(
                                application,
                                "declined"
                              )
                            }
                            className="rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5 font-semibold text-[var(--text-secondary)] hover:text-red-600"
                          >
                            Decline
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {applicationRows.length === 0 && (
            <EmptyState
              title="No applications yet"
              description="Athlete Easy Apply submissions will appear here."
            />
          )}
        </div>
      </section>
    </div>
  );

  const renderFilmFeed = () => (
    <div className="space-y-5">
      <SectionHeading
        title="Film Feed"
        description="Review recent game film and add standout athletes to your shortlist."
      />
      {prospects.slice(0, 4).map((athlete, index) => {
        const postId = `film-${athlete.id}`;
        const tagged = taggedPosts.includes(postId);
        const inPipeline = pipeline.some(
          (entry) => entry.athlete_id === athlete.id
        );
        return (
          <article
            key={athlete.id}
            className="grid gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(220px,0.7fr)]"
          >
            <div className="relative aspect-video overflow-hidden rounded-lg bg-[#090B10]">
              <Image
                src="/court-action.svg"
                alt="Basketball game film"
                fill
                sizes="(max-width: 1024px) 100vw, 60vw"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#090B10]/80 to-transparent" />
              <span className="absolute left-3 top-3 rounded bg-[#090B10]/75 px-2.5 py-1 text-[9px] font-bold uppercase tracking-widest text-[var(--accent)]">
                FILM ROOM / FULL GAME
              </span>
              <span className="absolute bottom-3 left-3 text-xs font-semibold text-white">
                {athlete.full_name} / {athlete.team ?? "Latest game"}
              </span>
              <span className="absolute bottom-3 right-3 tabular-nums text-[10px] text-white/80">
                {`0${index + 1}:24`}
              </span>
            </div>
            <div className="flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <Avatar name={athlete.full_name} className="h-9 w-9" />
                  <div>
                    <p className="font-display text-sm font-bold">
                      {athlete.full_name}
                    </p>
                    <p className="text-[10px] text-[var(--text-secondary)]">
                      {getPositionCode(athlete.position)} / {athlete.country} / {athlete.ppg} PPG
                    </p>
                  </div>
                  {athlete.is_verified && (
                    <BadgeCheck className="ml-auto h-4 w-4 text-[var(--accent-strong)]" />
                  )}
                </div>
                <p className="mt-3 text-xs leading-relaxed text-[var(--text-secondary)]">
                  Recent full-game footage is available for scouting review. Add a private play tag or move this prospect into your shortlist.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setTaggedPosts((current) =>
                      tagged
                        ? current.filter((id) => id !== postId)
                        : [...current, postId]
                    )
                  }
                  className={`rounded-lg border px-3 py-2 text-[11px] font-semibold ${
                    tagged
                      ? "border-[var(--accent-strong)] bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                      : "border-[var(--border-subtle)] hover:border-[var(--accent-strong)]"
                  }`}
                >
                  {tagged ? "Play tagged" : "Tag Play"}
                </button>
                <button
                  type="button"
                  disabled={inPipeline || pendingAction}
                  onClick={() => void addToShortlist(athlete)}
                  className="button-primary rounded-lg px-3 py-2 text-[11px] font-semibold disabled:bg-[var(--bg-subtle)] disabled:text-[var(--text-secondary)]"
                >
                  {inPipeline ? "Shortlisted" : "Shortlist"}
                </button>
                <button
                  type="button"
                  onClick={() => setDrawerAthlete(athlete)}
                  className="rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-[11px] font-semibold"
                >
                  Inspect Athlete
                </button>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );

  const renderMessages = () => (
    <div className="grid h-[min(720px,calc(100dvh-7rem))] min-h-[520px] overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] sm:grid-cols-[300px_minmax(0,1fr)]">
      <aside className="flex min-h-0 flex-col border-b border-[var(--border-subtle)] sm:border-b-0 sm:border-r">
        <div className="space-y-3 border-b border-[var(--border-subtle)] p-4">
          <h2 className="font-display text-lg font-bold">Messages</h2>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
            <input
              value={chatSearch}
              onChange={(event) => setChatSearch(event.target.value)}
              placeholder="Search athletes"
              className="filter-control pl-9"
            />
          </div>
        </div>
        <div className="min-h-0 flex-1 divide-y divide-[var(--border-subtle)] overflow-y-auto">
          {filteredChatList.map((athlete) => {
            const latest = messages
              .filter(
                (message) =>
                  message.sender_id === athlete.id ||
                  message.receiver_id === athlete.id
              )
              .at(-1);
            return (
              <button
                key={athlete.id}
                type="button"
                onClick={() => setSelectedAthleteId(athlete.id)}
                className={`flex w-full items-center gap-3 p-3.5 text-left transition ${
                  selectedAthleteId === athlete.id
                    ? "bg-[var(--accent-soft)]"
                    : "hover:bg-[var(--bg-subtle)]"
                }`}
              >
                <Avatar name={athlete.full_name} className="h-10 w-10" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-display text-xs font-bold">
                    {athlete.full_name}
                  </span>
                  <span className="mt-1 block truncate text-[10px] text-[var(--text-secondary)]">
                    {latest?.body ?? `${athlete.team ?? "Prospect"} / ${athlete.country}`}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </aside>
      <section className="flex min-h-0 flex-col">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3.5">
          {selectedChat ? (
            <div className="flex items-center gap-3">
              <Avatar name={selectedChat.full_name} className="h-10 w-10" />
              <div>
                <h2 className="font-display text-sm font-bold">
                  {selectedChat.full_name}
                </h2>
                <p className="mt-0.5 text-[10px] text-[var(--text-secondary)]">
                  {getPositionCode(selectedChat.position)} / {selectedChat.team}
                </p>
              </div>
            </div>
          ) : (
            <h2 className="font-display text-sm font-bold">
              Select an athlete
            </h2>
          )}
          {selectedChat && (
            <button
              type="button"
              onClick={() => setDrawerAthlete(selectedChat)}
              className="rounded-lg border border-[var(--border-subtle)] px-3 py-1.5 text-[10px] font-semibold hover:border-[var(--accent)]"
            >
              View Dossier
            </button>
          )}
        </div>
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-5">
          {selectedChat && openings.length > 0 && (
            <div className="mx-auto max-w-lg rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4">
              <div className="flex items-center gap-2 font-display text-xs font-bold">
                <ClipboardList className="h-4 w-4 text-[var(--accent-strong)]" />
                Official trial invitation
              </div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                {openings[0].club_name} / {getTryoutTitle(openings[0])} / {openings[0].deadline} / {openings[0].location}
              </p>
              <button
                type="button"
                onClick={() => void inviteAthlete(selectedChat, openings[0])}
                className="button-primary mt-3 inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-[10px] font-bold"
              >
                <Send className="h-3.5 w-3.5" />
                Send Official Trial Invite
              </button>
            </div>
          )}
          {activeMessages.map((message) => {
            const ownMessage =
              (userId && message.sender_id === userId) ||
              message.sender_id === "demo-recruiter";
            return (
              <div
                key={message.id}
                className={`flex ${ownMessage ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[78%] rounded-2xl px-3.5 py-2.5 text-xs ${
                    ownMessage
                      ? "button-primary"
                      : "bg-[var(--bg-subtle)] text-[var(--text-primary)]"
                  }`}
                >
                  <p className="whitespace-pre-line">{message.body}</p>
                  <p className="mt-1 text-right text-[9px] opacity-70">
                    {new Date(message.created_at).toLocaleTimeString(
                      isKa ? "ka-GE" : "en-GB",
                      { hour: "2-digit", minute: "2-digit" }
                    )}
                  </p>
                </div>
              </div>
            );
          })}
          {activeMessages.length === 0 && selectedChat && (
            <p className="py-8 text-center text-xs text-[var(--text-secondary)]">
              Start a conversation with {selectedChat.full_name}.
            </p>
          )}
        </div>
        <form
          onSubmit={(event) => void sendComposerMessage(event)}
          className="flex items-center gap-2 border-t border-[var(--border-subtle)] p-3"
        >
          <input
            value={messageDraft}
            onChange={(event) => setMessageDraft(event.target.value)}
            disabled={!selectedChat}
            placeholder="Write a direct message..."
            className="filter-control"
          />
          <button
            type="submit"
            disabled={!selectedChat || !messageDraft.trim()}
            aria-label="Send message"
            className="button-primary flex h-10 w-10 shrink-0 items-center justify-center rounded-lg disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </section>
    </div>
  );

  const renderClubProfile = () => (
    <div className="space-y-5">
      <SectionHeading
        title={role === "club" ? "Club Profile" : "Agency Profile"}
        description="Your verified organization details, roster needs, and access plan."
      />
      <div className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
        <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] font-display text-lg font-extrabold text-[var(--text-primary)]">
              {role === "club" ? "BC" : "EP"}
            </div>
            <div>
              <h2 className="font-display text-2xl font-extrabold">
                {role === "club" ? "BC Hamburg" : "EuroPro Scouting"}
              </h2>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                <BadgeCheck className="h-4 w-4 text-[var(--accent-strong)]" />
                Verified {role === "club" ? "Club" : "Agency"} / Germany
              </p>
            </div>
          </div>
          <div className="mt-7 border-t border-[var(--border-subtle)] pt-5">
            <h3 className="font-display text-sm font-bold">Active roster needs</h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {["Small Forward", "Point Guard", "EU Passport", "2026/27 Season"].map(
                (need) => (
                  <span
                    key={need}
                    className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-1.5 text-[11px] font-semibold"
                  >
                    {need}
                  </span>
                )
              )}
            </div>
          </div>
          <div className="mt-7 border-t border-[var(--border-subtle)] pt-5">
            <h3 className="font-display text-sm font-bold">Signed / placed alumni</h3>
            <div className="mt-3 divide-y divide-[var(--border-subtle)]">
              {[
                ["Luka Petrovic", "KK Mega Basket / Point Guard"],
                ["Nika Kvaratskhelia", "Tbilisi Titans / Shooting Guard"],
                ["Matej Kovac", "Cedevita Olimpija / Power Forward"],
              ].map(([name, team]) => (
                <div
                  key={name}
                  className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <Avatar name={name} className="h-8 w-8" />
                  <div>
                    <p className="font-display text-xs font-bold">{name}</p>
                    <p className="mt-0.5 text-[10px] text-[var(--text-secondary)]">
                      {team}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
        <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[var(--accent-strong)]" />
            <h3 className="font-display text-sm font-bold">Scout Pro Access</h3>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
            Your recruiting workspace has access to verified athlete dossiers, private shortlist notes, and direct outreach tools.
          </p>
          <div className="mt-5 space-y-3">
            {[
              ["Scout seats", role === "club" ? "4 / 5 active" : "1 / 1 active"],
              ["Plan", "Scout Pro / Annual"],
              ["Verification", "Organization verified"],
              ["Pipeline", `${pipeline.length} active prospects`],
            ].map(([label, value]) => (
              <div
                key={label}
                className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3 last:border-0"
              >
                <span className="text-xs text-[var(--text-secondary)]">
                  {label}
                </span>
                <span className="text-right text-xs font-semibold">{value}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 rounded-lg border border-[var(--border-subtle)] p-3 text-[11px] font-semibold text-[var(--text-primary)]">
            Verified organization access is active
          </div>
        </section>
      </div>
    </div>
  );

  const activePage = {
    radar: renderTalentRadar,
    pipeline: renderPipeline,
    tryouts: renderTryouts,
    film: renderFilmFeed,
    messages: renderMessages,
    profile: renderClubProfile,
  }[activeTab];

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] pb-20 text-[var(--text-primary)] md:pb-0">
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between gap-3 px-4 sm:px-7">
          <button
            type="button"
            onClick={() => setActiveTab("radar")}
            className="flex shrink-0 items-center gap-2.5"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] font-display text-xs font-extrabold text-[var(--text-primary)]">
              AN
            </span>
            <span className="hidden font-display text-sm font-extrabold sm:inline">
              AthleteNet
            </span>
          </button>
          <div className="hidden w-64 md:block">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-secondary)]" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search talent"
                className="filter-control pl-8"
              />
            </div>
          </div>
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <ThemeToggle showLang />
            <button
              type="button"
              onClick={() => void handleSignOut()}
              aria-label="Sign out"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-red-600"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid min-h-[calc(100dvh-4rem)] max-w-[1600px] grid-cols-1 md:grid-cols-[228px_minmax(0,1fr)]">
        <aside className="hidden border-r border-[var(--border-subtle)] md:block">
          <div className="sticky top-16 flex h-[calc(100dvh-4rem)] flex-col justify-between px-4 pb-5 pt-6">
            <nav className="space-y-1">
              {recruiterNav.map((item) => {
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-[12px] font-semibold transition ${
                      activeTab === item.id
                        ? "bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                        : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="border-t border-[var(--border-subtle)] pt-4">
              <div className="flex items-center gap-2.5 px-2">
                <Avatar
                  name={role === "club" ? "BC Hamburg" : "EuroPro Scout"}
                  className="h-9 w-9"
                />
                <div className="min-w-0">
                  <p className="truncate font-display text-xs font-bold">
                    {role === "club" ? "BC Hamburg" : "EuroPro Scout"}
                  </p>
                  <p className="truncate text-[10px] text-[var(--text-secondary)]">
                    {role === "club" ? "Club Manager" : "Scout Pro"}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </aside>

        <main className="min-w-0 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[10px] font-semibold text-[var(--text-secondary)]">
              {demoMode || schemaFallback
                ? "Demo workspace"
                : "Supabase workspace"}
            </span>
          </div>
          {(roleError || error) && (
            <div
              role="alert"
              className="mb-4 rounded-lg border border-[var(--border-subtle)] px-4 py-3 text-xs text-[var(--text-primary)]"
            >
              {roleError ?? error}
            </div>
          )}
          {notice && (
            <div
              role="status"
              className="mb-4 rounded-lg border border-[var(--border-subtle)] px-4 py-3 text-xs text-[var(--text-primary)]"
            >
              {notice}
            </div>
          )}
          {loading && (
            <p className="mb-3 text-xs text-[var(--text-secondary)]">
              Loading live data...
            </p>
          )}
          {activePage()}
        </main>
      </div>

      <nav className="fixed bottom-0 left-0 right-0 z-30 grid grid-cols-6 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] md:hidden">
        {recruiterNav.map((item) => {
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex min-w-0 flex-col items-center justify-center gap-1 py-2 text-[9px] font-semibold ${
                activeTab === item.id
                  ? "text-[var(--accent-strong)]"
                  : "text-[var(--text-secondary)]"
              }`}
            >
              <span className="max-w-full truncate px-0.5">
                {item.label.split(" ")[0]}
              </span>
            </button>
          );
        })}
      </nav>

      {tryoutModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#090B10]/65 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setTryoutModalOpen(false);
            }
          }}
        >
          <form
            onSubmit={(event) => void publishTryout(event)}
            className="max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-7"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="mt-1 font-display text-xl font-extrabold">
                  Post New Tryout
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setTryoutModalOpen(false)}
                aria-label="Close form"
                className="rounded-lg p-2 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <FormField label="Club name">
                <input
                  required
                  value={tryoutDraft.club_name}
                  onChange={(event) =>
                    setTryoutDraft((draft) => ({
                      ...draft,
                      club_name: event.target.value,
                    }))
                  }
                  className="filter-control"
                  placeholder="BC Hamburg"
                />
              </FormField>
              <FormField label="League">
                <input
                  required
                  value={tryoutDraft.league}
                  onChange={(event) =>
                    setTryoutDraft((draft) => ({
                      ...draft,
                      league: event.target.value,
                    }))
                  }
                  className="filter-control"
                  placeholder="Pro B Germany"
                />
              </FormField>
              <FormField label="Position needed">
                <select
                  required
                  value={tryoutDraft.position_needed}
                  onChange={(event) =>
                    setTryoutDraft((draft) => ({
                      ...draft,
                      position_needed: event.target.value,
                    }))
                  }
                  className="filter-control"
                >
                  <option value="">Select position</option>
                  {["PG", "SG", "SF", "PF", "C"].map((position) => (
                    <option key={position} value={position}>
                      {position}
                    </option>
                  ))}
                </select>
              </FormField>
              <FormField label="Passport requirement">
                <select
                  required
                  value={tryoutDraft.passport_req}
                  onChange={(event) =>
                    setTryoutDraft((draft) => ({
                      ...draft,
                      passport_req: event.target.value,
                    }))
                  }
                  className="filter-control"
                >
                  <option value="">Select requirement</option>
                  <option>EU Passport Required</option>
                  <option>USA / FIBA</option>
                  <option>Georgia / FIBA</option>
                  <option>Open International</option>
                </select>
              </FormField>
              <FormField label="Trial date">
                <input
                  required
                  type="date"
                  value={tryoutDraft.deadline}
                  onChange={(event) =>
                    setTryoutDraft((draft) => ({
                      ...draft,
                      deadline: event.target.value,
                    }))
                  }
                  className="filter-control"
                />
              </FormField>
              <FormField label="Trial location">
                <input
                  required
                  value={tryoutDraft.location}
                  onChange={(event) =>
                    setTryoutDraft((draft) => ({
                      ...draft,
                      location: event.target.value,
                    }))
                  }
                  className="filter-control"
                  placeholder="Hamburg, Germany"
                />
              </FormField>
              <FormField label="Compensation tier">
                <select
                  value={tryoutDraft.salary_tier}
                  onChange={(event) =>
                    setTryoutDraft((draft) => ({
                      ...draft,
                      salary_tier: event.target.value,
                    }))
                  }
                  className="filter-control"
                >
                  {["Development", "Professional", "Top Tier"].map((tier) => (
                    <option key={tier}>{tier}</option>
                  ))}
                </select>
              </FormField>
            </div>
            <div className="mt-6 flex justify-end gap-2 border-t border-[var(--border-subtle)] pt-4">
              <button
                type="button"
                onClick={() => setTryoutModalOpen(false)}
                className="rounded-lg border border-[var(--border-subtle)] px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={pendingAction}
                className="button-primary rounded-lg px-4 py-2 text-xs font-bold disabled:opacity-60"
              >
                {pendingAction ? "Publishing…" : "Publish Tryout"}
              </button>
            </div>
          </form>
        </div>
      )}

      {drawerAthlete && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#090B10]/60"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setDrawerAthlete(null);
          }}
        >
          <aside
            role="dialog"
            aria-modal="true"
            aria-label={`${drawerAthlete.full_name} athlete dossier`}
            className="h-full w-full max-w-xl overflow-y-auto border-l border-[var(--border-subtle)] bg-[var(--bg-surface)]"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-4">
              <div>
                <h2 className="font-display text-lg font-extrabold">
                  {drawerAthlete.full_name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDrawerAthlete(null)}
                aria-label="Close dossier"
                className="rounded-lg p-2 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-5 p-5">
              <div className="relative flex h-48 items-end overflow-hidden rounded-xl bg-[#090B10] p-5 text-white">
                <Image
                  src="/marcus-vance.svg"
                  alt="Basketball player portrait"
                  fill
                  sizes="520px"
                  className="object-cover opacity-70"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#090B10] to-transparent" />
                <div className="relative z-10">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-[var(--accent-strong)]">
                    {drawerAthlete.team ?? "Independent"} / {drawerAthlete.country}
                  </p>
                  <p className="mt-1 font-display text-2xl font-extrabold">
                    {getPositionCode(drawerAthlete.position)}
                  </p>
                  <p className="mt-1 text-xs text-white/75">
                    {drawerAthlete.status}
                  </p>
                </div>
                {drawerAthlete.is_verified && (
                  <BadgeCheck className="absolute right-4 top-4 z-10 h-6 w-6 text-[var(--accent-strong)]" />
                )}
              </div>

              <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--border-subtle)] sm:grid-cols-4">
                {[
                  ["HEIGHT", `${drawerAthlete.height_cm ?? "—"} cm`],
                  ["WEIGHT", `${drawerAthlete.weight_kg ?? "—"} kg`],
                  ["WINGSPAN", `${drawerAthlete.wingspan_cm ?? "—"} cm`],
                  ["PASSPORT", drawerAthlete.passport ?? "Not listed"],
                ].map(([label, value]) => (
                  <div key={label} className="bg-[var(--bg-surface)] p-3">
                    <p className="text-[9px] font-bold tracking-wider text-[var(--text-secondary)]">
                      {label}
                    </p>
                    <p className="mt-1 text-xs font-semibold">{value}</p>
                  </div>
                ))}
              </div>

              <section className="rounded-xl border border-[var(--border-subtle)] p-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[9px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                      SEASON TELEMETRY
                    </p>
                    <p className="mt-1 font-display text-xs font-bold">
                      2025/26 / {drawerAthlete.team ?? "International"}
                    </p>
                  </div>
                  {drawerAthlete.is_verified && (
                    <span className="inline-flex items-center gap-1 text-[9px] font-bold text-[var(--accent-strong)]">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      VERIFIED
                    </span>
                  )}
                </div>
                <div className="mt-3 grid grid-cols-4 gap-2">
                  {[
                    ["PPG", drawerAthlete.ppg],
                    ["RPG", drawerAthlete.rpg],
                    ["APG", drawerAthlete.apg],
                    ["FG%", drawerAthlete.fg_pct],
                  ].map(([label, value]) => (
                    <div
                      key={String(label)}
                      className="rounded-lg bg-[var(--bg-subtle)] p-2.5 text-center"
                    >
                      <p className="tabular-nums font-display text-base font-extrabold text-[var(--accent-strong)]">
                        {value ?? "—"}
                        {label === "FG%" && value !== null ? "%" : ""}
                      </p>
                      <p className="text-[9px] font-bold text-[var(--text-secondary)]">
                        {label}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              <section className="rounded-xl border border-[var(--border-subtle)] p-4">
                <p className="text-[9px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                  ATHLETICISM / DEFENSE / EFFICIENCY IQ
                </p>
                <ScoutingRadarChart />
              </section>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={pipeline.some(
                    (entry) => entry.athlete_id === drawerAthlete.id
                  )}
                  onClick={() => void addToShortlist(drawerAthlete)}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--border-subtle)] px-3 py-2.5 text-xs font-bold disabled:text-[var(--text-secondary)]"
                >
                  {pipeline.some(
                    (entry) => entry.athlete_id === drawerAthlete.id
                  )
                    ? "Shortlisted"
                    : "Add to Shortlist"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    openScoutMessages(drawerAthlete);
                    setDrawerAthlete(null);
                  }}
                  className="button-primary inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-xs font-bold"
                >
                  <MessageCircle className="h-4 w-4" />
                  Message Athlete
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}

function SectionHeading({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div>
      <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
        {title}
      </h1>
      <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
        {description}
      </p>
    </div>
  );
}

function FormField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="space-y-1.5 text-xs font-semibold">
      {label}
      {children}
    </label>
  );
}

function EmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="px-6 py-10 text-center">
      <p className="font-display text-sm font-bold">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-xs text-[var(--text-secondary)]">
        {description}
      </p>
    </div>
  );
}
