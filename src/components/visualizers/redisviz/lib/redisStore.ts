// In-memory Redis subset: a pure command engine over a Map-based store.
// No eval / new Function — commands are tokenized and dispatched explicitly.
// Time is injected (`now`, milliseconds) so TTL behaviour is deterministic in tests.

export type RedisValue =
  | { type: 'string'; value: string }
  | { type: 'hash'; value: Map<string, string> }
  | { type: 'list'; value: string[] }
  | { type: 'set'; value: Set<string> }
  | { type: 'zset'; value: Map<string, number> };

export interface RedisEntry {
  value: RedisValue;
  /** Epoch ms at which the key expires, or null for a persistent key. */
  expiresAt: number | null;
}

export type RedisStoreState = ReadonlyMap<string, RedisEntry>;

export interface CommandResult {
  /** Reply lines already formatted in redis-cli style. */
  lines: string[];
  isError: boolean;
  touchedKey: string | null;
  /** Fields/members affected by the command, for visual highlighting. */
  touchedMembers: string[];
}

export interface KeyInfo {
  key: string;
  type: RedisValue['type'];
  expiresAt: number | null;
}

const WRONGTYPE = '(error) WRONGTYPE Operation against a key holding the wrong kind of value';
const NOT_INTEGER = '(error) ERR value is not an integer or out of range';
const NOT_FLOAT = '(error) ERR value is not a valid float';
const SYNTAX_ERROR = '(error) ERR syntax error';

function ok(lines: string[], touchedKey: string | null = null, touchedMembers: string[] = []): CommandResult {
  return { lines, isError: false, touchedKey, touchedMembers };
}
function err(message: string, touchedKey: string | null = null): CommandResult {
  return { lines: [message], isError: true, touchedKey, touchedMembers: [] };
}
function intReply(n: number, touchedKey: string | null = null, touchedMembers: string[] = []): CommandResult {
  return ok([`(integer) ${n}`], touchedKey, touchedMembers);
}
function bulkReply(v: string | null, touchedKey: string | null = null, touchedMembers: string[] = []): CommandResult {
  return ok([v === null ? '(nil)' : JSON.stringify(v)], touchedKey, touchedMembers);
}
function arityError(cmd: string): CommandResult {
  return err(`(error) ERR wrong number of arguments for '${cmd.toLowerCase()}' command`);
}

export function parseCommandLine(input: string): string[] | null {
  const tokens: string[] = [];
  let current = '';
  let inToken = false;
  let i = 0;
  const push = () => {
    if (inToken) tokens.push(current);
    current = '';
    inToken = false;
  };
  while (i < input.length) {
    const ch = input[i];
    if (ch === ' ' || ch === '\t') {
      push();
      i += 1;
      continue;
    }
    if (ch === '"' || ch === "'") {
      const quote = ch;
      inToken = true;
      i += 1;
      let closed = false;
      while (i < input.length) {
        const c = input[i];
        if (quote === '"' && c === '\\' && i + 1 < input.length) {
          const next = input[i + 1];
          if (next === 'n') current += '\n';
          else if (next === 't') current += '\t';
          else if (next === 'r') current += '\r';
          else current += next;
          i += 2;
          continue;
        }
        if (c === quote) {
          closed = true;
          i += 1;
          break;
        }
        current += c;
        i += 1;
      }
      if (!closed) return null;
      continue;
    }
    inToken = true;
    current += ch;
    i += 1;
  }
  push();
  return tokens;
}

function cloneEntry(entry: RedisEntry): RedisEntry {
  const v = entry.value;
  switch (v.type) {
    case 'hash':
      return { expiresAt: entry.expiresAt, value: { type: 'hash', value: new Map(v.value) } };
    case 'list':
      return { expiresAt: entry.expiresAt, value: { type: 'list', value: [...v.value] } };
    case 'set':
      return { expiresAt: entry.expiresAt, value: { type: 'set', value: new Set(v.value) } };
    case 'zset':
      return { expiresAt: entry.expiresAt, value: { type: 'zset', value: new Map(v.value) } };
    default:
      return { expiresAt: entry.expiresAt, value: { type: 'string', value: v.value } };
  }
}

function purgeExpired(state: Map<string, RedisEntry>, now: number): Map<string, RedisEntry> {
  const next = new Map(state);
  for (const [key, entry] of next) {
    if (entry.expiresAt !== null && entry.expiresAt <= now) next.delete(key);
  }
  return next;
}

/** Read a live entry (expired keys read as missing), for UI/problems. */
export function getLiveEntry(state: RedisStoreState, key: string, now: number): RedisEntry | undefined {
  const entry = state.get(key);
  if (!entry) return undefined;
  if (entry.expiresAt !== null && entry.expiresAt <= now) return undefined;
  return entry;
}

export function listKeys(state: RedisStoreState, now: number): KeyInfo[] {
  const out: KeyInfo[] = [];
  for (const [key, entry] of state) {
    if (entry.expiresAt !== null && entry.expiresAt <= now) continue;
    out.push({ key, type: entry.value.type, expiresAt: entry.expiresAt });
  }
  out.sort((a, b) => a.key.localeCompare(b.key));
  return out;
}

