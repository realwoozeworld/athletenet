import type {
  ApplicationStatus,
  ProfileRow,
  ShortlistStage,
  TryoutRow,
} from "@/lib/database.types";

export interface PipelineEntry {
  id: string;
  athlete_id: string;
  stage: ShortlistStage;
  private_note: string;
  created_at: string;
}

export interface RecruiterApplicant {
  id: string;
  tryout_id: string;
  athlete_id: string;
  status: ApplicationStatus;
  created_at: string;
  match_percent: number;
}

export interface RecruiterMessage {
  id: string;
  sender_id: string;
  receiver_id: string;
  body: string;
  created_at: string;
}

const createdAt = "2026-06-15T12:00:00.000Z";

export const DEMO_PROSPECTS: ProfileRow[] = [
  {
    id: "demo-athlete-01",
    email: "marcus.vance@example.test",
    full_name: "Marcus Vance",
    role: "athlete",
    position: "SF",
    height_cm: 205,
    weight_kg: 98,
    wingspan_cm: 215,
    passport: "EU (Latvia) / USA",
    status: "OPEN TO CONTRACT OFFERS",
    team: "BC Hamburg Tigers",
    country: "Latvia",
    is_verified: true,
    ppg: 21.4,
    rpg: 8.7,
    apg: 3.2,
    spg: 1.8,
    fg_pct: 54.2,
    created_at: createdAt,
  },
  {
    id: "demo-athlete-02",
    email: "luka.petrovic@example.test",
    full_name: "Luka Petrovic",
    role: "athlete",
    position: "PG",
    height_cm: 188,
    weight_kg: 84,
    wingspan_cm: 196,
    passport: "EU / FIBA",
    status: "OPEN TO CONTRACT OFFERS",
    team: "KK Mega Basket",
    country: "Serbia",
    is_verified: true,
    ppg: 18.6,
    rpg: 3.9,
    apg: 7.4,
    spg: 1.6,
    fg_pct: 48.8,
    created_at: createdAt,
  },
  {
    id: "demo-athlete-03",
    email: "giorgi.beridze@example.test",
    full_name: "Giorgi Beridze",
    role: "athlete",
    position: "SG",
    height_cm: 193,
    weight_kg: 89,
    wingspan_cm: 202,
    passport: "Georgia / FIBA",
    status: "OPEN TO CONTRACT OFFERS",
    team: "Tbilisi Titans",
    country: "Georgia",
    is_verified: true,
    ppg: 16.8,
    rpg: 4.5,
    apg: 4.1,
    spg: 2.0,
    fg_pct: 46.7,
    created_at: createdAt,
  },
  {
    id: "demo-athlete-04",
    email: "matej.kovac@example.test",
    full_name: "Matej Kovac",
    role: "athlete",
    position: "PF",
    height_cm: 207,
    weight_kg: 103,
    wingspan_cm: 218,
    passport: "EU / FIBA",
    status: "UNDER CONTRACT",
    team: "Cedevita Olimpija",
    country: "Slovenia",
    is_verified: true,
    ppg: 14.2,
    rpg: 9.1,
    apg: 2.7,
    spg: 1.1,
    fg_pct: 58.4,
    created_at: createdAt,
  },
  {
    id: "demo-athlete-05",
    email: "darius-okafor@example.test",
    full_name: "Darius Okafor",
    role: "athlete",
    position: "C",
    height_cm: 214,
    weight_kg: 112,
    wingspan_cm: 229,
    passport: "USA / FIBA",
    status: "OPEN TO CONTRACT OFFERS",
    team: "Rostock Seawolves",
    country: "USA",
    is_verified: true,
    ppg: 12.9,
    rpg: 10.4,
    apg: 1.8,
    spg: 0.9,
    fg_pct: 63.1,
    created_at: createdAt,
  },
  {
    id: "demo-athlete-06",
    email: "tomas-novak@example.test",
    full_name: "Tomas Novak",
    role: "athlete",
    position: "SF",
    height_cm: 201,
    weight_kg: 94,
    wingspan_cm: 210,
    passport: "EU / FIBA",
    status: "OPEN TO CONTRACT OFFERS",
    team: "ERA Nymburk",
    country: "Czechia",
    is_verified: false,
    ppg: 17.1,
    rpg: 6.2,
    apg: 3.5,
    spg: 1.4,
    fg_pct: 51.2,
    created_at: createdAt,
  },
  {
    id: "demo-athlete-07",
    email: "nikola-milosevic@example.test",
    full_name: "Nikola Milosevic",
    role: "athlete",
    position: "SG",
    height_cm: 196,
    weight_kg: 91,
    wingspan_cm: 205,
    passport: "EU / FIBA",
    status: "UNDER CONTRACT",
    team: "BC Vienna",
    country: "Austria",
    is_verified: true,
    ppg: 15.7,
    rpg: 4.2,
    apg: 3.8,
    spg: 1.3,
    fg_pct: 49.6,
    created_at: createdAt,
  },
  {
    id: "demo-athlete-08",
    email: "alexei-sokolov@example.test",
    full_name: "Alexei Sokolov",
    role: "athlete",
    position: "PF",
    height_cm: 209,
    weight_kg: 101,
    wingspan_cm: 221,
    passport: "EU / FIBA",
    status: "OPEN TO CONTRACT OFFERS",
    team: "BC Kalev/Cramo",
    country: "Estonia",
    is_verified: true,
    ppg: 13.6,
    rpg: 8.3,
    apg: 2.1,
    spg: 1.0,
    fg_pct: 55.8,
    created_at: createdAt,
  },
];

