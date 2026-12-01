import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabase = supabaseUrl && supabaseKey
  ? createClient(supabaseUrl, supabaseKey, { auth: { flowType: "pkce", detectSessionInUrl: false } })
  : null;

function client() {
  if (!supabase) throw new Error("Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.");
  return supabase;
}

export async function sendEmailCode(email: string) {
  const { error } = await client().auth.signInWithOtp({
    email: email.trim().toLowerCase(),
    options: { shouldCreateUser: true },
  });
  if (error) throw error;
}

export async function verifyEmailCode(email: string, token: string) {
  const { data, error } = await client().auth.verifyOtp({ email: email.trim().toLowerCase(), token: token.trim(), type: "email" });
  if (error) throw error;
  return data.user;
}

export async function completeOAuthSignIn(code: string) {
  if (!code) throw new Error("OAuth callback did not include an authorization code.");
  const { data, error } = await client().auth.exchangeCodeForSession(code);
  if (error) throw error;
  if (!data.user) throw new Error("OAuth sign-in returned no authenticated user.");
  return data.user;
}

export async function signInWithGoogle() {
  const { error } = await client().auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${window.location.origin}/auth/callback` },
  });
  if (error) throw error;
}

export function subscribeToAuthChanges(onUserChange: (userId: string | null) => void) {
  const { data } = client().auth.onAuthStateChange((_event, session) => {
    onUserChange(session?.user.id ?? null);
  });
  return () => data.subscription.unsubscribe();
}

export async function getAccessToken() {
  const { data, error } = await client().auth.getSession();
  if (error) throw error;
  return data.session?.access_token ?? null;
}

export async function signOut() {
  const { error } = await client().auth.signOut();
  if (error) throw error;
}
