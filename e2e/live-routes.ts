import { topics } from '../src/data/topics';

type Route = { name: string; path: string };

export const livePaths = new Set(
  topics.filter(topic => topic.status === 'active').map(topic => topic.canonicalPath),
);

// Keep named lesson and regression cases while covering newly published topics automatically.
export function withLiveTopics(routes: readonly Route[]): Route[] {
  const covered = new Set(routes.map(route => route.path));
  const extra = [...livePaths]
    .filter(path => !covered.has(path))
    .map(path => ({ name: path.split('/').at(-1)!, path }));
  return [...routes, ...extra];
}
