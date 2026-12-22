export interface RagDocument {
  id: string;
  title: string;
  text: string;
}

export interface RagChunk {
  id: string;
  docId: string;
  title: string;
  text: string;
  wordStart: number;
  wordEnd: number;
}

export interface RagResult extends RagChunk {
  score: number;
  semantic: number;
  keyword: number;
}

export interface RagSnippet {
  text: string;
  sourceTitle: string;
  docId: string;
  chunkId: string;
}

export interface RagAnswer {
  snippets: RagSnippet[];
  tokensEstimate: number;
  grounded: boolean;
}

export const RAG_DOCS: RagDocument[] = [
  {
    id: 'refund-policy',
    title: 'Refund & Cancellation Policy',
    text: 'Self-serve monthly plans can be cancelled at any time and receive a full refund within 14 days of the first paid charge. Annual plans are billed upfront and are non-refundable after day 14. Enterprise annual agreements may be cancelled in writing within 30 days of the signed order date for a refund of unused full months, minus a one-time onboarding fee that is never refundable. Usage overages and professional services hours are non-refundable. Refunds are returned to the original payment method within 10 business days after approval.',
  },
  {
    id: 'sla',
    title: 'Service Level Agreement (SLA)',
    text: 'Northstar Cloud targets 99.9% monthly uptime for Scale plans and 99.95% monthly uptime for Enterprise plans. If monthly uptime falls below 99.9% but stays at or above 99.0%, Enterprise customers receive a 10% service credit. If availability drops below 99.0%, the credit increases to 25% of the monthly fee. Scheduled maintenance announced 72 hours in advance, force majeure events, and customer-caused outages are excluded from uptime calculations. Credits must be requested within 30 days of the incident.',
  },
  {
    id: 'data-retention',
    title: 'Data Retention & Deletion',
    text: 'After account termination or cancellation, production customer data is deleted within 30 days. Encrypted backups are purged on a rolling schedule within 90 days of termination. Audit logs are retained for 400 days for security investigations. Legal holds suspend deletion until the customer or legal authority releases the hold. Customers on Enterprise plans can request an export archive before cancellation; exports remain downloadable for 14 days.',
  },
  {
    id: 'security',
    title: 'Encryption & Access Controls',
    text: 'All data in transit uses TLS 1.3 and all data at rest is encrypted with AES-256. Customer-managed encryption keys rotate automatically every 365 days through the key management service. Enterprise workspaces support SAML single sign-on and SCIM provisioning. Multi-factor authentication is mandatory for all administrator accounts and optional for standard members. Access tokens expire after 8 hours and can be revoked from the admin console.',
  },
  {
    id: 'api-limits',
    title: 'API Rate Limits',
    text: 'Standard workspaces are limited to 600 requests per minute per API key. Scale workspaces receive 6,000 requests per minute. Enterprise limits are negotiated by contract and start at 12,000 requests per minute. Short bursts up to twice the per-minute limit are allowed for 10 seconds. Throttled requests receive HTTP 429 with a Retry-After header and a rate-limit-reset timestamp. Batch endpoints count each operation inside a batch as one request.',
  },
  {
    id: 'support',
    title: 'Support Tiers & Response Times',
    text: 'Standard support responds to tickets within 1 business day. Scale support includes 24x7 coverage for P1 incidents with a 4-hour response target and 1 business day for lower priorities. Enterprise support provides a 15-minute response target for P1 outages, 24x7 phone and chat escalation, a named technical account manager, and quarterly service reviews. A P1 incident is defined as a production outage or data-loss risk with no workaround.',
  },
  {
    id: 'onboarding',
    title: 'Implementation & Onboarding',
    text: 'Standard onboarding is self-guided with documentation and email support. Scale onboarding includes a two-week guided launch with two working sessions and data migration up to 500 GB. Enterprise onboarding is a six-week engagement with a dedicated solution architect, custom identity setup, and migration support for up to 5 TB. Onboarding fees are billed separately from subscription fees and are non-refundable once the kickoff session begins.',
  },
  {
    id: 'billing',
    title: 'Billing & Overage Pricing',
    text: 'Seat subscriptions are billed monthly in arrears for monthly plans and annually upfront for annual plans. API overage beyond the included plan quota is charged at $0.004 per API call. Storage overage is $0.08 per GB per month. Invoices are due net 30 for Enterprise customers and immediately for self-serve cards. Failed payments retry automatically after 3, 7, and 14 days before service is paused.',
  },
  {
    id: 'incident-process',
    title: 'Incident Response Process',
    text: 'When monitoring indicates a Sev-1 outage, the primary on-call engineer acknowledges the page within 5 minutes and opens an incident channel. The incident commander posts an initial public status update within 30 minutes and updates every 30 minutes until mitigation. A blameless postmortem is published within 5 business days with root cause, timeline, impact, and corrective actions with owners and due dates.',
  },
  {
    id: 'ai-features',
    title: 'AI Features & Customer Data Use',
    text: 'By default, customer prompts, documents, and retrieval queries sent to Northstar AI features are not used to train shared foundation models. Enterprises can opt in to a private fine-tuning program with a separate data processing addendum. Abuse-detection logs are retained for 30 days and then deleted. User-deleted conversation embeddings are removed from the vector index within 24 hours and from backups within 30 days.',
  },
];

