"use client";

import { useEffect, useState, type FormEvent } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Check,
  Download,
  Heart,
  LogOut,
  MessageSquare,
  Pause,
  Play,
  Plus,
  Printer,
  QrCode,
  Search,
  Send,
  Share2,
  ShieldCheck,
  X,
} from "lucide-react";
import { ThemeToggle, useTheme } from "@/components/ui/ThemeToggle";
import { ScoutWorkspace } from "@/components/scout/ScoutWorkspace";
import { ScoutingRadarChart } from "@/components/scout/ScoutingRadarChart";
import { normalizeRole, type ProfileRole } from "@/lib/roles";
import type { TryoutRow } from "@/lib/database.types";
import { isMissingSchemaTableError } from "@/lib/supabase-errors";
import { getSupabaseClient } from "@/lib/supabase";

type TabId = "feed" | "network" | "tryouts" | "messages" | "dossier";
type NetworkFilter = "connections" | "managers" | "clubs";

interface PossessionTag {
  time: string;
  seconds: number;
  label: string;
}

interface FeedPost {
  id: string;
  author: string;
  badge: string;
  time: string;
  content: string;
  hasFilmRoom?: boolean;
  likes: number;
  liked: boolean;
  comments: string[];
}

interface NetworkItem {
  id: string;
  name: string;
  role: string;
  category: "connections" | "managers" | "clubs";
  location: string;
  connected: boolean;
  isRequest?: boolean;
}

interface TryoutOpening {
  id: string;
  club: string;
  title: string;
  position: string;
  age: string;
  passport: string;
  date: string;
  size: string;
  status: string;
  applied: boolean;
  createdBy?: string | null;
}

interface ChatMessage {
  id: string;
  sender: "them" | "me";
  text: string;
  time: string;
}

interface Conversation {
  id: string;
  name: string;
  role: string;
  unread: boolean;
  preview: string;
  applicationSent?: boolean;
  messages: ChatMessage[];
}

const FILM_POSSESSIONS: PossessionTag[] = [
  { time: "00:12", seconds: 12, label: "CATCH & SHOOT" },
  { time: "02:01", seconds: 121, label: "TRANSITION FLOATER" },
  { time: "03:45", seconds: 225, label: "PICK & ROLL READ/PASS" },
  { time: "07:08", seconds: 428, label: "DEFENSIVE RIM PROTECTOR" },
];

const TOTAL_FILM_SECONDS = 480;

const INITIAL_POSTS: FeedPost[] = [
  {
    id: "post-1",
    author: "Ridha Botem",
    badge: "@Verified Scout",
    time: "18m",
    content:
      "Marcus Vance — სრული ტაგირებული ვიდეო-ანალიზი EuroLeague-ის სკაუტებისთვის. დააკლიკეთ დროის კოდებს კონკრეტული ეპიზოდის სანახავად.",
    hasFilmRoom: true,
    likes: 38,
    liked: false,
    comments: [
      "ძალიან სწრაფი catch & shoot მექანიკა აქვს.",
      "Pick & Roll-ზე სუსტი მხარის პასი გამორჩეულია.",
    ],
  },
  {
    id: "post-2",
    author: "David Miller",
    badge: "@Senior Scout / EuroLeague",
    time: "2h",
    content:
      "BC Hamburg ეძებს 20–25 წლის Small Forward მოთამაშეს EU პასპორტით. 1-Click Easy Apply გახსნილია ვაკანსიების სექციაში.",
    likes: 64,
    liked: true,
    comments: ["განაცხადი უკვე გავაგზავნე!"],
  },
];

const INITIAL_NETWORK: NetworkItem[] = [
  {
    id: "net-1",
    name: "David Miller",
    role: "Senior Scout (EuroLeague)",
    category: "connections",
    location: "Hamburg, DE",
    connected: false,
    isRequest: true,
  },
  {
    id: "net-2",
    name: "Nimbers — Euro Scout",
    role: "International Scouting Desk",
    category: "connections",
    location: "Munich, DE",
    connected: true,
  },
  {
    id: "net-3",
    name: "Borgi Rowerta",
    role: "Player Manager / FIBA",
    category: "managers",
    location: "Milan, IT",
    connected: false,
  },
  {
    id: "net-4",
    name: "BC Hamburg Tigers",
    role: "Pro B Germany Club",
    category: "clubs",
    location: "Hamburg, DE",
    connected: true,
  },
  {
    id: "net-5",
    name: "Nulah Boatam",
    role: "Athletic Performance Director",
    category: "managers",
    location: "Vilnius, LT",
    connected: false,
  },
];

const INITIAL_TRYOUTS: TryoutOpening[] = [
  {
    id: "try-1",
    club: "BC Hamburg",
    title: "BC Hamburg - EuroLeague Trial",
    position: "Small Forward",
    age: "20-25",
    passport: "EU Passport Required",
    date: "02/05/2026",
    size: "12 MB",
    status: "OPEN",
    applied: false,
  },
  {
    id: "try-2",
    club: "BC Hamburg",
    title: "BC Hamburg - Pro B Guard Combine",
    position: "Combo Guard",
    age: "19-24",
    passport: "Open International",
    date: "14/05/2026",
    size: "10 MB",
    status: "OPEN",
    applied: false,
  },
  {
    id: "try-3",
    club: "Tbilisi Titans",
    title: "Tbilisi Titans - Summer Showcase",
    position: "Wing / Forward",
    age: "18-23",
    passport: "FIBA Cleared",
    date: "22/05/2026",
    size: "15 MB",
    status: "OPEN",
    applied: false,
  },
];

const INITIAL_CONVERSATIONS: Conversation[] = [
  {
    id: "chat-1",
    name: "David Miller",
    role: "Senior Scout",
    unread: true,
    preview: "გამარჯობა, მარკუს! ვნახე შენი Film Room...",
    messages: [
      {
        id: "m1",
        sender: "them",
        text: "გამარჯობა, მარკუს! ვნახე შენი ბოლო Film Room ჩანაწერი — 03:45-ზე Pick & Roll გადაწყვეტილება ძალიან მკაფიოა.",
        time: "12:18",
      },
      {
        id: "m2",
        sender: "me",
        text: "მადლობა, დევიდ! ჩემი განახლებული სკაუტინგ დოსიე უკვე გამოგიგზავნეთ.",
        time: "12:20",
      },
    ],
  },
  {
    id: "chat-2",
    name: "Nimbers - Euro Scout",
    role: "EuroHoops Desk",
    unread: true,
    preview: "გთხოვთ შეამოწმოთ ტრაიუტის თარიღები...",
    messages: [
      {
        id: "m3",
        sender: "them",
        text: "გთხოვთ შეამოწმოთ ივნისის კემპის განრიგი და მოგვწეროთ.",
        time: "10:05",
      },
    ],
  },
  {
    id: "chat-3",
    name: "Borgi Rowerta",
    role: "Club Manager",
    unread: false,
    preview: "PDF დოსიე მიღებულია.",
    messages: [
      {
        id: "m4",
        sender: "them",
        text: "PDF დოსიე მიღებულია, მალე დაგიკავშირდებით.",
        time: "გუშინ",
      },
    ],
  },
  {
    id: "chat-4",
    name: "Nulah Boatam",
    role: "Performance Coach",
    unread: false,
    preview: "ვერტიკალური ნახტომის ტესტი...",
    messages: [
      {
        id: "m5",
        sender: "them",
        text: "შემდეგ კვირაში გავაკეთოთ კომბაინის ტესტირება.",
        time: "2 დღის წინ",
      },
    ],
  },
];

const GAME_BARS = [18, 24, 15, 27, 22, 19, 25, 21];
const hasSupabaseEnv = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

function parseDemoSession(value: string) {
  try {
    const parsed: unknown = JSON.parse(value);
    if (typeof parsed !== "object" || parsed === null) return null;
    const session = parsed as Record<string, unknown>;
    return {
      name:
        typeof session.name === "string" ? session.name : "Marcus Vance",
      email:
        typeof session.email === "string"
          ? session.email
          : "marcus.vance@athletenet.io",
      role: normalizeRole(session.role),
    };
  } catch {
    return null;
  }
}

function mapTryoutToOpening(
  tryout: TryoutRow,
  applied: boolean
): TryoutOpening {
  return {
    id: tryout.id,
    club: tryout.club_name,
    title: `${tryout.club_name} - ${tryout.league} Trial`,
    position: tryout.position_needed,
    age: "Open",
    passport: tryout.passport_req,
    date: tryout.deadline,
    size: "",
    status: "OPEN",
    applied,
    createdBy: tryout.creator_id,
  };
}

