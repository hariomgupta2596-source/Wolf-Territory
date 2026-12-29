/**
 * Supabase Cloud Sync Configuration (Public Client Publishable / Anon Key ONLY).
 * Never put your service_role / secret key in frontend code.
 *
 * Fill in your Supabase Project URL and Publishable Key below (or configure via
 * the in-app Cloud Setup cog inside the Login screen to store/test on this device).
 */
export const SUPABASE_CONFIG = {
  url: "", // e.g. "https://your-project-ref.supabase.co"
  publishableKey: "", // e.g. "sb_publishable_..." or legacy anon key
};

const CUSTOM_CFG_KEY = "wolf_territory_supabase_cfg_v1";

export function getEffectiveSupabaseConfig(storage = typeof window !== "undefined" ? window.localStorage : null) {
  let url = (SUPABASE_CONFIG.url || "").trim();
  let key = (SUPABASE_CONFIG.publishableKey || "").trim();

  if ((!url || !key) && storage) {
    try {
      const saved = JSON.parse(storage.getItem(CUSTOM_CFG_KEY) || "null");
      if (saved?.url && saved?.publishableKey) {
        url = String(saved.url).trim();
        key = String(saved.publishableKey).trim();
      }
    } catch {
      // Ignore malformed stored config
    }
  }

  return {
    configured: Boolean(url && key),
    url,
    publishableKey: key,
  };
}

export function saveCustomSupabaseConfig(url, publishableKey, storage = typeof window !== "undefined" ? window.localStorage : null) {
  if (!storage) return;
  const cleanUrl = String(url || "").trim().replace(/\/+$/, "");
  const cleanKey = String(publishableKey || "").trim();
  if (!cleanUrl || !cleanKey) {
    storage.removeItem(CUSTOM_CFG_KEY);
    return;
  }
  storage.setItem(CUSTOM_CFG_KEY, JSON.stringify({ url: cleanUrl, publishableKey: cleanKey }));
}