function globToRegExp(pattern: string): RegExp {
  let re = '^';
  for (let i = 0; i < pattern.length; i += 1) {
    const ch = pattern[i];
    if (ch === '*') re += '.*';
    else if (ch === '?') re += '.';
    else if (ch === '[') {
      let j = i + 1;
      while (j < pattern.length && pattern[j] !== ']') j += 1;
      if (j >= pattern.length) re += '\\[';
      else {
        let inner = pattern.slice(i + 1, j);
        if (inner.startsWith('^')) inner = `^${inner.slice(1)}`;
        re += `[${inner.replace(/\\/g, '\\\\')}]`;
        i = j;
      }
    } else {
      re += ch.replace(/[.+^${}()|\\]/g, '\\$&');
    }
  }
  re += '$';
  return new RegExp(re);
}

function parseInteger(raw: string): number | null {
  if (!/^-?\d+$/.test(raw.trim())) return null;
  const n = Number(raw);
  return Number.isSafeInteger(n) ? n : null;
}

function parseFloatStrict(raw: string): number | null {
  if (raw.trim() === '') return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

function formatScore(n: number): string {
  return Number.isInteger(n) ? String(n) : String(parseFloat(n.toFixed(10)));
}

function typeOf(entry: RedisEntry | undefined): string {
  return entry ? entry.value.type : 'none';
}

export function encodingOf(entry: RedisEntry): string {
  const v = entry.value;
  switch (v.type) {
    case 'string': {
      if (/^-?\d+$/.test(v.value)) return 'int';
      return v.value.length <= 44 ? 'embstr' : 'raw';
    }
    case 'hash': {
      const small =
        v.value.size <= 128 && [...v.value.values()].every((x) => x.length <= 64);
      return small ? 'listpack' : 'hashtable';
    }
    case 'set': {
      const allInt = [...v.value].every((m) => /^-?\d+$/.test(m));
      return allInt && v.value.size <= 512 ? 'intset' : 'hashtable';
    }
    case 'list':
      return 'quicklist';
    case 'zset': {
      const small =
        v.value.size <= 128 && [...v.value.keys()].every((m) => m.length <= 64);
      return small ? 'listpack' : 'skiplist';
    }
  }
}

/** CRC16/XMODEM (poly 0x1021, init 0) — the Redis Cluster slot hash. */
function crc16(data: string): number {
  let crc = 0;
  for (let i = 0; i < data.length; i += 1) {
    crc ^= data.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc;
}

export function clusterSlot(key: string): number {
  const open = key.indexOf('{');
  const close = key.indexOf('}', open + 1);
  const toHash = open !== -1 && close > open + 1 ? key.slice(open + 1, close) : key;
  return crc16(toHash) % 16384;
}

/** Editable view over the cloned map for one command execution. */
class Tx {
  readonly state: Map<string, RedisEntry>;
  readonly now: number;
  constructor(state: RedisStoreState, now: number) {
    this.state = purgeExpired(new Map(state), now);
    this.now = now;
  }
  get(key: string): RedisEntry | undefined {
    return this.state.get(key);
  }
  /** Returns a cloned mutable entry for writing; creates it via `make` when absent. */
  write(key: string, make: () => RedisEntry): RedisEntry {
    const existing = this.state.get(key);
    if (existing) {
      const cloned = cloneEntry(existing);
      this.state.set(key, cloned);
      return cloned;
    }
    const created = make();
    this.state.set(key, created);
    return created;
  }
  set(key: string, entry: RedisEntry) {
    this.state.set(key, entry);
  }
  delete(key: string) {
    this.state.delete(key);
  }
}

const asString = (e: RedisEntry) => (e.value.type === 'string' ? e.value : null);
const asHash = (e: RedisEntry): Map<string, string> | null =>
  e.value.type === 'hash' ? e.value.value : null;
const asList = (e: RedisEntry): string[] | null =>
  e.value.type === 'list' ? e.value.value : null;
const asSet = (e: RedisEntry): Set<string> | null =>
  e.value.type === 'set' ? e.value.value : null;
const asZset = (e: RedisEntry): Map<string, number> | null =>
  e.value.type === 'zset' ? e.value.value : null;

function normalizeRange(len: number, startRaw: string, stopRaw: string): [number, number] | null {
  const start = parseInteger(startRaw);
  const stop = parseInteger(stopRaw);
  if (start === null || stop === null) return null;
  let s = start < 0 ? len + start : start;
  let e = stop < 0 ? len + stop : stop;
  s = Math.max(0, s);
  e = Math.min(len - 1, e);
  return [s, e];
}

function arrayReply(items: string[], touchedKey: string | null, touchedMembers: string[] = []): CommandResult {
  if (items.length === 0) return ok(['(empty array)'], touchedKey, touchedMembers);
  return ok(items.map((item, idx) => `${idx + 1}) ${JSON.stringify(item)}`), touchedKey, touchedMembers);
}

interface ExecOutcome {
  state: Map<string, RedisEntry>;
  result: CommandResult;
}

export function executeCommand(state: RedisStoreState, rawInput: string, now: number): ExecOutcome {
  const input = rawInput.trim();
  const tx = new Tx(state, now);
  const finish = (result: CommandResult): ExecOutcome => ({ state: tx.state, result });

  if (input === '') return finish(ok([]));
  const tokens = parseCommandLine(input);
  if (tokens === null || tokens.length === 0) {
    return finish(err('(error) ERR Protocol error: unbalanced quotes in request'));
  }
  const cmdRaw = tokens[0];
  const cmd = cmdRaw.toUpperCase();
  const args = tokens.slice(1);
  const key = args[0] ?? null;

  switch (cmd) {
    case 'PING': {
      if (args.length === 0) return finish(ok(['PONG']));
      if (args.length === 1) return finish(bulkReply(args[0]));
      return finish(arityError(cmdRaw));
    }
    case 'FLUSHALL': {
      if (args.length > 1) return finish(arityError(cmdRaw));
      tx.state.clear();
      return finish(ok(['OK']));
    }
    case 'DEL': {
      if (args.length < 1) return finish(arityError(cmdRaw));
      let deleted = 0;
      for (const k of args) if (tx.state.delete(k)) deleted += 1;
      return finish(intReply(deleted));
    }
    case 'EXISTS': {
      if (args.length < 1) return finish(arityError(cmdRaw));
      let found = 0;
      for (const k of args) if (tx.get(k)) found += 1;
      return finish(intReply(found));
    }
    case 'TYPE': {
      if (args.length !== 1) return finish(arityError(cmdRaw));
      return finish(bulkReply(typeOf(tx.get(key as string)), key));
    }
    case 'KEYS': {
      if (args.length !== 1) return finish(arityError(cmdRaw));
      const re = globToRegExp(args[0]);
      const matches = [...tx.state.keys()].filter((k) => re.test(k)).sort();
      return finish(arrayReply(matches, null));
    }
    case 'EXPIRE': {
      if (args.length !== 2) return finish(arityError(cmdRaw));
      const secs = parseInteger(args[1]);
      if (secs === null) return finish(err(NOT_INTEGER, key));
      const entry = tx.get(key as string);
      if (!entry) return finish(intReply(0, key));
      if (secs <= 0) {
        tx.delete(key as string);
        return finish(intReply(1, key));
      }
      entry.expiresAt = now + secs * 1000;
      return finish(intReply(1, key));
    }
    case 'TTL':
    case 'PTTL': {
      if (args.length !== 1) return finish(arityError(cmdRaw));
      const entry = tx.get(key as string);
      if (!entry) return finish(intReply(-2, key));
      if (entry.expiresAt === null) return finish(intReply(-1, key));
      const remaining = entry.expiresAt - now;
      return finish(intReply(cmd === 'TTL' ? Math.ceil(remaining / 1000) : remaining, key));
    }
    case 'PERSIST': {
      if (args.length !== 1) return finish(arityError(cmdRaw));
      const entry = tx.get(key as string);
      if (!entry || entry.expiresAt === null) return finish(intReply(0, key));
      entry.expiresAt = null;
      return finish(intReply(1, key));
    }
    case 'SET': {
      if (args.length < 2) return finish(arityError(cmdRaw));
      const k = args[0];
      const value = args[1];
      let expiresAt: number | null = null;
      let mode: 'always' | 'nx' | 'xx' = 'always';
      let keepTtl = false;
      let getOld = false;
      for (let i = 2; i < args.length; i += 1) {
        const flag = args[i].toUpperCase();
        if (flag === 'EX' || flag === 'PX') {
          const n = parseInteger(args[i + 1] ?? '');
          if (n === null || n <= 0) return finish(err(NOT_INTEGER, k));
          expiresAt = now + (flag === 'EX' ? n * 1000 : n);
          i += 1;
        } else if (flag === 'NX') mode = 'nx';
        else if (flag === 'XX') mode = 'xx';
        else if (flag === 'KEEPTTL') keepTtl = true;
        else if (flag === 'GET') getOld = true;
        else return finish(err(SYNTAX_ERROR, k));
      }
      const existing = tx.get(k);
      const oldStringValue: string | null =
        existing && existing.value.type === 'string' ? existing.value.value : null;
      if (mode === 'nx' && existing) return finish(bulkReply(getOld ? oldStringValue : null, k));
      if (mode === 'xx' && !existing) return finish(bulkReply(null, k));
      if (existing && existing.value.type !== 'string' && !getOld) {
        // SET overwrites any type (real Redis behaviour)
      } else if (existing && existing.value.type !== 'string' && getOld) {
        return finish(err(WRONGTYPE, k));
      }
      const oldString = oldStringValue;
      const prevExpiresAt = existing?.expiresAt ?? null;
      tx.set(k, {
        value: { type: 'string', value },
        expiresAt: expiresAt ?? (keepTtl ? prevExpiresAt : null),
      });
      if (getOld) return finish(bulkReply(oldString, k, [k]));
      return finish(ok(['OK'], k, [k]));
    }
    case 'GET': {
      if (args.length !== 1) return finish(arityError(cmdRaw));
      const entry = tx.get(key as string);
      if (!entry) return finish(bulkReply(null, key));
      const s = asString(entry);
      if (!s) return finish(err(WRONGTYPE, key));
      return finish(bulkReply(s.value, key));
    }
    case 'GETSET': {
      if (args.length !== 2) return finish(arityError(cmdRaw));
      const k = args[0];
      const entry = tx.get(k);
      if (entry && entry.value.type !== 'string') return finish(err(WRONGTYPE, k));
      const old: string | null =
        entry && entry.value.type === 'string' ? entry.value.value : null;
      tx.set(k, { value: { type: 'string', value: args[1] }, expiresAt: null });
      return finish(bulkReply(old, k, [k]));
    }
    case 'SETNX': {
      if (args.length !== 2) return finish(arityError(cmdRaw));
      const k = args[0];
      if (tx.get(k)) return finish(intReply(0, k));
      tx.set(k, { value: { type: 'string', value: args[1] }, expiresAt: null });
      return finish(intReply(1, k, [k]));
    }
    case 'MSET': {
      if (args.length < 2 || args.length % 2 !== 0) return finish(arityError(cmdRaw));
      for (let i = 0; i < args.length; i += 2) {
        tx.set(args[i], { value: { type: 'string', value: args[i + 1] }, expiresAt: null });
      }
      return finish(ok(['OK']));
    }
    case 'MGET': {
      if (args.length < 1) return finish(arityError(cmdRaw));
      const out: string[] = [];
      args.forEach((k, idx) => {
        const entry = tx.get(k);
        const s = entry ? asString(entry) : null;
        out.push(`${idx + 1}) ${s ? JSON.stringify(s.value) : '(nil)'}`);
      });
      return finish(ok(out));
    }
    case 'APPEND': {
      if (args.length !== 2) return finish(arityError(cmdRaw));
      const k = args[0];
      const entry = tx.write(k, () => ({ value: { type: 'string', value: '' }, expiresAt: null }));
      const s = asString(entry);
      if (!s) return finish(err(WRONGTYPE, k));
      s.value += args[1];
      return finish(intReply(s.value.length, k, [k]));
    }
    case 'STRLEN': {
      if (args.length !== 1) return finish(arityError(cmdRaw));
      const entry = tx.get(key as string);
      if (!entry) return finish(intReply(0, key));
      const s = asString(entry);
      if (!s) return finish(err(WRONGTYPE, key));
      return finish(intReply(s.value.length, key));
    }
    case 'INCR':
    case 'DECR':
    case 'INCRBY':
    case 'DECRBY': {
      const k = args[0];
      let delta = cmd === 'DECR' ? -1 : 1;
      if (cmd === 'INCRBY' || cmd === 'DECRBY') {
        if (args.length !== 2) return finish(arityError(cmdRaw));
        const parsed = parseInteger(args[1]);
        if (parsed === null) return finish(err(NOT_INTEGER, k));
        delta = cmd === 'DECRBY' ? -parsed : parsed;
      } else if (args.length !== 1) return finish(arityError(cmdRaw));
      const entry = tx.write(k, () => ({ value: { type: 'string', value: '0' }, expiresAt: null }));
      const s = asString(entry);
      if (!s) return finish(err(WRONGTYPE, k));
      const current = parseInteger(s.value);
      if (current === null) return finish(err(NOT_INTEGER, k));
      const nextVal = current + delta;
      s.value = String(nextVal);
      return finish(intReply(nextVal, k, [k]));
    }
    case 'INCRBYFLOAT': {
      if (args.length !== 2) return finish(arityError(cmdRaw));
      const k = args[0];
      const delta = parseFloatStrict(args[1]);
      if (delta === null) return finish(err(NOT_FLOAT, k));
      const entry = tx.write(k, () => ({ value: { type: 'string', value: '0' }, expiresAt: null }));
      const s = asString(entry);
      if (!s) return finish(err(WRONGTYPE, k));
      const current = parseFloatStrict(s.value);
      if (current === null) return finish(err(NOT_FLOAT, k));
      const nextVal = current + delta;
      s.value = formatScore(nextVal);
      return finish(bulkReply(s.value, k, [k]));
    }
    case 'HSET': {
      if (args.length < 3 || args.length % 2 === 0) return finish(arityError(cmdRaw));
      const k = args[0];
      const entry = tx.write(k, () => ({ value: { type: 'hash', value: new Map() }, expiresAt: null }));
      const h = asHash(entry);
      if (!h) return finish(err(WRONGTYPE, k));
      let added = 0;
      const touched: string[] = [];
      for (let i = 1; i < args.length; i += 2) {
        if (!h.has(args[i])) added += 1;
        h.set(args[i], args[i + 1]);
        touched.push(args[i]);
      }
      return finish(intReply(added, k, touched));
    }
    case 'HGET': {
      if (args.length !== 2) return finish(arityError(cmdRaw));
      const entry = tx.get(args[0]);
      if (!entry) return finish(bulkReply(null, args[0]));
      const h = asHash(entry);
      if (!h) return finish(err(WRONGTYPE, args[0]));
      return finish(bulkReply(h.get(args[1]) ?? null, args[0], [args[1]]));
    }
    case 'HGETALL': {
      if (args.length !== 1) return finish(arityError(cmdRaw));
      const entry = tx.get(key as string);
      if (!entry) return finish(ok(['(empty array)'], key));
      const h = asHash(entry);
      if (!h) return finish(err(WRONGTYPE, key));
      const flat: string[] = [];
      for (const [field, val] of h) flat.push(field, val);
      return finish(arrayReply(flat, key, [...h.keys()]));
    }
    case 'HDEL': {
      if (args.length < 2) return finish(arityError(cmdRaw));
      const k = args[0];
      const entry = tx.get(k);
      if (!entry) return finish(intReply(0, k));
      const h = asHash(tx.write(k, () => ({ value: { type: 'hash', value: new Map() }, expiresAt: null })));
      if (!h) return finish(err(WRONGTYPE, k));
      let removed = 0;
      const touched: string[] = [];
      for (const field of args.slice(1)) {
        if (h.delete(field)) {
          removed += 1;
          touched.push(field);
        }
      }
      if (h.size === 0) tx.delete(k);
      return finish(intReply(removed, k, touched));
    }
    case 'HLEN': {
      if (args.length !== 1) return finish(arityError(cmdRaw));
      const entry = tx.get(key as string);
      if (!entry) return finish(intReply(0, key));
      const h = asHash(entry);
      if (!h) return finish(err(WRONGTYPE, key));
      return finish(intReply(h.size, key));
    }
    case 'HEXISTS': {
      if (args.length !== 2) return finish(arityError(cmdRaw));
      const entry = tx.get(args[0]);
      if (!entry) return finish(intReply(0, args[0]));
      const h = asHash(entry);
      if (!h) return finish(err(WRONGTYPE, args[0]));
      return finish(intReply(h.has(args[1]) ? 1 : 0, args[0], [args[1]]));
    }
    case 'HINCRBY': {
      if (args.length !== 3) return finish(arityError(cmdRaw));
      const k = args[0];
      const delta = parseInteger(args[2]);
      if (delta === null) return finish(err(NOT_INTEGER, k));
      const entry = tx.write(k, () => ({ value: { type: 'hash', value: new Map() }, expiresAt: null }));
      const h = asHash(entry);
      if (!h) return finish(err(WRONGTYPE, k));
      const current = parseInteger(h.get(args[1]) ?? '0');
      if (current === null) return finish(err(NOT_INTEGER, k));
      const nextVal = current + delta;
      h.set(args[1], String(nextVal));
      return finish(intReply(nextVal, k, [args[1]]));
    }
    case 'LPUSH':
    case 'RPUSH': {
      if (args.length < 2) return finish(arityError(cmdRaw));
      const k = args[0];
      const entry = tx.write(k, () => ({ value: { type: 'list', value: [] }, expiresAt: null }));
      const list = asList(entry);
      if (!list) return finish(err(WRONGTYPE, k));
      const values = args.slice(1);
      if (cmd === 'LPUSH') {
        for (const v of values) list.unshift(v);
      } else {
        list.push(...values);
      }
      return finish(intReply(list.length, k, values));
    }
    case 'LPOP':
    case 'RPOP': {
      if (args.length < 1 || args.length > 2) return finish(arityError(cmdRaw));
      const k = args[0];
      const entry = tx.get(k);
      if (!entry) return finish(bulkReply(null, k));
      const list = asList(tx.write(k, () => ({ value: { type: 'list', value: [] }, expiresAt: null })));
      if (!list) return finish(err(WRONGTYPE, k));
      const count = args[1] !== undefined ? parseInteger(args[1]) : 1;
      if (count === null || count < 0) return finish(err(NOT_INTEGER, k));
      if (args[1] === undefined) {
        const popped = cmd === 'LPOP' ? list.shift() : list.pop();
        if (list.length === 0) tx.delete(k);
        return finish(bulkReply(popped ?? null, k, popped ? [popped] : []));
      }
      const poppedItems: string[] = [];
      for (let i = 0; i < count; i += 1) {
        const popped = cmd === 'LPOP' ? list.shift() : list.pop();
        if (popped === undefined) break;
        poppedItems.push(popped);
      }
      if (list.length === 0) tx.delete(k);
      return finish(arrayReply(poppedItems, k, poppedItems));
    }
    case 'BLPOP':
    case 'BRPOP': {
      if (args.length !== 2) return finish(arityError(cmdRaw));
      const k = args[0];
      const entry = tx.get(k);
      if (!entry) {
        return finish(ok(['(nil)', '# simulated: real Redis would block up to the timeout waiting for an element'], k));
      }
      const list = asList(entry);
      if (!list) return finish(err(WRONGTYPE, k));
      if (list.length === 0) return finish(ok(['(nil)', '# simulated: real Redis would block here'], k));
      const writable = asList(tx.write(k, () => ({ value: { type: 'list', value: [] }, expiresAt: null })));
      const popped = cmd === 'BLPOP' ? writable?.shift() : writable?.pop();
      if (writable && writable.length === 0) tx.delete(k);
      return finish(arrayReply([k, popped ?? ''], k, popped ? [popped] : []));
    }
    case 'LLEN': {
      if (args.length !== 1) return finish(arityError(cmdRaw));
      const entry = tx.get(key as string);
      if (!entry) return finish(intReply(0, key));
      const list = asList(entry);
      if (!list) return finish(err(WRONGTYPE, key));
      return finish(intReply(list.length, key));
    }
    case 'LINDEX': {
      if (args.length !== 2) return finish(arityError(cmdRaw));
      const entry = tx.get(args[0]);
      if (!entry) return finish(bulkReply(null, args[0]));
      const list = asList(entry);
      if (!list) return finish(err(WRONGTYPE, args[0]));
      const idx = parseInteger(args[1]);
      if (idx === null) return finish(err(NOT_INTEGER, args[0]));
      const real = idx < 0 ? list.length + idx : idx;
      const val = real >= 0 && real < list.length ? list[real] : null;
      return finish(bulkReply(val, args[0], val ? [val] : []));
    }
    case 'LRANGE': {
      if (args.length !== 3) return finish(arityError(cmdRaw));
      const entry = tx.get(args[0]);
      if (!entry) return finish(ok(['(empty array)'], args[0]));
      const list = asList(entry);
      if (!list) return finish(err(WRONGTYPE, args[0]));
      const range = normalizeRange(list.length, args[1], args[2]);
      if (!range) return finish(err(NOT_INTEGER, args[0]));
      const [s, e] = range;
      const slice = s > e ? [] : list.slice(s, e + 1);
      return finish(arrayReply(slice, args[0], slice));
    }
    case 'SADD': {
      if (args.length < 2) return finish(arityError(cmdRaw));
      const k = args[0];
      const entry = tx.write(k, () => ({ value: { type: 'set', value: new Set() }, expiresAt: null }));
      const set = asSet(entry);
      if (!set) return finish(err(WRONGTYPE, k));
      let added = 0;
      const touched: string[] = [];
      for (const member of args.slice(1)) {
        if (!set.has(member)) {
          set.add(member);
          added += 1;
        }
        touched.push(member);
      }
      return finish(intReply(added, k, touched));
    }
    case 'SREM': {
      if (args.length < 2) return finish(arityError(cmdRaw));
      const k = args[0];
      const existing = tx.get(k);
      if (!existing) return finish(intReply(0, k));
      const set = asSet(tx.write(k, () => ({ value: { type: 'set', value: new Set() }, expiresAt: null })));
      if (!set) return finish(err(WRONGTYPE, k));
      let removed = 0;
      const touched: string[] = [];
      for (const member of args.slice(1)) {
        if (set.delete(member)) {
          removed += 1;
          touched.push(member);
        }
      }
      if (set.size === 0) tx.delete(k);
      return finish(intReply(removed, k, touched));
    }
    case 'SISMEMBER': {
      if (args.length !== 2) return finish(arityError(cmdRaw));
      const entry = tx.get(args[0]);
      if (!entry) return finish(intReply(0, args[0]));
      const set = asSet(entry);
      if (!set) return finish(err(WRONGTYPE, args[0]));
      return finish(intReply(set.has(args[1]) ? 1 : 0, args[0], [args[1]]));
    }
    case 'SMEMBERS': {
      if (args.length !== 1) return finish(arityError(cmdRaw));
      const entry = tx.get(key as string);
      if (!entry) return finish(ok(['(empty array)'], key));
      const set = asSet(entry);
      if (!set) return finish(err(WRONGTYPE, key));
      const sorted = [...set].sort();
      return finish(arrayReply(sorted, key, sorted));
    }
    case 'SCARD': {
      if (args.length !== 1) return finish(arityError(cmdRaw));
      const entry = tx.get(key as string);
      if (!entry) return finish(intReply(0, key));
      const set = asSet(entry);
      if (!set) return finish(err(WRONGTYPE, key));
      return finish(intReply(set.size, key));
    }
    case 'SINTER':
    case 'SUNION':
    case 'SDIFF': {
      if (args.length < 1) return finish(arityError(cmdRaw));
      const sets: Set<string>[] = [];
      for (const k of args) {
        const entry = tx.get(k);
        if (!entry) {
          sets.push(new Set());
          continue;
        }
        const s = asSet(entry);
        if (!s) return finish(err(WRONGTYPE, k));
        sets.push(s);
      }
      let result: Set<string>;
      if (cmd === 'SINTER') {
        result = new Set([...sets[0]].filter((m) => sets.every((s) => s.has(m))));
      } else if (cmd === 'SUNION') {
        result = new Set(sets.flatMap((s) => [...s]));
      } else {
        result = new Set([...sets[0]].filter((m) => !sets.slice(1).some((s) => s.has(m))));
      }
      const sorted = [...result].sort();
      return finish(arrayReply(sorted, key, sorted));
    }
    case 'SINTERSTORE':
    case 'SUNIONSTORE':
    case 'SDIFFSTORE': {
      if (args.length < 2) return finish(arityError(cmdRaw));
      const dest = args[0];
      const srcKeys = args.slice(1);
      const sets: Set<string>[] = [];
      for (const k of srcKeys) {
        const entry = tx.get(k);
        if (!entry) {
          sets.push(new Set());
          continue;
        }
        const s = asSet(entry);
        if (!s) return finish(err(WRONGTYPE, k));
        sets.push(s);
      }
      let result: Set<string>;
      if (cmd === 'SINTERSTORE') {
        result = new Set([...sets[0]].filter((m) => sets.every((s) => s.has(m))));
      } else if (cmd === 'SUNIONSTORE') {
        result = new Set(sets.flatMap((s) => [...s]));
      } else {
        result = new Set([...sets[0]].filter((m) => !sets.slice(1).some((s) => s.has(m))));
      }
      if (result.size === 0) {
        tx.delete(dest);
        return finish(intReply(0, dest));
      }
      tx.set(dest, { value: { type: 'set', value: result }, expiresAt: null });
      return finish(intReply(result.size, dest, [...result]));
    }
    case 'ZPOPMIN':
    case 'ZPOPMAX': {
      if (args.length < 1 || args.length > 2) return finish(arityError(cmdRaw));
      const k = args[0];
      const entry = tx.get(k);
      if (!entry) return finish(ok(['(empty array)'], k));
      const got = asZset(tx.write(k, () => ({ value: { type: 'zset', value: new Map() }, expiresAt: null })));
      if (!got) return finish(err(WRONGTYPE, k));
      const count = args[1] !== undefined ? parseInteger(args[1]) : 1;
      if (count === null || count < 0) return finish(err(NOT_INTEGER, k));
      const ordered = sortedZset(got);
      if (cmd === 'ZPOPMAX') ordered.reverse();
      const popped = ordered.slice(0, count === 0 ? ordered.length : count);
      for (const [member] of popped) got.delete(member);
      if (got.size === 0) tx.delete(k);
      const flat: string[] = [];
      for (const [member, score] of popped) flat.push(member, formatScore(score));
      return finish(arrayReply(flat, k, popped.map(([m]) => m)));
    }
    case 'ZREMRANGEBYRANK': {
      if (args.length !== 3) return finish(arityError(cmdRaw));
      const k = args[0];
      const entry = tx.get(k);
      if (!entry) return finish(intReply(0, k));
      const got = asZset(tx.write(k, () => ({ value: { type: 'zset', value: new Map() }, expiresAt: null })));
      if (!got) return finish(err(WRONGTYPE, k));
      const ordered = sortedZset(got);
      const range = normalizeRange(ordered.length, args[1], args[2]);
      if (!range) return finish(err(NOT_INTEGER, k));
      const [s, e] = range;
      const removed = s > e ? [] : ordered.slice(s, e + 1);
      for (const [member] of removed) got.delete(member);
      if (got.size === 0) tx.delete(k);
      return finish(intReply(removed.length, k, removed.map(([m]) => m)));
    }
    case 'ZADD': {
      if (args.length < 3 || args.length % 2 === 0) return finish(arityError(cmdRaw));
      const k = args[0];
      const entry = tx.write(k, () => ({ value: { type: 'zset', value: new Map() }, expiresAt: null }));
      const zset = asZset(entry);
      if (!zset) return finish(err(WRONGTYPE, k));
      let added = 0;
      const touched: string[] = [];
      for (let i = 1; i < args.length; i += 2) {
        const score = parseFloatStrict(args[i]);
        if (score === null) return finish(err(NOT_FLOAT, k));
        if (!zset.has(args[i + 1])) added += 1;
        zset.set(args[i + 1], score);
        touched.push(args[i + 1]);
      }
      return finish(intReply(added, k, touched));
    }
    case 'ZSCORE': {
      if (args.length !== 2) return finish(arityError(cmdRaw));
      const entry = tx.get(args[0]);
      if (!entry) return finish(bulkReply(null, args[0]));
      const zset = asZset(entry);
      if (!zset) return finish(err(WRONGTYPE, args[0]));
      const score = zset.get(args[1]);
      return finish(bulkReply(score === undefined ? null : formatScore(score), args[0], [args[1]]));
    }
    case 'ZCARD': {
      if (args.length !== 1) return finish(arityError(cmdRaw));
      const entry = tx.get(key as string);
      if (!entry) return finish(intReply(0, key));
      const zset = asZset(entry);
      if (!zset) return finish(err(WRONGTYPE, key));
      return finish(intReply(zset.size, key));
    }
    case 'ZINCRBY': {
      if (args.length !== 3) return finish(arityError(cmdRaw));
      const k = args[0];
      const delta = parseFloatStrict(args[1]);
      if (delta === null) return finish(err(NOT_FLOAT, k));
      const entry = tx.write(k, () => ({ value: { type: 'zset', value: new Map() }, expiresAt: null }));
      const zset = asZset(entry);
      if (!zset) return finish(err(WRONGTYPE, k));
      const nextScore = (zset.get(args[2]) ?? 0) + delta;
      zset.set(args[2], nextScore);
      return finish(bulkReply(formatScore(nextScore), k, [args[2]]));
    }
    case 'ZRANK':
    case 'ZREVRANK': {
      if (args.length !== 2) return finish(arityError(cmdRaw));
      const entry = tx.get(args[0]);
      if (!entry) return finish(bulkReply(null, args[0]));
      const zset = asZset(entry);
      if (!zset) return finish(err(WRONGTYPE, args[0]));
      const ordered = sortedZset(zset);
      if (cmd === 'ZREVRANK') ordered.reverse();
      const idx = ordered.findIndex(([member]) => member === args[1]);
      if (idx === -1) return finish(bulkReply(null, args[0], [args[1]]));
      return finish(intReply(idx, args[0], [args[1]]));
    }
    case 'ZRANGE':
    case 'ZREVRANGE': {
      if (args.length < 3) return finish(arityError(cmdRaw));
      const k = args[0];
      const entry = tx.get(k);
      if (!entry) return finish(ok(['(empty array)'], k));
      const zset = asZset(entry);
      if (!zset) return finish(err(WRONGTYPE, k));
      const flags = args.slice(3).map((f) => f.toUpperCase());
      const withScores = flags.includes('WITHSCORES');
      const rev = cmd === 'ZREVRANGE' || flags.includes('REV');
      const ordered = sortedZset(zset);
      if (rev) ordered.reverse();
      const range = normalizeRange(ordered.length, args[1], args[2]);
      if (!range) return finish(err(NOT_INTEGER, k));
      const [s, e] = range;
      const slice = s > e ? [] : ordered.slice(s, e + 1);
      const touched = slice.map(([member]) => member);
      if (!withScores) return finish(arrayReply(slice.map(([m]) => m), k, touched));
      const flat: string[] = [];
      for (const [member, score] of slice) flat.push(member, formatScore(score));
      return finish(arrayReply(flat, k, touched));
    }
    case 'OBJECT': {
      const sub = (args[0] ?? '').toUpperCase();
      if (sub !== 'ENCODING' || args.length !== 2) return finish(err(SYNTAX_ERROR, key));
      const entry = tx.get(args[1]);
      if (!entry) return finish(bulkReply(null, args[1]));
      return finish(bulkReply(encodingOf(entry), args[1]));
    }
    case 'CLUSTER': {
      const sub = (args[0] ?? '').toUpperCase();
      if (sub !== 'KEYSLOT' || args.length !== 2) return finish(err(SYNTAX_ERROR, key));
      return finish(intReply(clusterSlot(args[1]), args[1]));
    }
    case 'PUBLISH': {
      if (args.length !== 2) return finish(arityError(cmdRaw));
      return finish(
        ok(['(integer) 0', '# simulated: no subscribers in this sandbox — the message is discarded (fire-and-forget)']),
      );
    }
    case 'MEMORY': {
      const sub = (args[0] ?? '').toUpperCase();
      if (sub !== 'STATS' && sub !== 'USAGE') return finish(err(SYNTAX_ERROR, key));
      if (sub === 'USAGE') {
        if (args.length < 2) return finish(arityError(cmdRaw));
        const entry = tx.get(args[1]);
        if (!entry) return finish(bulkReply(null, args[1]));
        return finish(intReply(estimateEntryBytes(entry), args[1]));
      }
      return finish(
        ok([
          'used_memory_human: simulated',
          `# ${tx.state.size} key(s) in the sandbox store`,
          '# (real Redis reports allocator-level stats here)',
        ]),
      );
    }
    case 'INFO': {
      const section = (args[0] ?? '').toLowerCase();
      const lines = ['# Server', 'redis_version:7.4.0-simulated', `#${section ? ` ${section}` : ''}`, `db0:keys=${tx.state.size},expires=0`];
      return finish(ok(lines));
    }
    default:
      return finish(err(`(error) ERR unknown command '${cmdRaw.toLowerCase()}', with args beginning with: ${args.slice(0, 3).map((a) => `"${a}"`).join(' ')}`));
  }
}

function estimateEntryBytes(entry: RedisEntry): number {
  const v = entry.value;
  const len = (s: string) => s.length;
  switch (v.type) {
    case 'string':
      return 90 + len(v.value);
    case 'hash':
      return 90 + [...v.value.entries()].reduce((n, [f, val]) => n + len(f) + len(val) + 8, 0);
    case 'list':
      return 90 + v.value.reduce((n, x) => n + len(x) + 8, 0);
    case 'set':
      return 90 + [...v.value].reduce((n, x) => n + len(x) + 8, 0);
    case 'zset':
      return 90 + [...v.value.entries()].reduce((n, [m]) => n + len(m) + 16, 0);
  }
}

export function sortedZset(zset: ReadonlyMap<string, number>): [string, number][] {
  return [...zset.entries()].sort((a, b) => {
    if (a[1] !== b[1]) return a[1] - b[1];
    return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0;
  });
}

export function runScript(
  initial: RedisStoreState,
  commands: string[],
  now: number,
): { state: Map<string, RedisEntry>; results: CommandResult[] } {
  let state: Map<string, RedisEntry> = new Map(initial);
  const results: CommandResult[] = [];
  for (const raw of commands) {
    const clean = raw.trim();
    if (clean === '' || clean.startsWith('#')) continue;
    const outcome = executeCommand(state, clean, now);
    state = outcome.state;
    results.push(outcome.result);
  }
  return { state, results };
}

export function emptyStore(): Map<string, RedisEntry> {
  return new Map();
}
