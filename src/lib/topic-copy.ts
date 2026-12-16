import type { DomainKey } from "@/data/domains";
import type { TopicDifficulty } from "@/data/topic-meta";

export interface TopicCardCopy {
  summary: string;
  /** True when the card had to synthesize copy from topic metadata. */
  isFallback: boolean;
}

export interface TopicCopySource {
  name: string;
  domain: DomainKey;
  difficulty: TopicDifficulty;
  shortDescription?: string;
  tags?: string[];
  /** Optional editorial fields, preferred over shortDescription when present. */
  description?: string;
  summary?: string;
}

const BOILERPLATE_DETECT = /\binteractive\s+visuali[sz]ation\s+and\s+learning\s+module\b/i;
const BOILERPLATE_PHRASE =
  /\binteractive\s+visuali[sz]ation\s+and\s+learning\s+module\b/gi;
const BOILERPLATE_SENTENCE =
  /\binteractive\s+visuali[sz]ation\s+and\s+learning\s+module\b[^.!?]*[.!?]?/gi;

const DOMAIN_COPY: Record<DomainKey, { label: string; trait: string }> = {
  fullstack: { label: "full-stack", trait: "web platform, end to end" },
  dsa: { label: "algorithms", trait: "step-by-step traces" },
  web3: { label: "Web3", trait: "on-chain mechanics" },
  security: { label: "security", trait: "attack-and-defense labs" },
  ai: { label: "AI", trait: "model and math intuition" },
  corecs: { label: "core CS", trait: "hardware-to-software fundamentals" },
  devops: { label: "DevOps", trait: "deploy-and-operate workflows" },
  advanced: { label: "systems", trait: "architecture trade-offs" },
};

const DIFFICULTY_LABELS: Record<TopicDifficulty, string> = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
};

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function tidyCopy(text: string): string {
  return text
    .replace(/\s+/g, " ")
    .replace(/\s+([,.;:!?])/g, "$1")
    .replace(/^[\s—–:;,.-]+/, "")
    .replace(/([.!?])(?:\s*[.!?])+/g, "$1")
    .trim();
}

/** True when the text contains the generic catalog boilerplate phrase. */
export function hasBoilerplateDescription(text: string | null | undefined): boolean {
  if (!text) return false;
  return BOILERPLATE_DETECT.test(text);
}

/**
 * Removes the generic catalog boilerplate sentence while preserving any
 * meaningful remainder. Text without boilerplate is returned untouched
 * (apart from outer whitespace).
 */
export function cleanTopicDescription(
  description: string | null | undefined,
  topicName?: string,
): string {
  if (!description) return "";
  const trimmed = description.trim();
  if (!hasBoilerplateDescription(trimmed)) return trimmed;

  let cleaned: string;
  if (topicName?.trim()) {
    // Remove the phrase together with an exact "for <topic name>" tail so topic
    // names containing colons or parentheses are consumed intact.
    const nameAware = new RegExp(
      `\\binteractive\\s+visuali[sz]ation\\s+and\\s+learning\\s+module(?:\\s+for\\s+${escapeRegExp(topicName.trim())})?[.!?]?`,
      "gi",
    );
    cleaned = trimmed.replace(nameAware, " ");
  } else {
    cleaned = trimmed.replace(BOILERPLATE_PHRASE, " ");
  }

  // If the phrase was followed by "for <something>" we could not match exactly,
  // drop that stub up to the first sentence boundary.
  const leftoverFor = cleaned.match(/^\s*for\s+[^.!?]*[.!?]?\s*/i);
  if (leftoverFor) {
    cleaned = cleaned.slice(leftoverFor[0].length);
  }

  // Fallback for a phrase that appeared without the exact name match: drop the
  // rest of that boilerplate sentence.
  if (cleaned === trimmed) {
    cleaned = trimmed.replace(BOILERPLATE_SENTENCE, " ");
  }

  const tidied = tidyCopy(cleaned);
  return /[A-Za-z0-9]/.test(tidied) ? tidied : "";
}

function splitTopicName(name: string): { title: string; detail: string } {
  const trimmed = name.trim();
  const parenthetical = trimmed.match(/^(.+?)\s*\(([^()]*)\)\s*$/);
  if (parenthetical) {
    return { title: parenthetical[1].trim(), detail: parenthetical[2].trim() };
  }
  return { title: trimmed, detail: "" };
}

function conciseFocus(title: string): string {
  const cleaned = title.replace(/\s+Visualizer$/i, "").trim() || title.trim();
  const maxLength = 44;
  if (cleaned.length <= maxLength) return cleaned;

  const clause = cleaned.split(/:\s+/, 1)[0].trim();
  if (clause.length <= maxLength) return clause;

  let result = "";
  for (const word of clause.split(/\s+/)) {
    const candidate = result ? `${result} ${word}` : word;
    if (candidate.length > maxLength) break;
    result = candidate;
  }
  return result || clause.slice(0, maxLength).trim();
}

function buildFallbackSummary(topic: TopicCopySource): string {
  const { title, detail } = splitTopicName(topic.name);
  const difficulty = DIFFICULTY_LABELS[topic.difficulty] ?? topic.difficulty;
  const domain = DOMAIN_COPY[topic.domain] ?? {
    label: topic.domain,
    trait: "interactive walkthrough",
  };
  const focus = detail || conciseFocus(title);
  return `${difficulty} ${domain.label} topic: ${focus} — ${domain.trait}.`;
}

/**
 * Returns concise, non-boilerplate card copy for a topic. Meaningful editorial
 * descriptions are preserved verbatim; boilerplate-only descriptions are
 * replaced by metadata-derived copy.
 */
export function getTopicCardCopy(topic: TopicCopySource): TopicCardCopy {
  const candidates = [topic.description, topic.summary, topic.shortDescription];
  for (const candidate of candidates) {
    if (!candidate) continue;
    const cleaned = cleanTopicDescription(candidate, topic.name);
    if (cleaned) {
      return { summary: cleaned, isFallback: false };
    }
  }
  return { summary: buildFallbackSummary(topic), isFallback: true };
}
