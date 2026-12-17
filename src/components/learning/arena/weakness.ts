// Client-side weak-area derivation from local mastery, notes, and arena history.
// Everything stays in the browser; only capped topic/domain hints are sent to
// the server when a session starts/answers.

import type { ArenaCatalogMeta, ArenaWeakHints } from "@/lib/arena";
import type { LearningState } from "@/lib/local-learning";
import { calculateTopicMastery, type ReviewStore } from "@/lib/mastery";
import type { ArenaHistoryEntry } from "./arena-storage";

export interface WeakTopicInsight {
  slug: string;
  title: string;
  domain: string;
  domainName: string;
  path: string;
  strength: number;
  missedCount: number;
  masteryScore: number;
  reason: string;
}

export interface WeakDomainInsight {
  key: string;
  name: string;
  strength: number;
  missedCount: number;
}

export interface WeakAreasSignals {
  visited: number;
  completed: number;
  reviews: number;
  notes: number;
  sessions: number;
  recentMistakes: number;
}

export interface WeakAreasResult {
  hints: ArenaWeakHints;
  topicInsights: WeakTopicInsight[];
  domainInsights: WeakDomainInsight[];
  signals: WeakAreasSignals;
  hasSignals: boolean;
}

const MAX_TOPIC_INSIGHTS = 8;
const MAX_DOMAIN_INSIGHTS = 4;

export function computeWeakAreas(input: {
  topics: ArenaCatalogMeta["topics"];
  domains: ArenaCatalogMeta["domains"];
  learning: LearningState;
  reviews: ReviewStore;
  notes: Record<string, string>;
  history: ArenaHistoryEntry[];
  now: number;
}): WeakAreasResult {
  const { topics, domains, learning, reviews, notes, history, now } = input;

  const missedTopicStats = new Map<string, { count: number; weight: number }>();
  const missedDomainStats = new Map<string, { count: number; weight: number }>();
  let recentMistakes = 0;

  history.forEach((entry, index) => {
    const recencyWeight = Math.max(1, 4 - Math.min(index, 3));
    for (const missed of entry.missed) {
      recentMistakes += 1;
      const topicStat = missedTopicStats.get(missed.topicSlug) ?? { count: 0, weight: 0 };
      topicStat.count += 1;
      topicStat.weight += recencyWeight;
      missedTopicStats.set(missed.topicSlug, topicStat);

      const domainStat = missedDomainStats.get(missed.domain) ?? { count: 0, weight: 0 };
      domainStat.count += 1;
      domainStat.weight += recencyWeight;
      missedDomainStats.set(missed.domain, domainStat);
    }
  });

  const visitedCount = Object.values(learning.visited).filter(
    (value) => typeof value === "number" && Number.isFinite(value) && value > 0
  ).length;
  const completedCount = Array.isArray(learning.completed) ? learning.completed.length : 0;
  const reviewCount = Object.keys(reviews.reviews ?? {}).length;
  const noteCount = Object.values(notes).filter(
    (text) => typeof text === "string" && text.trim().length > 0
  ).length;

  const topicInsights: WeakTopicInsight[] = [];

  for (const topic of topics) {
    if (topic.count <= 0) continue;
    const mastery = calculateTopicMastery(topic.slug, learning, reviews, now);
    const missedStat = missedTopicStats.get(topic.slug);
    const missedCount = missedStat?.count ?? 0;
    const hasNote = typeof notes[topic.slug] === "string" && notes[topic.slug].trim().length > 0;
    const engaged =
      mastery.visited ||
      mastery.completed ||
      mastery.reps > 0 ||
      hasNote ||
      missedCount > 0;

    if (!engaged) continue;
    if (missedCount === 0 && mastery.score >= 80 && mastery.lapses === 0 && !mastery.reviewDue) {
      continue;
    }

    let strength = 0;
    if (missedCount > 0) {
      strength += 35 + (missedStat?.weight ?? 0) * 8;
    }
    strength += Math.max(0, 100 - mastery.score) * 0.35;
    if (mastery.lapses > 0) strength += Math.min(20, mastery.lapses * 6);
    if (mastery.reviewDue) strength += 5;
    if (mastery.visited && !mastery.completed) strength += 4;
    if (hasNote && !mastery.completed) strength += 2;
    if (strength <= 0) continue;

    let reason: string;
    if (missedCount > 0) {
      reason =
        missedCount === 1
          ? `Missed in a recent arena session · ${mastery.score}% mastery`
          : `Missed ${missedCount}× in recent arena sessions · ${mastery.score}% mastery`;
    } else if (mastery.reviewDue) {
      reason = `Spaced review due · ${mastery.score}% mastery`;
    } else if (mastery.lapses > 0) {
      reason = `${mastery.lapses} lapse${mastery.lapses === 1 ? "" : "s"} · ${mastery.score}% mastery`;
    } else if (mastery.visited && !mastery.completed) {
      reason = `Visited but not completed · ${mastery.score}% mastery`;
    } else if (mastery.completed) {
      reason = `Completed · ${mastery.score}% mastery — reinforce retention`;
    } else if (hasNote) {
      reason = `Has notes, not yet mastered · ${mastery.score}% mastery`;
    } else {
      reason = `Low local mastery · ${mastery.score}%`;
    }

    topicInsights.push({
      slug: topic.slug,
      title: topic.title,
      domain: topic.domain,
      domainName: topic.domainName,
      path: topic.path,
      strength,
      missedCount,
      masteryScore: mastery.score,
      reason,
    });
  }

  topicInsights.sort(
    (a, b) =>
      b.strength - a.strength ||
      b.missedCount - a.missedCount ||
      a.slug.localeCompare(b.slug)
  );
  const topTopics = topicInsights.slice(0, MAX_TOPIC_INSIGHTS);

  const domainStrength = new Map<string, { strength: number; missedCount: number }>();
  for (const domain of domains) {
    domainStrength.set(domain.key, { strength: 0, missedCount: 0 });
  }
  for (const insight of topicInsights) {
    const bucket = domainStrength.get(insight.domain) ?? { strength: 0, missedCount: 0 };
    bucket.strength += insight.strength;
    bucket.missedCount += insight.missedCount;
    domainStrength.set(insight.domain, bucket);
  }
  for (const [domain, stat] of missedDomainStats) {
    const bucket = domainStrength.get(domain) ?? { strength: 0, missedCount: 0 };
    bucket.strength += 35 + stat.weight * 8;
    bucket.missedCount += stat.count;
    domainStrength.set(domain, bucket);
  }

  const domainInsights: WeakDomainInsight[] = domains
    .map((domain) => ({
      key: domain.key,
      name: domain.name,
      strength: domainStrength.get(domain.key)?.strength ?? 0,
      missedCount: domainStrength.get(domain.key)?.missedCount ?? 0,
    }))
    .filter((domain) => domain.strength > 0)
    .sort((a, b) => b.strength - a.strength || a.key.localeCompare(b.key))
    .slice(0, MAX_DOMAIN_INSIGHTS);

  const signals: WeakAreasSignals = {
    visited: visitedCount,
    completed: completedCount,
    reviews: reviewCount,
    notes: noteCount,
    sessions: history.length,
    recentMistakes,
  };

  const hasSignals = topicInsights.length > 0 || domainInsights.length > 0 || recentMistakes > 0;

  return {
    hints: {
      weakTopics: topTopics.map((insight) => insight.slug),
      weakDomains: domainInsights.map(
        (insight) => insight.key
      ) as ArenaWeakHints["weakDomains"],
    },
    topicInsights: topTopics,
    domainInsights,
    signals,
    hasSignals,
  };
}
