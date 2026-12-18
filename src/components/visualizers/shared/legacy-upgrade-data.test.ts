import { describe, expect, it } from 'vitest';
import { BROWSER_PROBLEMS } from '../browseruniverse/data/problems';
import { REACT_CLINIC_CASES } from '../reactcosmos/data/problems';
import { EDGE_INCIDENTS } from '../nextjscosmos/lib/problems-data';
import { API_REVIEW_CASES } from '../apiviz/data/problems';
import { VUE_CLINIC_CASES } from '../vuecosmos/data/problems';
import { SVELTE_FORGE_TRIALS } from '../sveltecosmos/data/problems';
import { TAILWIND_SHELF_PUZZLES } from '../tailwindcosmos/data/problems';
import { GO_HARBOR_DRILLS } from '../golangviz/data/problems-data';
import { FASTAPI_TRANSIT_DRILLS } from '../fastapicosmos/data/problems';

type PracticeItem = {
  id: string;
  title: string;
  prompt?: string;
  problem?: string;
  options: string[];
  answer: number;
  explanation: string;
};

const suites: { name: string; items: PracticeItem[] }[] = [
  { name: 'browseruniverse forensics', items: BROWSER_PROBLEMS },
  { name: 'reactcosmos clinic', items: REACT_CLINIC_CASES },
  { name: 'nextjscosmos incidents', items: EDGE_INCIDENTS },
  { name: 'apiviz contract reviews', items: API_REVIEW_CASES },
  { name: 'vuecosmos clinic', items: VUE_CLINIC_CASES },
  { name: 'sveltecosmos forge trials', items: SVELTE_FORGE_TRIALS },
  { name: 'tailwindcosmos shelf puzzles', items: TAILWIND_SHELF_PUZZLES },
  { name: 'golangviz harbor drills', items: GO_HARBOR_DRILLS },
  { name: 'fastapicosmos transit drills', items: FASTAPI_TRANSIT_DRILLS },
];

describe('legacy Full Stack upgraded practice data', () => {
  for (const suite of suites) {
    describe(suite.name, () => {
      it('contains 12 unique, well-formed items with valid answers', () => {
        expect(suite.items).toHaveLength(12);
        const ids = new Set(suite.items.map((item) => item.id));
        expect(ids.size).toBe(suite.items.length);

        for (const item of suite.items) {
          expect(item.title.length).toBeGreaterThan(8);
          expect((item.prompt ?? item.problem ?? '').length).toBeGreaterThan(12);
          expect(item.options.length).toBeGreaterThanOrEqual(3);
          expect(item.answer).toBeGreaterThanOrEqual(0);
          expect(item.answer).toBeLessThan(item.options.length);
          expect(item.explanation.length).toBeGreaterThan(30);
          expect(item.options.every((option) => option.trim().length >= 5)).toBe(true);
        }
      });
    });
  }
});
