import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

function client() {
  if (!supabase) throw new Error("Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.");
  return supabase;
}

export async function sendEmailCode(email: string) {
  const { error } = await client().auth.signInWithOtp({
    email,
    options: { shouldCreateUser: true },
  });
  if (error) throw error;
}

export async function verifyEmailCode(email: string, token: string) {
  const { data, error } = await client().auth.verifyOtp({ email, token, type: "email" });
  if (error) throw error;
  return data.user;
}

export async function signInWithGoogle() {
  const { error } = await client().auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${window.location.origin}/auth/callback` },
  });
  if (error) throw error;
}

export async function getSessionUser() {
  const { data, error } = await client().auth.getUser();
  if (error) return null;
  return data.user;
}

export async function getAccessToken() {
  const { data } = await client().auth.getSession();
  return data.session?.access_token ?? null;
}

export async function signOut() {
  const { error } = await client().auth.signOut();
  if (error) throw error;
}