export const RAG_SAMPLE_QUERIES = [
  'What is the enterprise refund window for an annual plan?',
  'What uptime SLA credits apply below 99.9%?',
  'How long are backups retained after account termination?',
  'What is the API rate limit on the Scale plan?',
  'Are AI prompts used to train shared models?',
];

const STOPWORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'of', 'to', 'in', 'on', 'for', 'with', 'is',
  'are', 'was', 'were', 'be', 'by', 'at', 'as', 'it', 'this', 'that', 'from',
  'what', 'how', 'do', 'does', 'can', 'if', 'my', 'our', 'i', 'we', 'you',
  'after', 'within', 'below', 'above', 'about', 'into', 'over', 'per',
]);

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s$.-]/g, ' ')
    .split(/\s+/)
    .map((word) => word.replace(/^[.-]+|[.-]+$/g, ''))
    .filter((word) => word.length > 1 && !STOPWORDS.has(word));
}

export function estimateTokens(text: string): number {
  return Math.max(1, Math.round(text.trim().split(/\s+/).length * 1.3));
}

export function chunkDocuments(
  docs: readonly RagDocument[],
  chunkSize = 42,
  overlap = 10,
): RagChunk[] {
  const size = Math.max(12, chunkSize);
  const step = Math.max(4, size - Math.max(0, Math.min(overlap, size - 4)));
  const chunks: RagChunk[] = [];

  for (const doc of docs) {
    const words = doc.text.split(/\s+/);
    if (words.length <= size) {
      chunks.push({
        id: `${doc.id}-0`,
        docId: doc.id,
        title: doc.title,
        text: doc.text,
        wordStart: 0,
        wordEnd: words.length,
      });
      continue;
    }
    let start = 0;
    let index = 0;
    while (start < words.length) {
      const end = Math.min(words.length, start + size);
      chunks.push({
        id: `${doc.id}-${index}`,
        docId: doc.id,
        title: doc.title,
        text: words.slice(start, end).join(' '),
        wordStart: start,
        wordEnd: end,
      });
      if (end >= words.length) break;
      start += step;
      index += 1;
    }
  }
  return chunks;
}

const EMBED_DIMS = 256;

function signedHash(token: string, salt: number): { index: number; sign: number } {
  let hash = 2166136261 ^ salt;
  for (let i = 0; i < token.length; i += 1) {
    hash ^= token.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const value = hash >>> 0;
  return {
    index: value % EMBED_DIMS,
    sign: (value >>> 8) % 2 === 0 ? 1 : -1,
  };
}

function embedTokens(tokens: readonly string[], idf?: Map<string, number>): number[] {
  const vector = new Array<number>(EMBED_DIMS).fill(0);
  for (const token of tokens) {
    const weight = idf?.get(token) ?? 1;
    const hashed = signedHash(token, 0);
    vector[hashed.index] += weight * hashed.sign;
    if (token.length > 4) {
      const gram = signedHash(token.slice(0, 4), 7);
      vector[gram.index] += weight * 0.3 * gram.sign;
    }
  }
  const norm = Math.sqrt(vector.reduce((sum, value) => sum + value * value, 0));
  return norm === 0 ? vector : vector.map((value) => value / norm);
}

export function embedText(text: string): number[] {
  return embedTokens(tokenize(text));
}

function buildIdf(chunks: readonly RagChunk[]): Map<string, number> {
  const df = new Map<string, number>();
  for (const chunk of chunks) {
    const unique = new Set(tokenize(`${chunk.title} ${chunk.text}`));
    for (const token of unique) {
      df.set(token, (df.get(token) ?? 0) + 1);
    }
  }
  const total = Math.max(1, chunks.length);
  const idf = new Map<string, number>();
  for (const [token, count] of df) {
    idf.set(token, Math.log((total + 1) / (count + 1)) + 1);
  }
  return idf;
}

export function cosineSimilarity(a: readonly number[], b: readonly number[]): number {
  let dot = 0;
  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i += 1) dot += a[i] * b[i];
  return dot;
}

