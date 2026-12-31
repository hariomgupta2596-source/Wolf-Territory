/**
 * Supabase Cloud Sync Configuration (Public Client Publishable Key ONLY).
 * Project: wolf-territory (nftppabihkpqudepfjgc, ap-south-1)
 */
export const SUPABASE_CONFIG = {
  url: "https://nftppabihkpqudepfjgc.supabase.co",
  publishableKey: "sb_publishable_85MlsOIrEezEhVXtEv3cVA_qCFBvEa_",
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
