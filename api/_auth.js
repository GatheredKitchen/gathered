// Confirms the request comes from a signed-in Gathered user.
export const SUPABASE_URL = "https://bjbsprypxrmekottuqdg.supabase.co";
const SUPABASE_KEY = "sb_publishable_I7BGVOOAjXcPlLrLZfdsUw_UeuQIyNm";

export async function getUser(req) {
  const token = (req.headers.authorization || "").replace(/^Bearer /, "");
  if (!token) return null;
  const res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${token}` },
  });
  return res.ok ? res.json() : null;
}