function keywordScore(
  queryTokens: readonly string[],
  chunk: RagChunk,
  docsById: Map<string, RagDocument>,
): number {
  if (queryTokens.length === 0) return 0;
  const doc = docsById.get(chunk.docId);
  const chunkTokens = new Set(tokenize(`${chunk.title} ${chunk.text}`));
  let hits = 0;
  for (const token of queryTokens) {
    if (chunkTokens.has(token)) hits += 1;
    else if (
      token.length > 4 &&
      [...chunkTokens].some(
        (candidate) => candidate.startsWith(token.slice(0, 4)) || token.startsWith(candidate.slice(0, 4)),
      )
    ) {
      hits += 0.4;
    }
  }
  const phraseBonus =
    doc && queryTokens.length >= 2
      ? queryTokens
          .filter((token) => doc.title.toLowerCase().includes(token))
          .length * 0.1
      : 0;
  return Math.min(1, hits / queryTokens.length + phraseBonus);
}

export interface RetrieveOptions {
  topK?: number;
  hybrid?: boolean;
  rerank?: boolean;
}

export function retrieveChunks(
  query: string,
  chunks: readonly RagChunk[],
  options: RetrieveOptions = {},
): RagResult[] {
  const topK = options.topK ?? 4;
  const hybrid = options.hybrid ?? true;
  const rerank = options.rerank ?? true;
  const queryTokens = tokenize(query);
  const idf = buildIdf(chunks);
  const queryVec = embedTokens(queryTokens, idf);
  const docsById = new Map(RAG_DOCS.map((doc) => [doc.id, doc]));

  const results: RagResult[] = chunks.map((chunk) => {
    const semantic = Math.max(
      0,
      Math.min(
        1,
        cosineSimilarity(
          queryVec,
          embedTokens(tokenize(`${chunk.title} ${chunk.text}`), idf),
        ),
      ),
    );
    const keyword = keywordScore(queryTokens, chunk, docsById);
    let score = hybrid ? semantic * 0.58 + keyword * 0.42 : semantic;
    if (rerank) {
      const queryPhrase = queryTokens.join(' ');
      const chunkLower = chunk.text.toLowerCase();
      const exactPhrase = queryPhrase.length > 8 && chunkLower.includes(queryPhrase);
      if (exactPhrase) score += 0.12;
      if (queryTokens.some((token) => chunk.title.toLowerCase().includes(token))) {
        score += 0.05;
      }
    }
    return { ...chunk, score, semantic, keyword };
  });

  return results
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return a.id.localeCompare(b.id);
    })
    .slice(0, topK);
}

export function buildExtractiveAnswer(
  query: string,
  results: readonly RagResult[],
): RagAnswer {
  const queryTokens = new Set(tokenize(query));
  const snippets: RagSnippet[] = [];
  const seenDocs = new Set<string>();

  for (const result of results.slice(0, 4)) {
    if (seenDocs.has(result.docId)) continue;
    if (snippets.length > 0 && result.score < 0.35) break;
    const sentences = result.text
      .split(/(?<=[.!?])\s+/)
      .map((sentence) => sentence.trim())
      .filter(Boolean);
    const complete = sentences.filter((sentence) => /[.!?]["')\]]?$/.test(sentence));
    const candidates = complete.length > 0 ? complete : sentences;
    let best = '';
    let bestHits = 0;
    for (const sentence of candidates) {
      const tokens = tokenize(sentence);
      const hits = tokens.filter((token) => queryTokens.has(token)).length;
      if (hits > bestHits) {
        bestHits = hits;
        best = sentence;
      }
    }
    seenDocs.add(result.docId);
    if (best && bestHits > 0) {
      snippets.push({
        text: best,
        sourceTitle: result.title,
        docId: result.docId,
        chunkId: result.id,
      });
    }
    if (snippets.length >= 2) break;
  }

  const context = results.map((result) => result.text).join(' ');
  const grounded =
    results.length > 0 &&
    results[0].score > 0.14 &&
    snippets.length > 0 &&
    (results[0].keyword > 0 || results[0].semantic > 0.22);
  return {
    snippets: grounded ? snippets : [],
    tokensEstimate: estimateTokens(context),
    grounded,
  };
}