export const DEMO_TRYOUTS: TryoutRow[] = [
  {
    id: "demo-tryout-01",
    creator_id: null,
    club_name: "BC Hamburg",
    league: "Pro B Germany",
    location: "Hamburg, Germany",
    position_needed: "SF",
    passport_req: "EU Passport Required",
    deadline: "2026-07-12",
    salary_tier: "Professional",
    created_at: createdAt,
  },
  {
    id: "demo-tryout-02",
    creator_id: null,
    club_name: "Tbilisi Titans",
    league: "Superliga",
    location: "Tbilisi, Georgia",
    position_needed: "PG / SG",
    passport_req: "FIBA Cleared",
    deadline: "2026-07-20",
    salary_tier: "Development",
    created_at: createdAt,
  },
];

export const DEMO_PIPELINE: PipelineEntry[] = [
  {
    id: "demo-shortlist-01",
    athlete_id: "demo-athlete-02",
    stage: "watching",
    private_note: "Quick first step; review transition possessions.",
    created_at: createdAt,
  },
  {
    id: "demo-shortlist-02",
    athlete_id: "demo-athlete-03",
    stage: "reviewed",
    private_note: "Strong point-of-attack defender, reliable catch-and-shoot.",
    created_at: createdAt,
  },
  {
    id: "demo-shortlist-03",
    athlete_id: "demo-athlete-05",
    stage: "invited",
    private_note: "Strong weakside rim protector, good lateral speed.",
    created_at: createdAt,
  },
];

export const DEMO_APPLICANTS: RecruiterApplicant[] = [
  {
    id: "demo-application-01",
    tryout_id: "demo-tryout-01",
    athlete_id: "demo-athlete-01",
    status: "pending",
    created_at: createdAt,
    match_percent: 96,
  },
  {
    id: "demo-application-02",
    tryout_id: "demo-tryout-01",
    athlete_id: "demo-athlete-06",
    status: "pending",
    created_at: createdAt,
    match_percent: 88,
  },
  {
    id: "demo-application-03",
    tryout_id: "demo-tryout-02",
    athlete_id: "demo-athlete-03",
    status: "invited",
    created_at: createdAt,
    match_percent: 91,
  },
];

export const DEMO_MESSAGES: RecruiterMessage[] = [
  {
    id: "demo-message-01",
    sender_id: "demo-athlete-01",
    receiver_id: "demo-recruiter",
    body: "Thanks for reviewing my latest game film. I am available for a July trial.",
    created_at: createdAt,
  },
  {
    id: "demo-message-02",
    sender_id: "demo-recruiter",
    receiver_id: "demo-athlete-01",
    body: "Your defensive clips stood out. I will follow up with the trial schedule.",
    created_at: createdAt,
  },
];
