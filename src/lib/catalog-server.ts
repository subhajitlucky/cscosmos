import { topics } from '@/data/topics';
import type { CatalogItem } from './catalog';

let cachedCatalog: CatalogItem[] | null = null;

export function getCatalog(): CatalogItem[] {
  if (!cachedCatalog) {
    cachedCatalog = topics.map((topic) => ({
      slug: topic.slug,
      name: topic.name,
      domain: topic.domain,
      status: topic.status,
      difficulty: topic.difficulty,
      estimatedMinutes: topic.estimatedMinutes,
      tags: topic.tags,
      prerequisites: topic.prerequisites,
      related: topic.related,
      canonicalPath: topic.canonicalPath,
      shortDescription: topic.shortDescription,
    }));
  }
  return cachedCatalog;
}
