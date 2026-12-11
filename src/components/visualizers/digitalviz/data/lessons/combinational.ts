import type { DigitalLesson } from './types';

export const combinationalLesson: DigitalLesson = {
  chapterId: 'combinational-circuits',
  hook: 'Addition is just XOR wearing a carry chain — and every datapath in every CPU is built from that one observation.',
  plainEnglish:
    'Combinational circuits compute outputs purely from current inputs: adders, multiplexers and decoders are Lego bricks that assemble into processors.',
  objectives: [
    'Build a full adder from its truth table and chain it into a ripple-carry adder',
    'Detect signed overflow from carry information',
    'Use multiplexers as universal combinational blocks (any function of ≤ inputs)',
  ],
  sections: [
    {
      title: 'Half adder, then full adder',
      body:
        'Adding two bits produces a sum bit (XOR) and a carry bit (AND) — the half adder, which cannot accept an incoming carry. The full adder adds the carry-in as a third input: sum = a⊕b⊕cin, carry = majority(a, b, cin) = ab + cin(a⊕b). Its 8-row truth table is usually derived and then frozen as a reusable cell.',
      code: `Half adder:  S = A ⊕ B        C = A · B
Full adder:  S = A ⊕ B ⊕ Cin
             C = A·B + Cin·(A⊕B)   # at least two 1s

A B Cin | S C
0 0  0  | 0 0
0 0  1  | 1 0
0 1  0  | 1 0
0 1  1  | 0 1
1 0  0  | 1 0
1 0  1  | 0 1
1 1  0  | 0 1
1 1  1  | 1 1`,
    },
    {
      title: 'Ripple-carry: the chain and its price',
      body:
        'Chain n full adders — carry-out of bit i feeds carry-in of bit i+1 — and you get an n-bit adder. It is obviously correct and obviously slow: the carry must ripple from LSB to MSB, so delay grows linearly with width (carry-lookahead and prefix adders exist precisely to shorten that chain). Signed overflow is detectable two ways: carry into the sign bit ≠ carry out of it, equivalently sign(A)=sign(B) but sign(result)≠sign(A) in two\u2019s complement.',
      code: `add 8-bit signed:  127 + 1 = ?
  01111111
+ 00000001
= 10000000  → -128 in two's complement
signs equal (+,+), result sign flips (−) ⇒ OVERFLOW`,
    },
    {
      title: 'Multiplexers: selection as computation',
      body:
        'A 2-to-1 mux implements F = s·d1 + ¬s·d0; a 4-to-1 mux has two select lines choosing among four data inputs. The deep fact: a mux with its data inputs tied to constants 0/1 IS a truth-table evaluator — set d0..d7 to F(000)..F(111) and the selects from the variables, and the mux computes any 3-variable function. That makes the mux a universal combinational primitive (FPGAs route signals exactly this way inside LUTs), and the backbone of datapath input selection.',
      code: `2-to-1 MUX:  F = s·d1 + ¬s·d0
3-var function F(A,B,C) on an 8-to-1 MUX:
  d0..d7 := F(000), F(001), ..., F(111)
  selects := A B C   →   F for free`,
    },
    {
      title: 'Decoders and encoders: one-hot worlds',
      body:
        'A decoder turns an n-bit code into 2^n one-hot outputs (exactly one active) — binary-to-thគាត់ translation used for memory addressing and chip selects; adding an enable ANDs all outputs with it. Encoders run the reverse (one-hot → binary), with priority encoders resolving multiple active inputs. Together with muxes they are how buses fan out and how memories pick rows — the glue every larger block is assembled from.',
    },
  ],
  keyTakeaways: [
    'Full adder = XOR for sum, majority for carry; ripple chains buy correctness with linear delay.',
    'Signed overflow ⟺ same-sign operands produce opposite-sign result (carry-in ≠ carry-out at the MSB).',
    'A mux with constants on its data inputs is a universal function evaluator (LUT principle).',
  ],
  pitfalls: [
    'Forgetting the initial carry-in is 0 for plain addition — and that subtraction is addition of the two\u2019s complement (invert + carry-in 1).',
    'Confusing carry-out (unsigned wrap) with signed overflow: they are different flags answering different questions.',
  ],
  focusPoints: [
    'Majority function appears everywhere: carry, voting, median',
    'Carry chains are the critical path — why adder architecture is a research area',
    'Decoders + OR gates synthesize any SOP (memory-array PLA/FPGA fabric)',
  ],
  quiz: [
    {
      question: 'Full adder with a=1, b=1, cin=1 produces sum and carry:',
      options: ['sum 1, carry 1', 'sum 0, carry 1', 'sum 1, carry 0', 'sum 0, carry 0'],
      answer: 0,
      explanation: 'Three ones: sum = odd parity = 1, and at least two ones make carry = 1. (1+1+1 = 11 binary.)',
    },
    {
      question: 'Adding two positive 8-bit numbers yields a "negative" result bit pattern. This indicates:',
      options: ['Carry-out = 1 always means overflow', 'Signed overflow occurred', 'The adder is broken', 'Unsigned wrap-around'],
      answer: 1,
      explanation:
        'Same-sign operands must produce the same sign; a flipped sign bit is exactly two\u2019s-complement overflow.',
    },
    {
      question: 'An 8-to-1 mux computes a 3-variable function F by tying its data inputs to:',
      options: [
        'Ground (all zeros)',
        'The function\u2019s truth-table values F(000)…F(111)',
        'The select lines themselves',
        'VDD (all ones)',
      ],
      answer: 1,
      explanation:
        'With selects = variables and data inputs = table entries, the mux outputs F for the current input row — a universal evaluator.',
    },
  ],
};