export default function MainWorkspacePage() {
  const [role, setRole] = useState<ProfileRole>("athlete");
  const [userId, setUserId] = useState<string | null>(null);
  const [demoMode, setDemoMode] = useState(true);
  const [roleLoaded, setRoleLoaded] = useState(false);
  const [roleError, setRoleError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const loadRole = async () => {
      const demoValue = window.localStorage.getItem(
        "athletenet-demo-session"
      );
      const loadDemoRole = () => {
        if (!demoValue) {
          if (active) {
            setDemoMode(true);
            setRoleLoaded(true);
          }
          return;
        }

        const demoSession = parseDemoSession(demoValue);
        if (!demoSession) {
          if (active) {
            setRoleError("The saved demo session is invalid. Sign out and sign in again.");
            setRoleLoaded(true);
          }
          return;
        }
        if (active) {
          setRole(demoSession.role);
          setDemoMode(true);
          setRoleLoaded(true);
        }
      };

      if (!hasSupabaseEnv) {
        loadDemoRole();
        return;
      }

      try {
        const supabase = getSupabaseClient();
        const {
          data: { session },
          error,
        } = await supabase.auth.getSession();
        if (error) {
          if (active) {
            setRoleError(error.message);
            setRoleLoaded(true);
          }
          return;
        }
        if (!session?.user) {
          loadDemoRole();
          return;
        }
        window.localStorage.removeItem("athletenet-demo-session");

        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", session.user.id)
          .maybeSingle();
        if (profileError) {
          if (active) {
            setRoleError(profileError.message);
            setRoleLoaded(true);
          }
          return;
        }
        if (!profile) {
          if (active) {
            setRoleError("No account profile exists for this session.");
            setRoleLoaded(true);
          }
          return;
        }

        if (active) {
          setUserId(session.user.id);
          setDemoMode(false);
          setRole(normalizeRole(profile.role));
          setRoleLoaded(true);
        }
      } catch (error) {
        if (active) {
          setRoleError(
            error instanceof Error ? error.message : "Unable to load account role."
          );
          setRoleLoaded(true);
        }
      }
    };

    void loadRole();
    return () => {
      active = false;
    };
  }, []);

  if (!roleLoaded) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[var(--bg-primary)] text-sm text-[var(--text-secondary)]">
        Loading workspace...
      </main>
    );
  }

  if (role === "athlete") {
    return (
      <AthleteWorkspacePage
        roleError={roleError}
      />
    );
  }

  return (
    <ScoutWorkspace
      role={role}
      userId={userId}
      demoMode={demoMode}
      roleError={roleError}
    />
  );
}

