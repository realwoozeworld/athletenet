import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@/lib/database.types";

export function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  let validUrl = "https://placeholder.supabase.co";
  if (url) {
    try {
      const parsedUrl = new URL(url);
      if (parsedUrl.protocol === "https:" || parsedUrl.protocol === "http:") {
        validUrl = parsedUrl.toString();
      }
    } catch {
      // Keep the safe fallback when the configured URL cannot be parsed.
    }
  }
  const validKey = key || "placeholder-anon-key";

  return createBrowserClient<Database>(validUrl, validKey);
}

export const getSupabaseClient = createClient;