export const karnaughLesson: DigitalLesson = {
  chapterId: 'karnaugh-maps',
  hook: 'A Karnaugh map is a truth table folded so that simplification becomes visual pattern-matching.',
  plainEnglish:
    'A Karnaugh map rearranges a truth table so neighboring cells differ by one variable — then simplification is spotting the biggest rectangles of ones.',
  objectives: [
    'Place minterms on 2/3/4-variable maps with Gray-code ordering',
    'Group powers-of-two rectangles to read off minimized SOP terms',
    'Handle don\u2019t-cares and wraparound adjacency; connect maps to Quine\u2013McCluskey primes',
  ],
  sections: [
    {
      title: 'Why adjacency is the whole trick',
      body:
        'Combining works when two minterms differ in exactly one variable (A·B + A·¬B = A). A Karnaugh map lays cells out in Gray-code order (00, 01, 11, 10) so that physical neighbours ALWAYS differ in one variable — including wraparound edges. Grouping adjacent 1s (and don\u2019t-cares) of size 2^k yields a product term with k eliminated variables. Bigger groups are fewer literals: the art is finding the largest legal rectangles.',
      code: `4-var map (rows AB, cols CD, Gray order):
AB\\CD | 00  01  11  10
  00  |  .   1   1   .
  01  |  .   1   1   .
  11  |  .   .   1   .
  10  |  .   .   1   .
Group of 4 (col 01/11 × rows 00/01) → term ¬A·C
plus minterm 15 alone      → term A·B·C·D`,
    },
    {
      title: 'Grouping rules that keep maps honest',
      body:
        'Groups must be rectangles of 1, 2, 4, 8… cells (never L-shapes beyond combining), as large as possible, may wrap edges/corners, may overlap, and every 1 must be covered at least once. Each group of 2^k contributes a term with k variables eliminated; variables constant across the group stay. Don\u2019t-cares (×) may join groups to enlarge them but need not be covered. A 1 covered by only one maximal group forces an essential prime implicant.',
    },
    {
      title: 'From pictures to primes: Quine–McCluskey',
      body:
        'K-maps stop being pleasant past 4–5 variables. Quine–McCluskey mechanizes the same mathematics: repeatedly combine terms differing in one bit (building prime implicants), tabulate coverage, take essentials, then greedily cover the rest. The digitalviz K-map lab runs this exact algorithm — the expression it prints is the QM minimal cover, and the colours show which prime covers each cell.',
      code: `F = Σm(1,3,5,7)          # every minterm has C=1
combine pairs (differ in one bit):
  001~011 → 0-1   (¬A·C)     101~111 → 1-1   (A·C)
  001~101 → -01   (¬B·C)     011~111 → -11   (B·C)
combine again:
  0-1 ~ 1-1 → --1  (C)       -01 ~ -11 → --1  (C)
minimal cover: F = C`,
    },
    {
      title: 'What minimization buys (and when to stop)',
      body:
        'Fewer literals = fewer gates, less area, less power, shorter critical paths — real currency in silicon. But minimal ≠ free: multi-output sharing, fan-out, and technology mapping (NAND-only libraries, LUT sizes in FPGAs) mean the cheapest circuit is rarely the minimal SOP. Maps/QM optimize for two-level AND-OR cost; designers then factor, share subexpressions, and map to the target library. Know which cost model you are minimizing.',
    },
  ],
  keyTakeaways: [
    'Gray ordering makes adjacency = Hamming distance 1 — combining made visible.',
    'Groups are powers of two, rectangular, wrappable, overlappable; bigger groups = fewer literals.',
    'QM mechanizes maps: prime implicants → essentials → cover. Same primes, tabular dress.',
  ],
  pitfalls: [
    'Grouping non-rectangles or non-power-of-two sets — produces terms that claim cells they don\u2019t cover.',
    'Forgetting wraparound (edges/corners are adjacent) — the single most missed grouping in exams.',
    'Covering don\u2019t-cares as if they were required 1s — they\u2019re optional fuel, not obligations.',
  ],
  focusPoints: [
    'Each doubling of group size kills one literal — chase the biggest rectangles first',
    'Essential primes are forced moves: find cells covered once',
    'Always sanity-check the final expression against the original truth table',
  ],
  quiz: [
    {
      question: 'On a 3-variable K-map rows/cols use Gray order 00, 01, 11, 10 — why not plain binary 00, 01, 10, 11?',
      options: [
        'Binary order is WRONG mathematically',
        'Gray order keeps physical neighbours at Hamming distance 1, so grouping = combining',
        'It saves paper',
        'Binary order cannot be drawn',
      ],
      answer: 1,
      explanation:
        'Adjacent cells must differ in exactly one variable for a group to correspond to a valid product term. Gray code guarantees that; plain binary puts 01 next to 10 (distance 2).',
    },
    {
      question: 'A group of 4 in a 4-variable map yields a term with how many literals?',
      options: ['4', '3', '2', '1'],
      answer: 2,
      explanation: 'Group size 2^k eliminates k variables: 4 = 2^2 eliminates 2 of 4, leaving 2 literals.',
    },
    {
      question: 'F = Σm(0,2,4,6) over (A,B,C) minimises to:',
      options: ['A', '¬C', 'B', '¬A·¬B'],
      answer: 1,
      explanation:
        'All even minterms share C=0 and vary A,B freely — one group of 4. The term is ¬C.',
    },
  ],
};
