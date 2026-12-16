export interface TutorSettings {
  baseUrl: string;
  model: string;
  apiKey: string;
}

export const TUTOR_KEY = "cscosmos:tutor:v1";
export const TUTOR_EVENT = "cscosmos:tutor-updated";

export const DEFAULT_TUTOR_SETTINGS: TutorSettings = {
  baseUrl: "https://api.openai.com/v1",
  model: "gpt-4o-mini",
  apiKey: "",
};

export function parseTutorSettings(raw: string): TutorSettings {
  try {
    const parsed = JSON.parse(raw) as Partial<TutorSettings>;
    return {
      baseUrl: parsed.baseUrl || DEFAULT_TUTOR_SETTINGS.baseUrl,
      model: parsed.model || DEFAULT_TUTOR_SETTINGS.model,
      apiKey: parsed.apiKey || "",
    };
  } catch {
    return DEFAULT_TUTOR_SETTINGS;
  }
}

export function getTutorSnapshot(): string {
  if (typeof window === "undefined") return "";

  try {
    const current = window.sessionStorage.getItem(TUTOR_KEY);
    if (current !== null) {
      // Remove any stale persistent copy from older builds.
      try {
        window.localStorage.removeItem(TUTOR_KEY);
      } catch {
        // Legacy cleanup is best-effort.
      }
      return current;
    }
  } catch {
    // sessionStorage can be unavailable; fall through to legacy migration.
  }

  try {
    const legacy = window.localStorage.getItem(TUTOR_KEY);
    if (legacy === null) return "";

    let migrated = false;
    try {
      window.sessionStorage.setItem(TUTOR_KEY, legacy);
      migrated = true;
    } catch {
      // If sessionStorage cannot be written, keep the legacy entry intact.
    }
    if (migrated) {
      try {
        window.localStorage.removeItem(TUTOR_KEY);
      } catch {
        // Legacy cleanup is best-effort.
      }
    }
    return legacy;
  } catch {
    return "";
  }
}

export function subscribeTutor(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", callback);
  window.addEventListener(TUTOR_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(TUTOR_EVENT, callback);
  };
}

export function saveTutorSettings(settings: TutorSettings): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(TUTOR_KEY, JSON.stringify(settings));
    try {
      window.localStorage.removeItem(TUTOR_KEY);
    } catch {
      // Legacy cleanup is best-effort.
    }
    window.dispatchEvent(new Event(TUTOR_EVENT));
  } catch {
    // Storage can be unavailable; the current session still works.
  }
}
