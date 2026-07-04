/* ============================================================
   PASTE YOUR OWN SUPABASE KEYS HERE.
   Get them from: Supabase dashboard → your project → Settings (gear icon)
   → API → copy "Project URL" and the "anon public" key.
   Full step-by-step instructions are in README.md
   ============================================================ */

const SUPABASE_URL = "https://zcnrcwglqighxljegsyj.supabase.co";    // e.g. https://abcdefgh.supabase.co
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpjbnJjd2dscWlnaHhsamVnc3lqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODMxNDcwNDYsImV4cCI6MjA5ODcyMzA0Nn0.zKG1wEsHkd1swchJt6EPmY0koGHc_c2jwHRrxW8XUgk";

const sb = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

/* Secret signup codes — change these before you publish the project.
   Anyone who enters HOST code becomes an event host (full control).
   Anyone who enters MOD code becomes a moderator (can run rounds/results).
   Leave the code field empty at signup to join as a normal participant. */
const SIGNUP_CODES = {
  HOST: "EVENTO-HOST-2026",
  MODERATOR: "EVENTO-MOD-2026"
};