function AthleteWorkspacePage({
  roleError,
}: {
  roleError: string | null;
}) {
  const router = useRouter();
  const { lang, theme } = useTheme();
  const isKa = lang === "ka";

  const [activeTab, setActiveTab] = useState<TabId>("feed");
  const [searchQuery, setSearchQuery] = useState("");

  // Editable Dossier state
  const [dossierName, setDossierName] = useState("Marcus Vance");
  const [dossierPosition, setDossierPosition] = useState("Small Forward");
  const [dossierClub, setDossierClub] = useState("BC Hamburg Tigers");
  const [dossierStatus, setDossierStatus] = useState("OPEN TO CONTRACT OFFERS");
  const [dossierHeight, setDossierHeight] = useState("205 cm (6'9\")");
  const [dossierWeight, setDossierWeight] = useState("98 kg (216 lbs)");
  const [dossierWingspan, setDossierWingspan] = useState("215 cm (7'1\")");
  const [dossierPassport, setDossierPassport] = useState("EU (Latvia) / USA");
  const [dossierPhoto, setDossierPhoto] = useState("");
  const [dossierStats, setDossierStats] = useState({
    ppg: "21.4",
    rpg: "8.7",
    apg: "3.2",
    spg: "1.8",
    fg: "54.2%",
  });
  const [careerHistory, setCareerHistory] = useState([
    {
      years: "2024–2026",
      team: "BC Hamburg Tigers",
      league: "Pro B Germany",
      stats: "21.4 PPG, 8.7 RPG",
    },
    {
      years: "2023–2024",
      team: "Virginia Tech",
      league: "NCAA D1",
      stats: "14.8 PPG, 6.2 RPG",
    },
  ]);
  const [editDossierOpen, setEditDossierOpen] = useState(false);
  const [extractingStats, setExtractingStats] = useState(false);
  const [extractNotice, setExtractNotice] = useState<string | null>(null);

  const handleExtractStatsFromPhoto = async (
    file: File | undefined | null
  ) => {
    if (!file) return;
    setExtractingStats(true);
    setExtractNotice(null);
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const result = String(reader.result || "");
          resolve(result.includes(",") ? result.split(",")[1] : result);
        };
        reader.onerror = () => reject(new Error("Could not read file."));
        reader.readAsDataURL(file);
      });

      const res = await fetch("/api/extract-stats", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64: base64,
          mimeType: file.type || "image/png",
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        data?: {
          ppg?: string;
          rpg?: string;
          apg?: string;
          spg?: string;
          fg?: string;
          teams?: {
            years?: string;
            team?: string;
            league?: string;
            stats?: string;
          }[];
        };
      };

      if (!res.ok || !json.data) {
        setExtractNotice(
          json.error ??
            (isKa
              ? "სტატისტიკის ამოცნობა ვერ მოხერხდა."
              : "Could not extract stats from image.")
        );
        return;
      }

      setDossierStats((prev) => ({
        ppg: json.data?.ppg ?? prev.ppg,
        rpg: json.data?.rpg ?? prev.rpg,
        apg: json.data?.apg ?? prev.apg,
        spg: json.data?.spg ?? prev.spg,
        fg: json.data?.fg ?? prev.fg,
      }));
      if (Array.isArray(json.data.teams) && json.data.teams.length > 0) {
        setCareerHistory(
          json.data.teams.map((t) => ({
            years: t.years ?? "—",
            team: t.team ?? "Club",
            league: t.league ?? "League",
            stats: t.stats ?? "",
          }))
        );
      }
      setExtractNotice(
        isKa
          ? "სტატისტიკა და გუნდები წარმატებით ამოიწერა ფოტოდან!"
          : "Stats & career history extracted from photo!"
      );
    } catch {
      setExtractNotice(
        isKa
          ? "ფოტოს დამუშავების შეცდომა."
          : "Error processing uploaded image."
      );
    } finally {
      setExtractingStats(false);
    }
  };

  // Feed & Film Room state
  const [posts, setPosts] = useState<FeedPost[]>(INITIAL_POSTS);
  const [composerText, setComposerText] = useState("");
  const [openCommentsId, setOpenCommentsId] = useState<string | null>(null);
  const [commentDraft, setCommentDraft] = useState("");
  const [isPlaying, setIsPlaying] = useState(false);
  const [filmSeconds, setFilmSeconds] = useState(12);
  const [activeTagTime, setActiveTagTime] = useState("00:12");

  // Network state
  const [network, setNetwork] = useState<NetworkItem[]>(INITIAL_NETWORK);
  const [networkFilter, setNetworkFilter] =
    useState<NetworkFilter>("connections");

  // Tryouts state
  const [tryouts, setTryouts] = useState<TryoutOpening[]>(INITIAL_TRYOUTS);

  // Messages state
  const [conversations, setConversations] = useState<Conversation[]>(
    INITIAL_CONVERSATIONS
  );
  const [activeChatId, setActiveChatId] = useState<string>(
    INITIAL_CONVERSATIONS[0].id
  );
  const [chatSearch, setChatSearch] = useState("");
  const [chatInput, setChatInput] = useState("");

  // Dossier 3D Pass & PDF Modal state
  const [passFlipped, setPassFlipped] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [pdfModalOpen, setPdfModalOpen] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [applicationError, setApplicationError] = useState<string | null>(null);
  const [applicationNotice, setApplicationNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!hasSupabaseEnv) return;
    let active = true;
    const loadAthleteData = async () => {
      try {
        const supabase = getSupabaseClient();
        const {
          data: { session },
          error: authError,
        } = await supabase.auth.getSession();
        if (authError) {
          if (active) setApplicationError(authError.message);
          return;
        }
        if (!session?.user) return;
        if (active) setCurrentUserId(session.user.id);

        const [tryoutResult, applicationResult] = await Promise.all([
          supabase
            .from("tryouts")
            .select("*")
            .order("created_at", { ascending: false }),
          supabase
            .from("tryout_applications")
            .select("tryout_id")
            .eq("athlete_id", session.user.id),
        ]);
        if (!active) return;
        const missingTable = [
          tryoutResult.error,
          applicationResult.error,
        ].some((error) => error && isMissingSchemaTableError(error));
        if (missingTable) {
          setCurrentUserId(null);
          setApplicationNotice(
            "Supabase marketplace tables are missing. Using demo data; run supabase/schema.sql in the Supabase SQL Editor to enable live applications."
          );
          return;
        }
        const errors = [
          tryoutResult.error?.message,
          applicationResult.error?.message,
        ].filter((message): message is string => Boolean(message));
        if (errors.length > 0) {
          setApplicationError(errors.join(" | "));
        }
        if (tryoutResult.data) {
          const appliedTryoutIds = new Set(
            applicationResult.data?.map((application) => application.tryout_id) ??
              []
          );
          setTryouts(
            tryoutResult.data.map((tryout) =>
              mapTryoutToOpening(
                tryout,
                appliedTryoutIds.has(tryout.id)
              )
            )
          );
        }
      } catch (error) {
        if (active) {
          setApplicationError(
            error instanceof Error ? error.message : "Unable to load tryouts."
          );
        }
      }
    };

    void loadAthleteData();
    return () => {
      active = false;
    };
  }, []);

  // Playback simulation for Film Room
  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setFilmSeconds((prev) =>
        prev + 1 >= TOTAL_FILM_SECONDS ? 0 : prev + 1
      );
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isPlaying]);

  const formatClock = (sec: number) => {
    const m = Math.floor(sec / 60)
      .toString()
      .padStart(2, "0");
    const s = (sec % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  const handleSignOut = async () => {
    setSignOutError(null);
    if (typeof window !== "undefined") {
      window.localStorage.removeItem("athletenet-demo-session");
    }
    if (hasSupabaseEnv) {
      try {
        const { error } = await getSupabaseClient().auth.signOut();
        if (error) {
          setSignOutError(error.message);
          return;
        }
      } catch (error) {
        setSignOutError(
          error instanceof Error ? error.message : "Unable to sign out."
        );
        return;
      }
    }
    router.push("/");
  };

  const handlePublishPost = (e: FormEvent) => {
    e.preventDefault();
    if (!composerText.trim()) return;
    const next: FeedPost = {
      id: `post-${Date.now()}`,
      author: "Marcus Vance",
      badge: "@Verified Athlete",
      time: isKa ? "ახლახანს" : "Just now",
      content: composerText.trim(),
      likes: 0,
      liked: false,
      comments: [],
    };
    setPosts((prev) => [next, ...prev]);
    setComposerText("");
  };

  const handleToggleLike = (postId: string) => {
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? {
              ...p,
              liked: !p.liked,
              likes: p.liked ? p.likes - 1 : p.likes + 1,
            }
          : p
      )
    );
  };

  const handleAddComment = (e: FormEvent, postId: string) => {
    e.preventDefault();
    if (!commentDraft.trim()) return;
    const text = commentDraft.trim();
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId ? { ...p, comments: [...p.comments, text] } : p
      )
    );
    setCommentDraft("");
  };

  const handleConnectToggle = (id: string) => {
    setNetwork((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, connected: !item.connected, isRequest: false }
          : item
      )
    );
  };

  const handleEasyApply = async (tryoutId: string) => {
    const target = tryouts.find((t) => t.id === tryoutId);
    if (!target || target.applied) return;
    setApplicationError(null);
    setApplicationNotice(null);
    if (currentUserId && hasSupabaseEnv) {
      try {
        const supabase = getSupabaseClient();
        const { error: applicationInsertError } = await supabase
          .from("tryout_applications")
          .insert({
            tryout_id: target.id,
            athlete_id: currentUserId,
            status: "pending",
          });
        if (applicationInsertError) {
          setApplicationError(applicationInsertError.message);
          return;
        }
        if (target.createdBy) {
          const { error: messageInsertError } = await supabase
            .from("messages")
            .insert({
              sender_id: currentUserId,
              receiver_id: target.createdBy,
              content: `${target.title} - application submitted. Athlete dossier attached.`,
            });
          if (messageInsertError) {
            setApplicationError(messageInsertError.message);
          }
        }
      } catch (error) {
        setApplicationError(
          error instanceof Error
            ? error.message
            : "Unable to submit the tryout application."
        );
        return;
      }
    }

    setTryouts((prev) =>
      prev.map((t) => (t.id === tryoutId ? { ...t, applied: true } : t))
    );

    setConversations((prev) =>
      prev.map((c) =>
        c.id === "chat-1"
          ? {
              ...c,
              applicationSent: true,
              unread: false,
              messages: target.applied
                ? c.messages
                : [
                    ...c.messages,
                    {
                      id: `m-${Date.now()}`,
                      sender: "me",
                      text: `${target.title} — განაცხადი და Athlete Dossier გაგზავნილია.`,
                      time: "ახლა",
                    },
                  ],
            }
          : c
      )
    );
    setActiveChatId("chat-1");
    setActiveTab("messages");
  };

  const handleSendMessage = (e: FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    const text = chatInput.trim();
    const targetId = activeChatId;
    setConversations((prev) =>
      prev.map((c) =>
        c.id === targetId
          ? {
              ...c,
              preview: text,
              messages: [
                ...c.messages,
                {
                  id: `msg-${Date.now()}`,
                  sender: "me",
                  text,
                  time: "ახლა",
                },
              ],
            }
          : c
      )
    );
    setChatInput("");

    // Simulated scout reply
    window.setTimeout(() => {
      setConversations((prev) =>
        prev.map((c) =>
          c.id === targetId
            ? {
                ...c,
                messages: [
                  ...c.messages,
                  {
                    id: `msg-reply-${Date.now()}`,
                    sender: "them",
                    text: isKa
                      ? "მიღებულია, მარკუს! ჩვენი სკაუტინგ ჯგუფი დღესვე განიხილავს თქვენს დოსიეს."
                      : "Received, Marcus! Our scouting desk is reviewing your dossier today.",
                    time: "ახლა",
                  },
                ],
              }
            : c
        )
      );
    }, 800);
  };

  const navItems: { id: TabId; labelKa: string; labelEn: string }[] = [
    { id: "feed", labelKa: "მთავარი", labelEn: "Feed" },
    { id: "network", labelKa: "My Network", labelEn: "My Network" },
    { id: "tryouts", labelKa: "ვაკანსიები", labelEn: "Tryouts" },
    { id: "messages", labelKa: "შეტყობინებები", labelEn: "Messages" },
    { id: "dossier", labelKa: "სკაუტინგი", labelEn: "Athlete Dossier" },
  ];

  const activeConversation =
    conversations.find((c) => c.id === activeChatId) ?? conversations[0];

  const filteredConversations = conversations.filter((c) =>
    c.name.toLowerCase().includes(chatSearch.toLowerCase())
  );

  const filteredNetwork = network.filter((n) => {
    const matchesTab = n.category === networkFilter;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      !q ||
      n.name.toLowerCase().includes(q) ||
      n.role.toLowerCase().includes(q);
    return matchesTab && matchesSearch;
  });

  const scoutRequest = network.find((n) => n.isRequest);

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] pb-20 md:pb-0">
      {signOutError && (
        <p
          role="alert"
          className="fixed right-4 top-16 z-50 max-w-sm rounded-xl border border-red-500/30 bg-[var(--bg-surface)] px-4 py-3 text-sm text-red-600"
        >
          {signOutError}
        </p>
      )}
      {roleError && (
        <p
          role="alert"
          className="fixed right-4 top-4 z-50 max-w-sm rounded-xl border border-red-500/30 bg-[var(--bg-surface)] px-4 py-3 text-sm text-red-600"
        >
          {roleError}
        </p>
      )}
      {(applicationError || applicationNotice) && (
        <p
          role={applicationError ? "alert" : "status"}
          className={`fixed right-4 top-28 z-50 max-w-sm rounded-xl border bg-[var(--bg-surface)] px-4 py-3 text-sm ${
            applicationError
              ? "border-red-500/30 text-red-600"
              : "border-[var(--border-subtle)] text-[var(--text-primary)]"
          }`}
        >
          {applicationError ?? applicationNotice}
        </p>
      )}
      {/* Top Sticky Header */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between gap-4 px-4 sm:px-8">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setActiveTab("feed")}
              className="flex items-center"
            >
              <Image
                src={
                  theme === "dark"
                    ? "/athletenet-logo-dark.jpg"
                    : "/athletenet-logo-light.jpg"
                }
                alt="AthleteNet"
                width={112}
                height={63}
                className="h-10 w-auto rounded-md object-contain"
                priority
              />
            </button>

            <div className="relative hidden w-60 sm:block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-secondary)]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={isKa ? "ძიება..." : "Search..."}
                className="w-full rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] py-1.5 pl-8 pr-3 text-xs outline-none focus:border-[var(--accent-strong)]"
              />
            </div>
          </div>

          <div className="flex items-center gap-4">
            <nav className="hidden lg:flex items-center gap-5 text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              <button
                type="button"
                onClick={() => setActiveTab("dossier")}
                className={`rounded-md px-2 py-1 transition hover:text-[var(--text-primary)] ${
                  activeTab === "dossier"
                    ? "bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                    : ""
                }`}
              >
                ATHLETES
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("tryouts")}
                className={`rounded-md px-2 py-1 transition hover:text-[var(--text-primary)] ${
                  activeTab === "tryouts"
                    ? "bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                    : ""
                }`}
              >
                TRYOUTS / OPENINGS
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("feed")}
                className={`rounded-md px-2 py-1 transition hover:text-[var(--text-primary)] ${
                  activeTab === "feed"
                    ? "bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                    : ""
                }`}
              >
                FILM ROOM
              </button>
            </nav>

            <ThemeToggle showLang />

            <button
              type="button"
              onClick={() => setActiveTab("dossier")}
              title="Marcus Vance"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] font-display text-xs font-bold text-[var(--text-primary)]"
            >
              MV
            </button>
          </div>
        </div>
      </header>

      {/* 3-Column Desktop Layout */}
      <div className="mx-auto grid min-h-[calc(100dvh-4rem)] max-w-[1600px] grid-cols-1 md:grid-cols-[228px_minmax(0,1fr)]">
        {/* Left Vertical Sidebar */}
        <aside className="hidden border-r border-[var(--border-subtle)] md:block">
          <div className="sticky top-16 flex h-[calc(100dvh-4rem)] flex-col justify-between px-4 pb-5 pt-6">
            <nav className="space-y-1">
              {navItems.map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`flex w-full items-center rounded-lg px-3 py-3 text-[13px] font-semibold transition ${
                      active
                        ? "bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                        : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <span className="truncate">
                      {isKa ? item.labelKa : item.labelEn}
                    </span>
                  </button>
                );
              })}
            </nav>

            {/* Bottom Mini-Profile & Sign Out */}
            <div className="border-t border-[var(--border-subtle)] pt-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] font-display text-xs font-bold text-[var(--text-primary)]">
                  MV
                </div>
                <div className="min-w-0">
                  <p className="truncate font-display text-xs font-bold">
                    Marcus Vance
                  </p>
                  <p className="truncate text-[10px] text-[var(--text-secondary)]">
                    Small Forward / 205 cm
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] py-1.5 text-[11px] font-semibold text-[var(--text-secondary)] transition hover:text-red-500"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>{isKa ? "გასვლა" : "Sign Out"}</span>
              </button>
            </div>
          </div>
        </aside>

        {/* Main Center / Workspace Area */}
        <main className="min-w-0 px-4 py-6 sm:px-6 lg:px-8">
          {/* VIEW 1: ARENA FEED */}
          {activeTab === "feed" && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="space-y-5 lg:col-span-8">
                {/* Post Composer */}
                <form
                  onSubmit={handlePublishPost}
                  className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
                >
                  <textarea
                    rows={2}
                    value={composerText}
                    onChange={(e) => setComposerText(e.target.value)}
                    placeholder={isKa ? "დაწერე პოსტი..." : "Write a post..."}
                    className="w-full resize-none rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 text-sm outline-none focus:border-[var(--accent-strong)]"
                  />
                  <div className="mt-3 flex justify-end">
                    <button
                      type="submit"
                      className="button-primary rounded-xl px-5 py-2 font-display text-xs font-bold"
                    >
                      {isKa ? "გამოქვეყნება" : "Publish"}
                    </button>
                  </div>
                </form>

                {/* Feed Posts */}
                {posts.map((post) => (
                  <article
                    key={post.id}
                    className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] font-display text-xs font-bold text-[var(--text-primary)]">
                          {post.author
                            .split(" ")
                            .map((w) => w[0])
                            .join("")
                            .slice(0, 2)}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-display text-sm font-bold">
                              {post.author}
                            </span>
                            <span className="text-xs text-[var(--accent-strong)]">
                              {post.badge}
                            </span>
                          </div>
                          <p className="tabular-nums text-[11px] text-[var(--text-secondary)]">
                            {post.time}
                          </p>
                        </div>
                      </div>
                    </div>

                    <p className="mt-3 text-sm leading-relaxed">
                      {post.content}
                    </p>

                    {post.hasFilmRoom && (
                      <div className="mt-4 space-y-2.5">
                        {/* 16:9 Interactive Film Room Player */}
                        <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[#090B10] text-white">
                          <Image
                            src="/court-action.svg"
                            alt="Basketball game film preview"
                            fill
                            sizes="(max-width: 1024px) 100vw, 55vw"
                            className="object-cover"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-[#090B10]/80 via-[#090B10]/10 to-[#090B10]/45" />

                          {/* Overlay Badge */}
                          <div className="absolute left-3 top-3 rounded-md border border-white/10 bg-[#090B10]/85 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[var(--accent)]">
                            FILM ROOM // TAGGED POSSESSIONS
                          </div>

                          {/* Center Play/Pause Button */}
                          <button
                            type="button"
                            onClick={() => setIsPlaying((prev) => !prev)}
                            aria-label="Play or pause Film Room"
                            className="button-primary absolute left-1/2 top-1/2 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full"
                          >
                            {isPlaying ? (
                              <Pause className="h-5 w-5 fill-current" />
                            ) : (
                              <Play className="h-5 w-5 fill-current ml-0.5" />
                            )}
                          </button>

                          {/* Bottom Progress Scrubber */}
                          <div className="absolute bottom-0 left-0 right-0 flex items-center gap-3 bg-[#090B10]/85 px-3 py-2">
                            <span className="tabular-nums text-[11px] font-semibold text-[var(--accent)]">
                              {formatClock(filmSeconds)}
                            </span>
                            <input
                              type="range"
                              min={0}
                              max={TOTAL_FILM_SECONDS}
                              value={filmSeconds}
                              onChange={(e) =>
                                setFilmSeconds(Number(e.target.value))
                              }
                              aria-label="Video progress scrubber"
                              className="h-1 flex-1 cursor-pointer accent-[var(--accent-strong)]"
                            />
                            <span className="tabular-nums text-[11px] text-[#94A3B8]">
                              {formatClock(TOTAL_FILM_SECONDS)}
                            </span>
                          </div>
                        </div>

                        {/* 4-Column Clickable Timecode Cards */}
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                          {FILM_POSSESSIONS.map((tag) => {
                            const isActive = activeTagTime === tag.time;
                            return (
                              <button
                                key={tag.time}
                                type="button"
                                onClick={() => {
                                  setActiveTagTime(tag.time);
                                  setFilmSeconds(tag.seconds);
                                  setIsPlaying(true);
                                }}
                                className={`rounded-xl border p-2.5 text-left transition ${
                                  isActive
                                    ? "border-[var(--accent-strong)] bg-[var(--accent-soft)]"
                                    : "border-[var(--border-subtle)] bg-[var(--bg-subtle)] hover:border-[var(--accent-strong)]"
                                }`}
                              >
                                <p className="tabular-nums font-display text-xs font-extrabold text-[var(--accent-strong)]">
                                  {tag.time}
                                </p>
                                <p className="mt-0.5 truncate text-[10px] font-bold uppercase tracking-wide text-[var(--text-primary)]">
                                  {tag.label}
                                </p>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Engagement Row */}
                    <div className="mt-4 flex items-center gap-5 border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-secondary)]">
                      <button
                        type="button"
                        onClick={() => handleToggleLike(post.id)}
                        className={`inline-flex items-center gap-1.5 font-semibold tabular-nums transition ${
                          post.liked
                            ? "text-[var(--accent-strong)]"
                            : "hover:text-[var(--text-primary)]"
                        }`}
                      >
                        <Heart
                          className={`h-4 w-4 ${post.liked ? "fill-current" : ""}`}
                        />
                        <span>{post.likes}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setOpenCommentsId((prev) =>
                            prev === post.id ? null : post.id
                          )
                        }
                        className="inline-flex items-center gap-1.5 font-semibold tabular-nums hover:text-[var(--text-primary)]"
                      >
                        <MessageSquare className="h-4 w-4" />
                        <span>{post.comments.length}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveTab("dossier")}
                        className="inline-flex items-center gap-1.5 font-semibold hover:text-[var(--text-primary)]"
                      >
                        <Share2 className="h-4 w-4" />
                        <span>{isKa ? "გაზიარება" : "Share"}</span>
                      </button>
                    </div>

                    {openCommentsId === post.id && (
                      <div className="mt-3 space-y-2 border-t border-[var(--border-subtle)] pt-3">
                        {post.comments.map((c, idx) => (
                          <div
                            key={idx}
                            className="rounded-lg bg-[var(--bg-subtle)] px-3 py-2 text-xs"
                          >
                            {c}
                          </div>
                        ))}
                        <form
                          onSubmit={(e) => handleAddComment(e, post.id)}
                          className="flex gap-2"
                        >
                          <input
                            type="text"
                            value={commentDraft}
                            onChange={(e) => setCommentDraft(e.target.value)}
                            placeholder={
                              isKa ? "დაწერე კომენტარი..." : "Add comment..."
                            }
                            className="flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs outline-none focus:border-[var(--accent-strong)]"
                          />
                          <button
                            type="submit"
                            className="button-primary rounded-lg px-3 py-1.5 text-xs font-bold"
                          >
                            {isKa ? "გაგზავნა" : "Post"}
                          </button>
                        </form>
                      </div>
                    )}
                  </article>
                ))}
              </div>

              {/* Right Sidebar: შემოთავაზებები & სარჩევები */}
              <div className="space-y-5 lg:col-span-4">
                <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
                  <h3 className="font-display text-sm font-bold">
                    {isKa ? "შემოთავაზებები" : "Scout Requests"}
                  </h3>
                  <div className="mt-3 space-y-3">
                    {network.slice(0, 2).map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-display text-xs font-bold">
                            {item.name}
                          </p>
                          <p className="truncate text-[11px] text-[var(--text-secondary)]">
                            {item.role}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleConnectToggle(item.id)}
                          className={`shrink-0 rounded-lg px-3 py-1.5 text-[11px] font-bold transition ${
                            item.connected
                              ? "bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-subtle)]"
                              : "button-primary"
                          }`}
                        >
                          {item.connected ? "Connected" : "Accept"}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
                  <h3 className="font-display text-sm font-bold">
                    {isKa ? "სარჩევები" : "Suggested"}
                  </h3>
                  <div className="mt-3 space-y-2.5">
                    {network.slice(2).map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-display text-xs font-bold">
                            {item.name}
                          </p>
                          <p className="truncate text-[11px] text-[var(--text-secondary)]">
                            {item.role}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleConnectToggle(item.id)}
                          aria-label={`Connect with ${item.name}`}
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:border-[var(--accent-strong)]"
                        >
                          {item.connected ? (
                            <Check className="h-3.5 w-3.5 text-[var(--accent-strong)]" />
                          ) : (
                            <Plus className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* VIEW 2: MY NETWORK */}
          {activeTab === "network" && (
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="mt-1 font-display text-2xl font-extrabold">
                    {isKa ? "ჩემი ქსელი" : "My Network"}
                  </h2>
                </div>
                <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                  {network.filter((item) => item.connected).length}{" "}
                  {isKa ? "კავშირი" : "connections"}
                </span>
              </div>
              {scoutRequest && (
                <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:flex-row sm:items-center">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--accent-strong)]">
                      {isKa ? "სკაუტების მოთხოვნები" : "Scout Invitations"}
                    </p>
                    <h3 className="mt-1 font-display text-base font-bold">
                      {scoutRequest.name} / {scoutRequest.role}
                    </h3>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {scoutRequest.location}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleConnectToggle(scoutRequest.id)}
                    className="button-primary rounded-xl px-5 py-2.5 font-display text-xs font-bold"
                  >
                    {scoutRequest.connected ? "Connected" : "Accept"}
                  </button>
                </div>
              )}

              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
                  <h2 className="font-display text-lg font-bold">My Network</h2>
                  <div className="flex gap-1.5 rounded-xl bg-[var(--bg-subtle)] p-1">
                    {(
                      [
                        { id: "connections", ka: "კავშირები", en: "Connections" },
                        { id: "managers", ka: "მენეჯერები", en: "Managers" },
                        { id: "clubs", ka: "კლუბები", en: "Clubs" },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setNetworkFilter(tab.id)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                          networkFilter === tab.id
                            ? "bg-[var(--bg-surface)] text-[var(--text-primary)]"
                            : "text-[var(--text-secondary)]"
                        }`}
                      >
                        {isKa ? tab.ka : tab.en}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[var(--border-subtle)] text-[var(--text-secondary)]">
                        <th className="py-2.5 font-semibold">Name</th>
                        <th className="py-2.5 font-semibold">Role</th>
                        <th className="py-2.5 font-semibold">Location</th>
                        <th className="py-2.5 text-right font-semibold">
                          Status
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      {filteredNetwork.map((row) => (
                        <tr key={row.id}>
                          <td className="py-3 font-display font-bold">
                            {row.name}
                          </td>
                          <td className="py-3 text-[var(--text-secondary)]">
                            {row.role}
                          </td>
                          <td className="py-3 text-[var(--text-secondary)]">
                            {row.location}
                          </td>
                          <td className="py-3 text-right">
                            <button
                              type="button"
                              onClick={() => handleConnectToggle(row.id)}
                              className={`rounded-lg px-3 py-1.5 text-[11px] font-bold ${
                                row.connected
                                  ? "bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
                                  : "button-primary"
                              }`}
                            >
                              {row.connected ? "Connected" : "Connect"}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* VIEW 3: TRYOUTS & OPENINGS */}
          {activeTab === "tryouts" && (
            <div className="space-y-5">
              {/* Featured Club Header */}
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div className="flex items-start gap-4">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] font-display text-sm font-extrabold tracking-tight text-[var(--accent-strong)]">
                      BC
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-display text-xl font-extrabold">
                          BC Hamburg - EuroLeague Trial
                        </h2>
                        <ShieldCheck className="h-4 w-4 text-[var(--accent-strong)]" />
                      </div>
                      <p className="mt-1 text-xs text-[var(--text-secondary)]">
                        Position: Small Forward | Age: 20-25 | EU Passport Required
                      </p>
                      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 tabular-nums text-xs font-bold">
                        <span>5.0K Views</span>
                        <span className="text-[var(--text-secondary)]">
                          18.4K Manager Reach
                        </span>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!tryouts[0] || tryouts[0].applied}
                    onClick={() => {
                      const featuredTryout = tryouts[0];
                      if (featuredTryout) {
                        void handleEasyApply(featuredTryout.id);
                      }
                    }}
                    className="button-primary rounded-xl px-5 py-3 font-display text-xs font-extrabold uppercase tracking-wider disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {tryouts[0]?.applied
                      ? "APPLIED ✓ (OPEN CHAT)"
                      : "1-CLICK EASY APPLY [UNLOCKED]"}
                  </button>
                </div>
              </div>

              {/* Club openings */}
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="font-display text-sm font-bold">
                    {isKa ? "ღია ვაკანსიები" : "Open opportunities"}
                  </h3>
                  <span className="text-xs text-[var(--text-secondary)]">
                    {tryouts.length} {isKa ? "შედეგი" : "results"}
                  </span>
                </div>
                <div className="space-y-3">
                  {tryouts.map((item, index) => (
                    <div
                      key={item.id}
                      className="flex flex-col gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 transition hover:border-[var(--accent)] sm:flex-row sm:items-center"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <div
                          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl font-display text-xs font-extrabold ${
                            index === 0
                              ? "bg-[var(--bg-subtle)] text-[var(--text-primary)]"
                              : index === 1
                                ? "bg-[var(--bg-subtle)] text-[var(--text-primary)]"
                                : "bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                          }`}
                        >
                          {item.club.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-display text-sm font-bold">
                            {item.title}
                          </p>
                          <p className="mt-1 truncate text-xs text-[var(--text-secondary)]">
                            {item.position} / {item.age} / {item.passport}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-4 sm:justify-end">
                        <div className="text-left sm:text-right">
                          <p className="tabular-nums text-xs font-semibold">
                            {item.date}
                          </p>
                          <p className="mt-1 tabular-nums text-[11px] text-[var(--text-secondary)]">
                            Dossier / {item.size}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleEasyApply(item.id)}
                          className={`rounded-lg border px-4 py-2 font-display text-[10px] font-bold uppercase tracking-wider transition ${
                            item.applied
                              ? "border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
                              : "border-[var(--accent-strong)] text-[var(--accent-strong)] hover:bg-[var(--accent-soft)]"
                          }`}
                        >
                          {item.applied ? "APPLIED ✓" : "VIEW APPLY"}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* VIEW 4: DIRECT MESSAGES */}
          {activeTab === "messages" && (
            <div className="grid h-[min(720px,calc(100dvh-7rem))] min-h-[520px] grid-cols-1 overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] sm:grid-cols-12">
              <div className="flex min-h-0 flex-col border-b border-[var(--border-subtle)] sm:col-span-4 sm:border-b-0 sm:border-r">
                <div className="space-y-3 border-b border-[var(--border-subtle)] p-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-lg font-bold">
                      {isKa ? "შეტყობინებები" : "Messages"}
                    </h2>
                    <span className="text-xs text-[var(--text-secondary)]">
                      {conversations.length} chats
                    </span>
                  </div>
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-secondary)]" />
                    <input
                      type="text"
                      value={chatSearch}
                      onChange={(e) => setChatSearch(e.target.value)}
                      placeholder={isKa ? "საუბრის ძებნა..." : "Search chats..."}
                      className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] py-1.5 pl-8 pr-3 text-xs outline-none"
                    />
                  </div>
                </div>
                <div className="min-h-0 flex-1 divide-y divide-[var(--border-subtle)] overflow-y-auto">
                  {filteredConversations.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setActiveChatId(c.id)}
                      className={`flex w-full items-center gap-3 p-3.5 text-left transition ${
                        c.id === activeChatId
                          ? "bg-[var(--accent-soft)]"
                          : "hover:bg-[var(--bg-subtle)]"
                      }`}
                    >
                      <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] font-display text-xs font-bold text-[var(--text-primary)]">
                        {c.name
                          .split(/[\s-]+/)
                          .map((part) => part[0])
                          .join("")
                          .slice(0, 2)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate font-display text-xs font-bold">
                            {c.name}
                          </p>
                          {c.unread && (
                            <span className="shrink-0 rounded-full border border-[var(--border-subtle)] px-2 py-0.5 text-[9px] text-[var(--text-secondary)]">
                              Unread
                            </span>
                          )}
                          <span className="tabular-nums shrink-0 text-[10px] text-[var(--text-secondary)]">
                            {c.messages[c.messages.length - 1]?.time}
                          </span>
                        </div>
                        <p className="truncate text-[11px] text-[var(--text-secondary)]">
                          {c.preview}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex min-h-0 flex-col sm:col-span-8">
                <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3.5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] font-display text-xs font-bold text-[var(--text-primary)]">
                      {activeConversation.name
                        .split(/[\s-]+/)
                        .map((part) => part[0])
                        .join("")
                        .slice(0, 2)}
                    </div>
                    <div>
                      <p className="font-display text-sm font-bold">
                        {activeConversation.name} - {activeConversation.role}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                        {isKa ? "აქტიურია" : "Active now"}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab("dossier")}
                    className="rounded-lg border border-[var(--border-subtle)] px-3 py-1.5 text-[11px] font-semibold text-[var(--text-secondary)] transition hover:border-[var(--accent)] hover:text-[var(--text-primary)]"
                  >
                    {isKa ? "დოსიე" : "Dossier"}
                  </button>
                </div>

                <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
                  {activeConversation.applicationSent && (
                    <div className="mx-auto max-w-sm rounded-xl border border-[var(--border-subtle)] px-6 py-5 text-center">
                      <p className="font-display font-bold text-[var(--text-primary)]">
                        {isKa ? "განაცხადი გაგზავნილია!" : "Application sent!"}
                      </p>
                      <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                        Resume &amp; Athlete Dossier attached
                      </p>
                    </div>
                  )}

                  {activeConversation.messages.map((m) => (
                    <div
                      key={m.id}
                      className={`flex ${
                        m.sender === "me" ? "justify-end" : "justify-start"
                      }`}
                    >
                      <div
                        className={`max-w-[78%] rounded-2xl px-3.5 py-2.5 text-xs ${
                          m.sender === "me"
                            ? "button-primary font-medium"
                            : "bg-[var(--bg-subtle)] text-[var(--text-primary)]"
                        }`}
                      >
                        <p>{m.text}</p>
                        <p className="tabular-nums mt-1 text-[10px] opacity-70">
                          {m.time}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                <form
                  onSubmit={handleSendMessage}
                  className="flex items-center gap-2 border-t border-[var(--border-subtle)] p-3"
                >
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder={
                      isKa ? "მისწერე სკაუტს..." : "Message scout..."
                    }
                    className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2 text-xs outline-none focus:border-[var(--accent-strong)]"
                  />
                  <button
                    type="submit"
                    aria-label="Send message"
                    className="button-primary flex h-9 w-9 items-center justify-center rounded-xl"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* VIEW 5: PRO ATHLETE SCOUTING DOSSIER */}
          {activeTab === "dossier" && (
            <div className="space-y-4">
              {/* Top 3-Column Balanced Grid */}
              <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12">
                {/* Left Column: Portrait, Status, 2x2 Biometrics, Actions */}
                <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 lg:col-span-4">
                  <div className="relative flex h-64 items-end overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-gradient-to-br from-[#182235] via-[#11141D] to-[#090B10] p-5">
                    {dossierPhoto ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={dossierPhoto}
                        alt={dossierName}
                        className="absolute inset-0 h-full w-full object-cover object-top"
                      />
                    ) : (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[radial-gradient(circle_at_top,rgba(124,196,250,0.16),transparent_60%)]"
                      >
                        <span className="font-display text-7xl font-black tracking-tighter text-white/10 select-none">
                          {dossierName
                            .split(" ")
                            .map((w) => w[0])
                            .join("")
                            .slice(0, 2)
                            .toUpperCase()}
                        </span>
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#090B10] via-[#090B10]/35 to-transparent" />
                    <div className="relative z-10 w-full">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-block rounded-md border border-[#7CC4FA]/50 bg-[#7CC4FA]/15 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#7CC4FA]">
                          {dossierStatus}
                        </span>
                        <button
                          type="button"
                          onClick={() => setEditDossierOpen(true)}
                          className="rounded-md border border-white/20 bg-black/40 px-2.5 py-1 text-[10px] font-bold text-white backdrop-blur-sm transition hover:border-[#7CC4FA]"
                        >
                          {isKa ? "რედაქტირება" : "EDIT"}
                        </button>
                      </div>
                      <h2 className="mt-2.5 font-display text-2xl font-extrabold tracking-tight text-white">
                        {dossierName.toUpperCase()}
                      </h2>
                      <p className="text-xs text-[#CBD5E1]">
                        {dossierPosition} · {dossierClub}
                      </p>
                    </div>
                  </div>

                  {/* 2x2 Biometrics Grid */}
                  <div className="mt-4 grid grid-cols-2 gap-2.5">
                    {[
                      { label: "HEIGHT", val: dossierHeight },
                      { label: "WEIGHT", val: dossierWeight },
                      { label: "WINGSPAN", val: dossierWingspan },
                      { label: "PASSPORT", val: dossierPassport },
                    ].map((bio) => (
                      <div
                        key={bio.label}
                        className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3"
                      >
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                          {bio.label}
                        </p>
                        <p className="tabular-nums mt-1 font-display text-xs font-bold text-[var(--text-primary)]">
                          {bio.val}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setActiveTab("messages")}
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] py-2.5 font-display text-xs font-bold uppercase tracking-wider text-[var(--text-primary)] transition hover:border-[var(--accent-strong)]"
                    >
                      CONTACT AGENT
                    </button>
                    <button
                      type="button"
                      onClick={() => setPdfModalOpen(true)}
                      className="button-primary flex w-full items-center justify-center gap-2 rounded-xl py-2.5 font-display text-xs font-extrabold uppercase tracking-wider"
                    >
                      <Download className="h-3.5 w-3.5" />
                      EXPORT SCOUTING DOSSIER (PDF)
                    </button>
                  </div>
                </div>

                {/* Middle Column: Season Telemetry (5-col row) & Radar Chart */}
                <div className="flex flex-col gap-4 lg:col-span-4">
                  <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                      SEASON TELEMETRY (2025/26)
                    </p>
                    <div className="mt-3 grid grid-cols-3 gap-1.5 sm:grid-cols-5">
                      {[
                        { label: "PPG", val: dossierStats.ppg },
                        { label: "RPG", val: dossierStats.rpg },
                        { label: "APG", val: dossierStats.apg },
                        { label: "SPG", val: dossierStats.spg },
                        { label: "FG%", val: dossierStats.fg },
                      ].map((stat) => (
                        <div
                          key={stat.label}
                          className="min-w-0 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-1 py-2.5 text-center"
                        >
                          <p className="tabular-nums whitespace-nowrap font-display text-xs font-extrabold text-[var(--accent-strong)] xl:text-sm">
                            {stat.val}
                          </p>
                          <p className="mt-0.5 text-[10px] font-bold text-[var(--text-secondary)]">
                            {stat.label}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                      ATHLETICISM · DEFENSE EFFICIENCY IQ
                    </p>
                    <div className="mt-2">
                      <ScoutingRadarChart />
                    </div>
                  </div>
                </div>

                {/* Right Column: 3D Athlete Pass & Career Timeline */}
                <div className="flex flex-col gap-4 lg:col-span-4">
                  {/* Interactive 3D Athlete Pass (no overlapping text/QR) */}
                  <div
                    className="perspective-1000 cursor-pointer"
                    onClick={() => setPassFlipped((f) => !f)}
                    onMouseMove={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      const x =
                        ((e.clientY - rect.top) / rect.height - 0.5) * -10;
                      const y =
                        ((e.clientX - rect.left) / rect.width - 0.5) * 10;
                      setTilt({ x, y });
                    }}
                    onMouseLeave={() => setTilt({ x: 0, y: 0 })}
                  >
                    <div
                      className={`preserve-3d relative h-48 w-full transition-transform duration-500 ${
                        passFlipped ? "rotate-y-180" : ""
                      }`}
                      style={
                        !passFlipped
                          ? {
                              transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
                            }
                          : undefined
                      }
                    >
                      {/* Front of Pass */}
                      <div className="backface-hidden absolute inset-0 flex flex-col justify-between rounded-2xl border border-[#7CC4FA]/50 bg-gradient-to-br from-[#E5F3FF] via-[#9DCBF0] to-[#546B96] p-5 text-[#0F172A]">
                        <div className="flex items-center justify-between">
                          <span className="font-display text-xs font-extrabold uppercase tracking-widest text-[#163554]">
                            ATHLETE PASS
                          </span>
                          <ShieldCheck className="h-5 w-5 text-[#163554]" />
                        </div>

                        <div className="flex items-center justify-between gap-4">
                          <div className="flex min-w-0 items-center gap-3">
                            {dossierPhoto ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={dossierPhoto}
                                alt=""
                                className="h-12 w-12 shrink-0 rounded-full border border-white/80 object-cover object-top"
                              />
                            ) : (
                              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-white/80 bg-[#0F172A] font-display text-sm font-extrabold text-white">
                                {dossierName
                                  .split(" ")
                                  .map((w) => w[0])
                                  .join("")
                                  .slice(0, 2)
                                  .toUpperCase()}
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="truncate font-display text-base font-extrabold text-[#0F172A]">
                                {dossierName.toUpperCase()}
                              </p>
                              <p className="tabular-nums text-[10px] font-bold text-[#1E3A5F]">
                                ID: AN-2026-904
                              </p>
                              <p className="text-[10px] font-medium text-[#29425D]">
                                Click card to flip
                              </p>
                            </div>
                          </div>
                          <QrCode className="h-11 w-11 shrink-0 text-[#0F172A]" />
                        </div>
                      </div>

                      {/* Back of Pass */}
                      <div className="backface-hidden rotate-y-180 absolute inset-0 flex flex-col items-center justify-center rounded-2xl border border-[#7CC4FA]/50 bg-gradient-to-br from-[#E5F3FF] to-[#718EBB] p-5 text-center">
                        <QrCode className="h-16 w-16 text-[#0F172A]" />
                        <p className="mt-2 font-display text-xs font-bold text-[#0F172A]">
                          VERIFIED FIBA / EUROLEAGUE DOSSIER
                        </p>
                        <p className="text-[10px] text-[#29425D]">
                          Click to flip back
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Career Timeline & Verification */}
                  <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
                    <div className="flex items-center justify-between">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                        CAREER TIMELINE
                      </p>
                      <button
                        type="button"
                        onClick={() => setEditDossierOpen(true)}
                        className="text-[10px] font-bold text-[var(--accent-strong)] hover:underline"
                      >
                        {isKa ? "+ გუნდის დამატება" : "+ Add Team"}
                      </button>
                    </div>
                    <div className="mt-3 space-y-3 text-xs">
                      {careerHistory.map((item, idx) => (
                        <div
                          key={`${item.team}-${idx}`}
                          className={`border-l-2 pl-3 ${
                            idx === 0
                              ? "border-[var(--accent-strong)]"
                              : "border-[var(--border-subtle)]"
                          }`}
                        >
                          <p className="font-display font-bold text-[var(--text-primary)]">
                            {item.years} · {item.team}
                          </p>
                          <p className="tabular-nums text-[var(--text-secondary)]">
                            {item.league}
                            {item.stats ? ` · ${item.stats}` : ""}
                          </p>
                        </div>
                      ))}
                    </div>

                    <div className="mt-4 border-t border-[var(--border-subtle)] pt-3">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                        VERIFICATION &amp; SCOUT ACTIVITY
                      </p>
                      <p className="mt-1.5 text-xs font-medium text-[var(--accent-strong)]">
                        ✓ Verified by 4 EuroLeague Scouts this week
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Balanced Bottom Row: Game-by-Game Scoring Bar Chart */}
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                      GAME-BY-GAME PERFORMANCE
                    </p>
                    <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                      {isKa ? "ბოლო 8 მატჩის ქულები (PTS)" : "Last 8 Games Scoring (PTS)"}
                    </h3>
                  </div>
                  <span className="tabular-nums rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-bold text-[var(--accent-strong)]">
                    AVG {dossierStats.ppg} PPG
                  </span>
                </div>
                <div className="mt-4 flex h-36 items-end gap-3">
                  {GAME_BARS.map((pts, idx) => (
                    <div
                      key={idx}
                      className="flex h-full flex-1 flex-col items-center justify-end gap-1.5"
                    >
                      <span className="tabular-nums text-[11px] font-bold text-[var(--text-primary)]">
                        {pts}
                      </span>
                      <div className="flex h-full w-full max-w-[44px] items-end overflow-hidden rounded-lg bg-[var(--bg-subtle)] p-0.5">
                        <div
                          className="w-full rounded-md bg-gradient-to-t from-[#2574C7] to-[#6EB9F7] transition-all"
                          style={{ height: `${(pts / 30) * 100}%` }}
                        />
                      </div>
                      <span className="text-[10px] font-semibold text-[var(--text-secondary)]">
                        G{idx + 1}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Extended Shooting Splits & Career Progression Table */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 lg:col-span-5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                    {isKa ? "დამატებითი სტატისტიკა" : "ADVANCED & SHOOTING SPLITS"}
                  </p>
                  <div className="mt-3 grid grid-cols-3 gap-2">
                    {[
                      { label: "3P%", val: "39.8%" },
                      { label: "FT%", val: "84.1%" },
                      { label: "BPG", val: "1.1" },
                      { label: "MPG", val: "31.4" },
                      { label: "EFF", val: "23.6" },
                      { label: "TOV", val: "2.1" },
                    ].map((s) => (
                      <div
                        key={s.label}
                        className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5 text-center"
                      >
                        <p className="tabular-nums font-display text-sm font-extrabold text-[var(--text-primary)]">
                          {s.val}
                        </p>
                        <p className="text-[10px] font-bold text-[var(--text-secondary)]">
                          {s.label}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 lg:col-span-7">
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                      {isKa ? "კარიერული ზრდა და გუნდები" : "CAREER PROGRESSION"}
                    </p>
                    <button
                      type="button"
                      onClick={() => setEditDossierOpen(true)}
                      className="text-[11px] font-bold text-[var(--accent-strong)] hover:underline"
                    >
                      {isKa ? "რედაქტირება" : "Edit"}
                    </button>
                  </div>
                  <div className="mt-3 overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-[var(--border-subtle)] text-[var(--text-secondary)]">
                          <th className="py-2 font-semibold">{isKa ? "წლები" : "Season"}</th>
                          <th className="py-2 font-semibold">{isKa ? "გუნდი" : "Team"}</th>
                          <th className="py-2 font-semibold">{isKa ? "ლიგა" : "League"}</th>
                          <th className="py-2 text-right font-semibold">{isKa ? "სტატისტიკა" : "Stats"}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border-subtle)]">
                        {careerHistory.map((row, idx) => (
                          <tr key={`${row.team}-${idx}`}>
                            <td className="tabular-nums py-2.5 text-[var(--text-secondary)]">
                              {row.years}
                            </td>
                            <td className="py-2.5 font-display font-bold text-[var(--text-primary)]">
                              {row.team}
                            </td>
                            <td className="py-2.5 text-[var(--text-secondary)]">
                              {row.league || "—"}
                            </td>
                            <td className="tabular-nums py-2.5 text-right font-semibold text-[var(--accent-strong)]">
                              {row.stats || "—"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Official Scouting Dossier PDF Modal & Print View */}
      {pdfModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#090B10]/70 p-4">
          <div
            id="scouting-dossier-print"
            className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-[#FFFFFF] p-6 text-[#0F172A]"
          >
            <div className="flex items-start justify-between border-b border-slate-200 pb-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#2574C7]">
                  OFFICIAL SCOUTING DOSSIER
                </p>
                <h2 className="font-display text-2xl font-extrabold">
                  MARCUS VANCE
                </h2>
                <p className="tabular-nums text-xs text-[#64748B]">
                  Small Forward / 205 cm (6&apos;9&quot;) / 98 kg / Wingspan 215
                  cm / EU (Latvia) / USA
                </p>
              </div>
              {dossierPhoto ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={dossierPhoto}
                  alt={dossierName}
                  className="h-16 w-16 rounded-lg border border-slate-200 object-cover object-top"
                />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-lg border border-slate-200 bg-[#0F172A] font-display text-lg font-extrabold text-white">
                  {dossierName
                    .split(" ")
                    .map((w) => w[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase()}
                </div>
              )}
              <button
                type="button"
                onClick={() => setPdfModalOpen(false)}
                aria-label="Close modal"
                className="no-print rounded-lg p-1.5 text-[#64748B] hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-12">
              {/* Telemetry & Game-by-Game Bar Chart */}
              <div className="space-y-4 sm:col-span-7">
                <div className="grid grid-cols-5 gap-2">
                  {[
                    { k: "PPG", v: "21.4" },
                    { k: "RPG", v: "8.7" },
                    { k: "APG", v: "3.2" },
                    { k: "SPG", v: "1.8" },
                    { k: "FG%", v: "54.2%" },
                  ].map((s) => (
                    <div
                      key={s.k}
                      className="rounded-xl border border-slate-200 bg-[#F5F7FA] p-2.5 text-center"
                    >
                      <p className="tabular-nums font-display text-base font-extrabold text-[#2574C7]">
                        {s.v}
                      </p>
                      <p className="text-[10px] font-bold text-[#64748B]">
                        {s.k}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Game-by-Game Points Bar Chart */}
                <div className="rounded-xl border border-slate-200 bg-[#F5F7FA] p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                      LAST 8 GAMES SCORING (PTS)
                    </p>
                    <span className="tabular-nums rounded-full bg-[#E5F3FF] px-2 py-0.5 text-[10px] font-bold text-[#2574C7]">
                      AVG {dossierStats.ppg}
                    </span>
                  </div>
                  <div className="mt-3 flex h-28 items-end gap-2">
                    {GAME_BARS.map((pts, idx) => (
                      <div
                        key={idx}
                        className="flex h-full flex-1 flex-col items-center justify-end gap-1"
                      >
                        <span className="tabular-nums text-[10px] font-bold text-[#0F172A]">
                          {pts}
                        </span>
                        <div className="flex h-full w-full items-end overflow-hidden rounded-md bg-slate-200/70">
                          <div
                            className="w-full rounded-t-md bg-gradient-to-t from-[#2574C7] to-[#6EB9F7]"
                            style={{ height: `${(pts / 30) * 100}%` }}
                          />
                        </div>
                        <span className="text-[9px] font-semibold text-[#64748B]">
                          G{idx + 1}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 p-3.5 text-xs">
                  <p className="font-display font-bold">Career Timeline</p>
                  <div className="mt-1.5 space-y-1 text-[#64748B]">
                    {careerHistory.map((item, idx) => (
                      <p key={`${item.team}-${idx}`}>
                        {item.years}: <strong className="text-[#0F172A]">{item.team}</strong>
                        {item.league ? ` (${item.league})` : ""}
                        {item.stats ? ` — ${item.stats}` : ""}
                      </p>
                    ))}
                  </div>
                </div>
              </div>

              {/* Radar & Verification QR */}
              <div className="flex flex-col justify-between gap-4 sm:col-span-5">
                <div className="rounded-xl border border-slate-200 bg-[#F5F7FA] p-3">
                  <ScoutingRadarChart lightBg />
                </div>

                <div className="flex items-center gap-3 rounded-xl border border-slate-200 p-3">
                  <QrCode className="h-14 w-14 shrink-0 text-[#0F172A]" />
                  <div className="text-[11px]">
                    <p className="font-display font-bold">Verified AthleteNet</p>
                    <p className="text-[#64748B]">
                      Combine ID: AN-2026-904 / Scan for Film Room
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="no-print mt-6 flex justify-end gap-2 border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={() => setPdfModalOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-[#64748B]"
              >
                {isKa ? "დახურვა" : "Close"}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="button-primary inline-flex items-center gap-1.5 rounded-xl px-5 py-2 font-display text-xs font-bold"
              >
                <Printer className="h-3.5 w-3.5" />
                {isKa ? "გადმოწერა (PDF)" : "Download / Print PDF"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Dossier Modal */}
      {editDossierOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#090B10]/70 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 text-[var(--text-primary)]">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <h3 className="font-display text-lg font-extrabold">
                {isKa ? "დოსიეს რედაქტირება" : "Edit Athlete Dossier"}
              </h3>
              <button
                type="button"
                onClick={() => setEditDossierOpen(false)}
                aria-label="Close edit modal"
                className="rounded-lg p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="font-semibold text-[var(--text-secondary)]">
                    Name
                  </span>
                  <input
                    value={dossierName}
                    onChange={(e) => setDossierName(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-sm outline-none"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-[var(--text-secondary)]">
                    Position
                  </span>
                  <input
                    value={dossierPosition}
                    onChange={(e) => setDossierPosition(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-sm outline-none"
                  />
                </label>
              </div>
              <label className="block space-y-1">
                <span className="font-semibold text-[var(--text-secondary)]">
                  Profile Photo URL
                </span>
                <input
                  value={dossierPhoto}
                  onChange={(e) => setDossierPhoto(e.target.value)}
                  placeholder="https://..."
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-sm outline-none"
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="font-semibold text-[var(--text-secondary)]">
                    Height
                  </span>
                  <input
                    value={dossierHeight}
                    onChange={(e) => setDossierHeight(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-sm outline-none"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-[var(--text-secondary)]">
                    Weight
                  </span>
                  <input
                    value={dossierWeight}
                    onChange={(e) => setDossierWeight(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-sm outline-none"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-[var(--text-secondary)]">
                    Wingspan
                  </span>
                  <input
                    value={dossierWingspan}
                    onChange={(e) => setDossierWingspan(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-sm outline-none"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-[var(--text-secondary)]">
                    Passport
                  </span>
                  <input
                    value={dossierPassport}
                    onChange={(e) => setDossierPassport(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-sm outline-none"
                  />
                </label>
              </div>
              <div className="grid grid-cols-5 gap-2 pt-1">
                {(["ppg", "rpg", "apg", "spg", "fg"] as const).map((k) => (
                  <label key={k} className="space-y-1 text-center">
                    <span className="font-bold uppercase text-[var(--text-secondary)]">
                      {k === "fg" ? "FG%" : k}
                    </span>
                    <input
                      value={dossierStats[k]}
                      onChange={(e) =>
                        setDossierStats((prev) => ({
                          ...prev,
                          [k]: e.target.value,
                        }))
                      }
                      className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 py-1.5 text-center text-xs font-bold outline-none"
                    />
                  </label>
                ))}
              </div>

              {/* Automatic Stats Extraction from Photo */}
              <div className="rounded-xl border border-dashed border-[var(--accent-strong)]/50 bg-[var(--accent-soft)] p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-display text-xs font-bold text-[var(--text-primary)]">
                      {isKa
                        ? "ფოტოდან სტატისტიკის ამოწერა (AI)"
                        : "Import Stats from Photo (AI)"}
                    </p>
                    <p className="text-[11px] text-[var(--text-secondary)]">
                      {isKa
                        ? "ატვირთე სქრინშოტი — ავტომატურად შეივსება ქულები და გუნდები"
                        : "Upload a box score or profile screenshot"}
                    </p>
                  </div>
                  <label className="button-primary cursor-pointer rounded-lg px-3 py-1.5 text-[11px] font-bold">
                    {extractingStats
                      ? isKa
                        ? "მუშავდება..."
                        : "Scanning..."
                      : isKa
                        ? "ფოტოს ატვირთვა"
                        : "Upload Photo"}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      disabled={extractingStats}
                      onChange={(e) =>
                        handleExtractStatsFromPhoto(e.target.files?.[0])
                      }
                    />
                  </label>
                </div>
                {extractNotice && (
                  <p className="mt-2 text-[11px] font-medium text-[var(--text-primary)]">
                    {extractNotice}
                  </p>
                )}
              </div>

              {/* Career History Editor */}
              <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                    {isKa ? "კარიერული ზრდა / გუნდები" : "Career History"}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setCareerHistory((prev) => [
                        ...prev,
                        { years: "2022–2023", team: "", league: "", stats: "" },
                      ])
                    }
                    className="font-bold text-[var(--accent-strong)] hover:underline"
                  >
                    {isKa ? "+ დამატება" : "+ Add Team"}
                  </button>
                </div>
                {careerHistory.map((item, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-12 items-center gap-1.5"
                  >
                    <input
                      value={item.years}
                      onChange={(e) =>
                        setCareerHistory((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, years: e.target.value } : row
                          )
                        )
                      }
                      placeholder="2024–2026"
                      className="col-span-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 py-1.5 text-[11px] outline-none"
                    />
                    <input
                      value={item.team}
                      onChange={(e) =>
                        setCareerHistory((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, team: e.target.value } : row
                          )
                        )
                      }
                      placeholder={isKa ? "გუნდი" : "Team"}
                      className="col-span-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 py-1.5 text-[11px] outline-none"
                    />
                    <input
                      value={item.stats}
                      onChange={(e) =>
                        setCareerHistory((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, stats: e.target.value } : row
                          )
                        )
                      }
                      placeholder="PPG / RPG"
                      className="col-span-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 py-1.5 text-[11px] outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setCareerHistory((prev) =>
                          prev.filter((_, i) => i !== idx)
                        )
                      }
                      aria-label="Remove team"
                      className="col-span-1 flex items-center justify-center text-[var(--text-secondary)] hover:text-red-500"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setEditDossierOpen(false)}
                  className="button-primary rounded-xl px-5 py-2 font-display text-xs font-bold"
                >
                  {isKa ? "შენახვა" : "Save"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Bottom Tab Bar (< 768px) */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 grid grid-cols-5 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] md:hidden">
        {navItems.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex items-center justify-center py-2.5 text-[10px] font-semibold ${
                active
                  ? "text-[var(--accent-strong)]"
                  : "text-[var(--text-secondary)]"
              }`}
            >
              <span className="max-w-[64px] truncate">
                {isKa ? item.labelKa : item.labelEn}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
