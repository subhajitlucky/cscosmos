// Curriculum spec: exactly 20 problems per chapter (140 total). These constants are
// load-bearing inputs to data/problems.ts, which slices seeds to the per-chapter
// target and throws at build time if seed counts or the merged total drift from
// them — so the duplication is guarded, not merely asserted in tests.
export const IT_PROBLEM_COUNT = 140;

export const IT_PROBLEM_COUNTS_BY_CHAPTER: Record<string, number> = {
  'computer-organization': 20,
  'memory-storage': 20,
  'number-systems': 20,
  'boolean-algebra': 20,
  microprocessors: 20,
  'computer-software': 20,
  'ms-office': 20,
};
