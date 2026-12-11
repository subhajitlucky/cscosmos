import type { DigitalLesson } from './types';

export const gatesLesson: DigitalLesson = {
  chapterId: 'gates-truth-tables',
  hook: 'Every computer you have ever used is, at the bottom, billions of tiny switches voting on bits.',
  plainEnglish:
    'A gate is a rule for combining on/off signals. Feed it two switches and it decides the output switch by a fixed rule you can write as a complete table.',
  objectives: [
    'Read and build truth tables for the seven basic gates',
    'Explain why NAND (and NOR) alone can build any circuit',
    'Treat a truth table as a complete, unambiguous specification',
  ],
  sections: [
    {
      title: 'Bits are signals first, numbers second',
      body:
        'A digital signal is a voltage in one of two bands: logic 1 (high, near the supply voltage) and logic 0 (low, near ground). Gates do not know arithmetic — they respond to voltage bands. The abstraction \u201cbit = 0 or 1\u201d is a contract: stay inside the valid bands and the gate\u2019s Boolean behaviour is guaranteed. Everything in computing — memory contents, arithmetic, control flow — is built by composing this one contract.',
    },
    {
      title: 'The seven gates and their truth tables',
      body:
        ' AND requires all inputs high; OR requires any; XOR requires exactly one (odd parity); NAND and NOR are their negations. NOT inverts its single input. A truth table enumerates every input combination — for n inputs there are 2^n rows — so a table is not an illustration of the function, it IS the function.',
      code: `A B | AND OR NAND NOR XOR XNOR
0 0 |  0   0   1    1   0   1
0 1 |  0   1   1    0   1   0
1 0 |  0   1   1    0   1   0
1 1 |  1   1   0    0   0   1
NOT A = ¬A        BUF A = A`,
    },
    {
      title: 'Universal gates: NAND builds everything',
      body:
        'Tie a NAND\u2019s inputs together and it becomes NOT. NAND a NOT with itself twice and you have AND; De Morgan turns NAND networks into ORs by swapping gate types and pushing bubbles. NOR is equally universal. This is not a parlour trick: entire CPUs have been built from NAND-only (and NOR-only) gate libraries because one gate type simplifies fabrication, cell libraries, and the tools that map logic to silicon. When a datasheet says \u201cthis ASIC uses a NAND-only standard-cell library\u201d, this is the algebra that makes it possible.',
      code: `NOT A  = NAND(A, A)
AND    = NOT(NAND(A, B))
OR     = NAND(NOT A, NOT B)      # De Morgan dual
XOR    = NAND( NAND(A, NAND(A,B)), NAND(B, NAND(A,B)) )  # 4 NANDs`,
    },
    {
      title: 'Truth tables as specifications',
      body:
        'Engineers specify combinational blocks (adders, decoders, comparators) as truth tables first, because the table is checkable: every input case has a decided output, no prose ambiguity survives. Testing a gate-level implementation then means verifying it against the table row by row — exhaustive for small blocks, and the seed for formal equivalence checks at scale. When a spec is prose, the table is what the prose forgot to say.',
    },
  ],
  keyTakeaways: [
    'A gate is a total function on bits; its truth table is the complete definition (2^n rows for n inputs).',
    'NAND (and NOR) alone are functionally complete — any Boolean function can be built from one gate type.',
    'XOR is addition without carry; XNOR is equality detection — both recur everywhere in arithmetic and checking.',
  ],
  pitfalls: [
    'Reading NAND as \u201cnot-AND only when both are 1\u201d is right, but drawing a NAND as an AND with a bubble is where most student errors breed — the bubble is part of the gate, not an afterthought.',
    'Confusing XOR with OR: OR accepts the 1,1 row; XOR rejects it. Parity and arithmetic both break if conflated.',
  ],
  focusPoints: [
    'Memorise the 2-input tables cold; derive the rest',
    'Bubble pushing = De Morgan in graphical form',
    '2^n rows: exhaustive tables stop at ~6 inputs, which is why minimization exists',
  ],
  quiz: [
    {
      question: 'Which single gate type can implement NOT, AND and OR by itself?',
      options: ['XOR', 'NAND', 'BUF', 'XNOR'],
      answer: 1,
      explanation: 'NAND with tied inputs is NOT; invert NAND outputs for AND; De Morgan gives OR. NOR is the other universal gate.',
    },
    {
      question: 'A 3-input function\u2019s truth table has how many rows?',
      options: ['3', '6', '8', '9'],
      answer: 2,
      explanation: 'Every input combination: 2^3 = 8 rows. n inputs → 2^n rows, always.',
    },
    {
      question: 'XOR output is 1 exactly when the inputs are:',
      options: ['Both 1', 'At least one 1', 'Different from each other', 'Both 0'],
      answer: 2,
      explanation: 'XOR is odd parity: 01 and 10 give 1; 00 and 11 give 0. It detects inequality.',
    },
  ],
};

