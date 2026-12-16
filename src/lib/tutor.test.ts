import { afterEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_TUTOR_SETTINGS,
  TUTOR_EVENT,
  TUTOR_KEY,
  getTutorSnapshot,
  parseTutorSettings,
  saveTutorSettings,
} from "./tutor";

class MemoryStorage {
  private values = new Map<string, string>();

  getItem(key: string): string | null {
    return this.values.has(key) ? (this.values.get(key) as string) : null;
  }

  setItem(key: string, value: string): void {
    this.values.set(key, String(value));
  }

  removeItem(key: string): void {
    this.values.delete(key);
  }
}

function installWindow() {
  const sessionStorage = new MemoryStorage();
  const localStorage = new MemoryStorage();
  const events: string[] = [];
  vi.stubGlobal("window", {
    sessionStorage,
    localStorage,
    dispatchEvent: (event: Event) => {
      events.push(event.type);
      return true;
    },
  });
  return { sessionStorage, localStorage, events };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("tutor settings", () => {
  it("returns defaults for malformed input", () => {
    expect(parseTutorSettings("")).toEqual(DEFAULT_TUTOR_SETTINGS);
    expect(parseTutorSettings("nope")).toEqual(DEFAULT_TUTOR_SETTINGS);
  });

  it("merges partial settings with defaults", () => {
    const parsed = parseTutorSettings(
      JSON.stringify({ model: "custom-model", apiKey: "sk-local" })
    );
    expect(parsed.baseUrl).toBe(DEFAULT_TUTOR_SETTINGS.baseUrl);
    expect(parsed.model).toBe("custom-model");
    expect(parsed.apiKey).toBe("sk-local");
  });

  it("is SSR safe when window is unavailable", () => {
    expect(getTutorSnapshot()).toBe("");
    expect(() => saveTutorSettings(DEFAULT_TUTOR_SETTINGS)).not.toThrow();
  });

  it("stores settings in sessionStorage and not localStorage", () => {
    const { sessionStorage, localStorage, events } = installWindow();
    const settings = { ...DEFAULT_TUTOR_SETTINGS, apiKey: "sk-session" };

    saveTutorSettings(settings);

    expect(sessionStorage.getItem(TUTOR_KEY)).toBe(JSON.stringify(settings));
    expect(localStorage.getItem(TUTOR_KEY)).toBeNull();
    expect(events).toContain(TUTOR_EVENT);
    expect(parseTutorSettings(getTutorSnapshot()).apiKey).toBe("sk-session");
  });

  it("migrates a legacy localStorage key once and deletes it", () => {
    const { sessionStorage, localStorage } = installWindow();
    const legacy = JSON.stringify({
      baseUrl: "https://example.test/v1",
      model: "legacy-model",
      apiKey: "sk-legacy",
    });
    localStorage.setItem(TUTOR_KEY, legacy);

    expect(getTutorSnapshot()).toBe(legacy);
    expect(sessionStorage.getItem(TUTOR_KEY)).toBe(legacy);
    expect(localStorage.getItem(TUTOR_KEY)).toBeNull();
  });

  it("prefers existing sessionStorage settings and clears stale legacy data", () => {
    const { sessionStorage, localStorage } = installWindow();
    sessionStorage.setItem(TUTOR_KEY, "session-value");
    localStorage.setItem(TUTOR_KEY, "legacy-value");

    expect(getTutorSnapshot()).toBe("session-value");
    expect(localStorage.getItem(TUTOR_KEY)).toBeNull();
  });

  it("clears a legacy localStorage key when saving settings", () => {
    const { localStorage } = installWindow();
    localStorage.setItem(TUTOR_KEY, "legacy-value");

    saveTutorSettings({ ...DEFAULT_TUTOR_SETTINGS });

    expect(localStorage.getItem(TUTOR_KEY)).toBeNull();
  });
});
