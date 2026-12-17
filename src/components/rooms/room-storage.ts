import {
  RECENT_ROOMS_STORAGE_KEY,
  memberIdentityStorageKey,
  normalizeRoomCode,
  parseMemberIdentity,
  parseRecentRooms,
  serializeMemberIdentity,
  serializeRecentRooms,
  upsertRecentRoom,
  type MemberIdentity,
  type RecentRoom,
  type RecentRoomInput,
} from "@/lib/study-rooms";

function getLocalStorage(): Storage | null {
  try {
    if (typeof window === "undefined") return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

export function loadRecentRooms(): RecentRoom[] {
  const storage = getLocalStorage();
  if (!storage) return [];
  try {
    return parseRecentRooms(storage.getItem(RECENT_ROOMS_STORAGE_KEY));
  } catch {
    return [];
  }
}

export function saveRecentRooms(rooms: readonly RecentRoom[]): void {
  const storage = getLocalStorage();
  if (!storage) return;
  try {
    storage.setItem(RECENT_ROOMS_STORAGE_KEY, serializeRecentRooms(rooms));
  } catch {
    // Storage may be unavailable (private mode or quota); the room still works.
  }
}

export function recordRecentRoom(input: RecentRoomInput): RecentRoom[] {
  const current = loadRecentRooms();
  const next = upsertRecentRoom(current, input);
  saveRecentRooms(next);
  return next;
}

export function removeStoredRecentRoom(code: string): RecentRoom[] {
  const normalized = normalizeRoomCode(code) ?? code.trim().toUpperCase();
  const next = loadRecentRooms().filter((room) => room.code !== normalized);
  saveRecentRooms(next);
  return next;
}

export function clearStoredHostAccess(code: string): void {
  const normalized = normalizeRoomCode(code);
  if (!normalized) return;
  const rooms = loadRecentRooms();
  const next = rooms.map((room) => {
    if (room.code !== normalized) return room;
    const copy: RecentRoom = { ...room, isHost: false };
    delete copy.hostToken;
    return copy;
  });
  saveRecentRooms(next);
}

export function loadMemberIdentity(code: string): MemberIdentity | null {
  const storage = getLocalStorage();
  if (!storage) return null;
  try {
    return parseMemberIdentity(storage.getItem(memberIdentityStorageKey(code)));
  } catch {
    return null;
  }
}

export function saveMemberIdentity(code: string, identity: MemberIdentity): void {
  const storage = getLocalStorage();
  if (!storage) return;
  try {
    storage.setItem(memberIdentityStorageKey(code), serializeMemberIdentity(identity));
  } catch {
    // Identity stays in React state for this tab even if storage is blocked.
  }
}

export function clearMemberIdentity(code: string): void {
  const storage = getLocalStorage();
  if (!storage) return;
  try {
    storage.removeItem(memberIdentityStorageKey(code));
  } catch {
    // Ignore storage access errors.
  }
}

/** RFC 4122 v4 id using Web Crypto when available, with an in-memory fallback. */
export function createMemberId(): string {
  const cryptoApi = typeof globalThis !== "undefined" ? globalThis.crypto : undefined;
  if (cryptoApi && typeof cryptoApi.randomUUID === "function") {
    return cryptoApi.randomUUID();
  }
  const bytes = new Uint8Array(16);
  if (cryptoApi && typeof cryptoApi.getRandomValues === "function") {
    cryptoApi.getRandomValues(bytes);
  } else {
    for (let index = 0; index < bytes.length; index += 1) {
      bytes[index] = Math.floor(Math.random() * 256);
    }
  }
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x40;
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