export const booleanAlgebraLesson: DigitalLesson = {
  chapterId: 'boolean-algebra',
  hook: 'Boolean algebra is ordinary algebra for switches — with rules that let you rewrite circuits before you build them.',
  plainEnglish:
    'Boolean algebra manipulates logic expressions with proven rewrite rules, the way school algebra simplifies equations — shrinking circuits before anyone draws a wire.',
  objectives: [
    'Apply the core postulates and theorems to simplify SOP expressions',
    'Convert between sum-of-products and product-of-sums via De Morgan',
    'Use minterm/maxterm canonical forms to move between tables and formulas',
  ],
  sections: [
    {
      title: 'Postulates: the rules of 0 and 1',
      body:
        'Boolean algebra rests on the same skeleton as ordinary algebra (closure, identity 0/1 for ∨/∧, commutativity, distributivity) but with duality: every theorem stays true if you swap ∧↔∨ and 0↔1. Idempotence (A·A = A), annihilation (A·0 = 0, A+1 = 1), and complement (A·¬A = 0, A+¬A = 1) do most daily work. Unlike arithmetic there is no subtraction or division — everything is expressed with AND/OR/NOT.',
    },
    {
      title: 'De Morgan and bubble pushing',
      body:
        '¬(A·B) = ¬A + ¬B and ¬(A+B) = ¬A·¬B. In circuit diagrams the theorem is graphical: swapping a gate\u2019s type (AND↔OR) while adding (or removing) bubbles on every terminal preserves the function. Bubble pushing is how NAND-only and NOR-only realizations are derived mechanically, and how active-low signals are converted without redrawing logic.',
      code: `¬(A · B) = ¬A + ¬B        # NAND = bubbled OR inputs
¬(A + B) = ¬A · ¬B        # NOR  = bubbled AND inputs

F = ¬(A · (B + ¬C))
  = ¬A + ¬(B + ¬C)        # push outer bubble
  = ¬A + ¬B · C           # push again`,
    },
    {
      title: 'Canonical forms: minterms and maxterms',
      body:
        'A minterm is an AND of all variables (each in true or complemented form) that is 1 for exactly one input row; a function\u2019s SOP canonical form ORs its 1-row minterms (Σm notation). Maxterms dualize: ORs that are 0 for exactly one row, ANDed for POS. Any function has exactly one canonical SOP and one canonical POS — the truth table in formula clothing. Canonical forms are usually too big to build; libraries simplify or convert to XOR forms (e.g. Reed–Muller) where that pays.',
      code: `F(A,B) = Σm(1, 3)        # rows where F=1
       = ¬A·B + A·B          # minterms m1, m3
       = B                   # simplify: consensus/absorption
POS: F(A,B) = ΠM(0, 2)      # rows where F=0, as maxterms`,
    },
    {
      title: 'Working theorems: absorption, consensus, redundancy',
      body:
        'Absorption (A + A·B = A), the combining theorem (A·B + A·¬B = A), and the consensus theorem (A·B + ¬A·C + B·C = A·B + ¬A·C, the B·C term is redundant) are the workhorses. Consensus matters beyond shrinking: redundant terms are what hazard analysis and two-level minimization manipulate. The algebraic method\u2019s weakness is judgement — which rule fires next is not algorithmic — which is precisely the gap Karnaugh maps and Quine–McCluskey later fill.',
      code: `A·B + A·¬B = A                 # combining
A + A·B = A                      # absorption (duality: A·(A+B) = A)
A·B + ¬A·C + B·C = A·B + ¬A·C    # consensus: B·C is covered`,
    },
  ],
  keyTakeaways: [
    'De Morgan + bubble pushing converts between AND/OR/NAND/NOR realizations mechanically.',
    'Σm (SOP) and ΠM (POS) canonical forms are truth tables in formula form — exact but bloated.',
    'Absorption, combining, and consensus are the daily simplification toolkit; all follow from the postulates.',
  ],
  pitfalls: [
    'Distributing over + incorrectly: A·(B+C) = A·B + A·C is valid in Boolean algebra (unlike arithmetic intuition about precedence confusion) — but (A+B)·(A+C) ≠ A+B·C in general.',
    'Assuming a simplified expression is a different function: algebraic rewrites preserve the truth table exactly, or the rewrite was wrong.',
  ],
  focusPoints: [
    'Duality doubles every theorem you learn',
    'Bubble pushing is De Morgan you can draw',
    'Canonical forms are starting points for minimization, not deliverables',
  ],
  quiz: [
    {
      question: 'Simplify: A·B + A·¬B = ?',
      options: ['B', 'A', 'A·B', '1'],
      answer: 1,
      explanation: 'Combining theorem: factor A and use B + ¬B = 1. Result is exactly A.',
    },
    {
      question: 'De Morgan: ¬(A ∨ B) equals:',
      options: ['¬A ∨ ¬B', '¬A · ¬B', 'A · B', '¬A · B'],
      answer: 1,
      explanation: 'Negation distributes through OR by flipping the operator to AND and negating each term.',
    },
    {
      question: 'F = Σm(0,1,2,3) over variables (A,B) simplifies to:',
      options: ['A', 'B', '1', '¬A'],
      answer: 2,
      explanation: 'All four minterms are present — the function is constant 1 (like a two-input always-true gate).',
    },
  ],
};
