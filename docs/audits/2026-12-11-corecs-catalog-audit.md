# CSCosmos — CoreCS Catalog Audit (rename / merge / remove / add)

**Date:** 2026-12-11 · **Commit:** `4cc8ae1`
**Scope:** all 18 CoreCS topics (6 active, 12 coming-soon) in `src/data/topics.ts`,
cross-checked against engine scopes, `topic-meta.ts`, prerender manifests, and
per-topic audits #1–#3 (`2026-12-11-corecs-audit.md` §§1–3). Active #4–#6 were
scope-checked (routes/files) for this pass; their full one-by-one audits are pending.

## Baseline (verified via registry import)

258 topics site-wide; CoreCS owns **18**: 6 active (5 engines + 1 module), 12 coming-soon,
0 cross-listed-in. Coming-soon entries are catalog-time generated (`createTopic`):
name + explicit slug + auto meta. Every coming-soon topic carries filler metadata
(60 min / advanced / tag `corecs`) except `computer-architecture-cpu-caches`, and every
CoreCS topic has **empty prerequisites** — including actives. The one wired prerequisite
anywhere is `dbms → sqlcosmos`, which points backwards (foundations should precede the
fullstack SQL engine, not require it).

---

## 1. Rename (slugs — all coming-soon, so renames are near-free now)

Active slugs are established URLs with inbound links — leave them. The coming-soon
auto-slugs are 40–55 characters and break the sibling style (`dbms`, `c-programming`):

| Current slug | Proposed slug | Why |
|---|---|---|
| `memory-allocators-and-virtual-memory-malloc-paging` | `memory-allocators` | Scope is allocator internals once merged/trimmed (see §2); VM/paging already owned by `operating-systems` |
| `theory-of-computation-automata-languages-complexity` | `theory-of-computation` | Topic named exactly that; suffix is syllabus detail, not identity |
| `quantum-computing-internals-qubits-gates-circuits` | `quantum-computing` | Same |
| `computational-biology-and-bioinformatics-crispr-alphaifold` | `computational-biology` | Same (absorbs DNA storage, §2) |
| `gpu-architecture-and-parallelism-cuda-simd-shaders` | `gpu-architecture` | Same |
| `formal-methods-and-tla-the-math-of-correctness` | `formal-methods` | Same |
| `compilers-and-runtime-internals-ast-bytecode` | `compilers-runtimes` | Becomes the merged toolchain topic (§2) |
| `computer-architecture-cpu-caches` | `computer-architecture` | `-cpu-caches` is a chapter, not the topic; absorbs RISC-V (§2) |

Add legacy 308s from old slugs → new canonicals when renaming (the `moduleRedirects`
pattern in `next.config.ts` already exists for exactly this), because coming-soon pages
are already prerendered and linked from `/topics` and the domain hub.

**Display names:** keep active names as-is (`fundamentals-of-it` slug is fine; its
"MS Office" chapter is a curriculum-standards artifact — retitle the display name only
if a future content pass removes that chapter). No active renames recommended.

## 2. Merge (4 standalone topics → absorbed)

| Absorbed topic | Into | Rationale |
|---|---|---|
| `linkers-loaders-and-executables-elf-pe` | `compilers-runtimes` (back half) | Link/load is literally the final pipeline stage (source → AST → codegen → object → link → load → run). A standalone topic would re-teach the pipeline front half or float context-free. As compilers' last act it shares all setup with `program-cosmos`'s executable-pipeline lesson. |
| `java-and-jvm-internals-garbage-collection-bytecode` | `compilers-runtimes` (runtime case studies) | Bytecode+GC is one runtime implementation; CPython/JS engines make a comparative second half. Standalone JVM overlaps compilers on bytecode/AST chapters for ~40% of its length. (If Java demand later justifies it, it can re-split — catalog entries are cheap to re-add.) |
| `risc-v-and-custom-silicon-open-hardware` | `computer-architecture` (ISA case-study module) | RISC-V is an ISA case study — exactly one module inside an architecture topic (pipelining/caches taught on x86/ARM, judged against RISC-V). Standalone duplicates the architecture spine. |
| `dna-storage-and-molecular-computing` | `computational-biology` (chapter) | Audience for a standalone DNA-storage topic is vanishingly small vs bioinformatics proper (AlphaFold/CRISPR/search). One honest chapter inside a broader topic. **If forced to cut catalog breadth, cut this pairing entirely** — it's the most fringe pair in CoreCS. |

Resulting merged topics:
- **`compilers-runtimes`** — "Compilers & Runtimes (AST, Codegen, Linkers, JVM)":
  front-end → optimisation → linking/loading (ELF/PE) → runtime case studies (JVM/GC,
  CPython, V8). The toolchain as one story.
- **`computer-architecture`** — CPU/pipelines/caches coherence + RISC-V case study.
- **`computational-biology`** — sequence algorithms, AlphaFold-era structure prediction,
  CRISPR screening computation, DNA data storage as the exotic-storage chapter.

## 3. Remove (standalone entries retired by the merges above)

| Remove | Disposition |
|---|---|
| `linkers-loaders-and-executables-elf-pe` | → `compilers-runtimes` back half |
| `java-and-jvm-internals-garbage-collection-bytecode` | → `compilers-runtimes` case studies |
| `risc-v-and-custom-silicon-open-hardware` | → `computer-architecture` case-study module |
| `dna-storage-and-molecular-computing` | → `computational-biology` chapter (or remove both bio topics if trimming fringe) |

No other removals recommended. `quantum-computing` survives as an elective: qubit/gate
state-vector visualization is unusually visualizer-native, and curiosity traffic is real.
`formal-methods` survives for the same reason (state-graphs are made to be drawn).

## 4. Add (4 new topics — gaps in the CS core spine)

| Proposed topic | Slug | Gap it closes |
|---|---|---|
| **Discrete Mathematics** (logic, sets, relations, graph theory, combinatorics, recurrence) | `discrete-mathematics` | The math spine. Today only Boolean algebra (inside fundamentals-of-it) carries it — DSA, theory-of-computation, and AI all presuppose it. Graph explorer + truth-table labs are natural fits. |
| **Probability & Statistics for CS** (distributions, Bayes, expectation/variance, inference intuition) | `probability-statistics` | The 97-topic AI domain's unlisted prerequisite. Monte-Carlo/visual sampling labs fit the engine pattern perfectly. |
| **Digital Logic** (gates→adders→flip-flops→FSMs, Karnaugh minimisation) | `digital-logic` | Hardware spine between fundamentals-of-it (Boolean algebra chapter) and computer-architecture. Currently gates appear only as one fundamentals lab; sequential circuits have no home. |
| **Computer Networks Fundamentals** (models, addressing, routing, congestion intuition) | `computer-networks` | The stack currently jumps from nothing → TCP/IP *internals* module → fullstack HTTP. A foundations engine makes the three layers (fundamentals → TCP/IP module → webprotocols) a coherent ladder instead of a cliff. |

Not recommended despite fashionability: a standalone "AI/ML foundations" in CoreCS — that
territory belongs to the `ai` domain (97 coming-soon); CoreCS should supply its
prerequisites (discrete math + probability, above), not duplicate it.

## 5. Resulting CoreCS catalog (18 → 18, rebalanced)

**Active (6, unchanged):** fundamentals-of-it · program-cosmos · operating-systems ·
c-programming · computer-networks-internals-tcpip (module) · dbms

**Coming-soon (12):**
1. `computer-architecture` *(renamed; +RISC-V case study)*
2. `digital-logic` *(new)*
3. `memory-allocators` *(renamed/rescoped: heap internals only — bins, fragmentation, mmap threshold; VM stays with operating-systems)*
4. `compilers-runtimes` *(renamed; absorbs linkers/loaders + JVM)*
5. `discrete-mathematics` *(new)*
6. `theory-of-computation` *(slug shortened)*
7. `computer-networks` *(new — fundamentals layer under the TCP/IP module)*
8. `probability-statistics` *(new)*
9. `gpu-architecture` *(slug shortened)*
10. `quantum-computing` *(slug shortened; elective)*
11. `computational-biology` *(slug shortened; absorbs DNA storage)*
12. `formal-methods` *(slug shortened)*

Same size, but: every slug ≤ 22 chars, zero duplicate-scope topics, the memory story is
split cleanly three ways (program-cosmos intro → architecture caches → allocators heap
internals, with VM owned by operating-systems), and the two missing CS pillars (discrete
math, probability) exist.

## 6. Metadata hygiene (do alongside the above)

- Regenerate filler meta for kept coming-soon topics (real difficulty/minutes/tags) —
  currently all identical 60-min/advanced/`corecs` placeholders; `computer-architecture`
  shows the intended pattern (real tags + related).
- Wire prerequisite chains: fundamentals-of-it → program-cosmos → digital-logic →
  computer-architecture → operating-systems → compilers-runtimes; discrete-mathematics →
  theory-of-computation + DSA; probability-statistics → ai domain. Fix inverted
  `dbms → sqlcosmos` prerequisite (make sqlcosmos reference dbms instead).
- Keep slug renames behind 308 legacy redirects (§1).

## 7. Suggested build order for the coming-soon twelve

By dependency + visualizer payoff: digital-logic → computer-architecture →
memory-allocators → compilers-runtimes → discrete-mathematics →
computer-networks → theory-of-computation → probability-statistics →
gpu-architecture → formal-methods → quantum-computing → computational-biology.
