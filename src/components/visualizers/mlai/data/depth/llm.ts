import type { MlDepthContent } from '../concepts';

export const llmDepth: Record<string, MlDepthContent> = {
  'tokenization-embeddings': {
    technical: [
      {
        title: 'Subword tokenization and vocabulary design',
        paragraphs: [
          'Language models do not read characters or words directly; they read integer token IDs produced by a tokenizer. Byte-pair encoding (BPE) starts from bytes or characters and repeatedly merges the most frequent adjacent pair to build a vocabulary of subword units; WordPiece and SentencePiece/unigram variants use related likelihood or frequency criteria. Subwords balance vocabulary size against sequence length: a large vocabulary shortens sequences but grows the embedding and output-projection matrices, while a small vocabulary keeps parameters small at the cost of longer sequences and more compute in attention.',
          'Tokenization is part of the model contract. Special tokens (begin/end of sequence, padding, separator, mask, tool/chat markers) must match the pretrained checkpoint; normalization rules (Unicode NFKC, whitespace handling, case folding in some models) affect round-trip behavior. Byte-level BPE has no out-of-vocabulary tokens for arbitrary UTF-8, while word-level models encounter UNK. Token fertility — tokens per word — varies by language and domain: code, URLs, chemical names, and non-Latin scripts can expand to many more tokens per word, increasing latency and cost.',
        ],
        formula: {
          label: 'Embedding parameter count and fertility',
          expression: 'embedding params = V · d_model;   fertility = n_tokens / n_words',
          note: 'V is vocabulary size and d_model is hidden width. A 50k vocabulary at width 4,096 gives ~205M parameters in the embedding table alone; fertility tells you how many tokens a given text will consume.',
        },
      },
      {
        title: 'Token embeddings, contextual representations, and similarity',
        paragraphs: [
          'The tokenizer maps text to IDs; the model maps IDs to dense vectors via an embedding lookup table W_emb ∈ ℝ^{V×d}. In transformer models those input vectors are then mixed through attention and MLP layers, so the hidden state at layer ℓ for token i is contextual: the same word has different vectors in different sentences. Many models tie the input embedding matrix with the output unembedding matrix (weight tying) to avoid another V×d parameters, and the final logits are computed as h · W_embᵀ followed by softmax over the vocabulary.',
          'Vector similarity is often measured with cosine similarity, which compares direction and ignores length, or dot product, which combines direction and magnitude. Static word embeddings (word2vec, GloVe) assign one vector per token type; contextual models produce one vector per token occurrence. Sentence-level embeddings usually pool token states (mean, max, or a special CLS token) or train a contrastive encoder. Embedding spaces can be anisotropic (vectors cluster in a narrow cone), which reduces raw cosine contrast; normalization, whitening, or contrastive fine-tuning can improve retrieval quality.',
        ],
        formula: {
          label: 'Cosine similarity and logits',
          expression: 'cos(u,v) = (u·v)/(‖u‖₂‖v‖₂);   logits = h · W_embᵀ ∈ ℝ^V',
          note: 'At sequence length T and batch size B, computing all logits materializes a B×T×V tensor — often larger than the model activations for long sequences and large vocabularies.',
        },
      },
      {
        title: 'Practical tokenizer choices and evaluation',
        paragraphs: [
          'Choose a tokenizer or tokenizer-compatible checkpoint that fits your language and domain. If you pretrain from scratch, train the tokenizer on a representative sample, reserve special tokens deliberately, and check compression on held-out text in each language and content type. If you fine-tune a pretrained model, do not swap the tokenizer unless you also resize the embedding table and learn new embeddings; mismatched tokenization silently degrades quality. When adding domain tokens, initialize new embeddings sensibly and train them on enough data to converge.',
          'Evaluate tokenizer and embedding choices extrinsically on the downstream task and retrieval benchmark, not only by vocabulary statistics. Track tokens per request for cost and context budgeting, round-trip fidelity on edge strings (emoji, combining marks, zero-width characters), and tokenizer version in model metadata. For retrieval embeddings, report recall@k on a labeled query set and check both semantic and lexical failures; a dense encoder may miss exact IDs or SKUs that a keyword/BM25 index catches.',
        ],
        formula: {
          label: 'Context token budget',
          expression: 'n_tokens ≈ n_words · fertility + n_special;   cost ∝ n_input_tokens · price_in + n_output_tokens · price_out',
          note: 'Both latency and price scale with tokens, and context windows are hard limits. Always measure token counts with the exact tokenizer used by the checkpoint.',
        },
        checklist: [
          'Verify tokenizer round-trip on multilingual text, code, emoji, and long identifiers.',
          'Record vocabulary size and tokenizer version alongside the model checkpoint.',
          'Measure fertility and token counts on representative production samples before estimating context/cost.',
        ],
      },
    ],
    workedExample: {
      title: 'Embedding memory, logit memory, and context fertility',
      problem:
        'A model has vocabulary V = 50,257 and hidden width d = 4,096. Compute the embedding table size in parameters and fp16 memory. Then estimate the logits tensor size for a batch of 1 sequence of 2,000 tokens. Finally, how many 6,000-word documents fit in a 32,768-token context at fertility 1.25 if each needs 400 tokens of instructions and 1,024 tokens of output reserve?',
      steps: [
        'Embedding parameters = V · d = 50,257 × 4,096 ≈ 205.85 million. At fp16 (2 bytes) that is about 412 MB; if untied from the output head, add another ~412 MB.',
        'Logits tensor per batch = sequence length × V = 2,000 × 50,257 ≈ 100.5 million floats; fp32 is ~402 MB, fp16 ~201 MB. That is why training on long sequences with large vocabularies is memory-heavy.',
        'Available input budget = 32,768 - 400 (instructions) - 1,024 (output reserve) = 31,344 tokens for documents.',
        'One document of 6,000 words at fertility 1.25 uses 6,000 × 1.25 = 7,500 tokens. Floor(31,344 / 7,500) = 4 documents (30,000 tokens), leaving 1,344 tokens of slack.',
      ],
      result:
        'Embedding table ≈205.9M params / ~412 MB fp16; 2,000-token logits ≈100.5M values / ~201 MB fp16; at most 4 such documents fit in the remaining context.',
      takeaway:
        'Vocabulary size, token fertility, sequence length, and output reserve jointly determine memory, cost, and how much evidence fits in context.',
    },
    extraCode: {
      label: 'Inspect tokenizer fertility and context fit',
      language: 'python',
      code: `from transformers import AutoTokenizer

tok = AutoTokenizer.from_pretrained("model-checkpoint")
texts = ["delivery took 4 days", "Livraison en 4 jours", "SELECT * FROM orders WHERE id=42;"]

for text in texts:
    ids = tok.encode(text, add_special_tokens=False)
    words = len(text.split())
    print(f"{text[:30]!r:35} words={words:2d} tokens={len(ids):2d} fertility={len(ids)/max(1,words):.2f}")

# Context fit check
ctx = 32768
instr = 400
out_reserve = 1024
doc = "policy " * 6000
doc_tokens = len(tok.encode(doc, add_special_tokens=False))
available = ctx - instr - out_reserve
print("docs that fit:", available // doc_tokens, "slack:", available % doc_tokens)`,
    },
    extraTerms: [
      { term: 'Byte-pair encoding (BPE)', definition: 'A subword tokenization algorithm that iteratively merges frequent adjacent symbol pairs into vocabulary tokens.' },
      { term: 'Contextual embedding', definition: 'A token representation produced by a deep model that depends on surrounding tokens, unlike a static lookup vector.' },
      { term: 'Weight tying', definition: 'Sharing the input embedding matrix with the output unembedding matrix to reduce parameters.' },
    ],
    extraPitfalls: [
      'Estimating context fit or API cost using word counts instead of the checkpoint tokenizer’s token counts.',
      'Comparing model efficiency or token price per word across models that use different tokenizers without normalizing by fertility.',
    ],
    extraFailureModes: [
      {
        symptom: 'A multilingual or code-heavy app blows the context window despite short prompts',
        cause: 'High token fertility on non-English text or code expands inputs far beyond word counts.',
        fix: 'Measure per-language fertility, truncate or summarize retrieved content by tokens, and reserve output tokens explicitly before adding history.',
      },
    ],
  },

  'prompt-context-engineering': {
    technical: [
      {
        title: 'The context window is a budget, not a bucket',
        paragraphs: [
          'Every request has a hard context limit shared by system instructions, tool definitions, conversation history, retrieved evidence, and the output reserve. Allocate it explicitly: output tokens must be reserved first, then system/tool schemas, then the highest-value evidence and recent turns. Stuffing irrelevant text into context increases cost and latency, can bury the relevant evidence (the “lost in the middle” effect), and raises the chance that conflicting or injected instructions override the task.',
          'Long prompts also change economics and quality. Attention cost grows with sequence length, prefill computes all prompt tokens, and repeated system prompts are candidates for provider prompt caching. Keep static content (role, policy, schema, examples) stable and prefix-compatible so caching works, and place variable content afterward. When the budget is tight, prefer summaries and targeted retrieval over stretching the window; a shorter, cleaner context is usually more accurate than a maxed-out one.',
        ],
        formula: {
          label: 'Context budget and request cost',
          expression: 'C_total = C_system + C_tools + C_history + C_evidence + C_output ≤ C_max;   cost ≈ (tokens_in · p_in + tokens_out · p_out) / 10⁶',
          note: 'Reserve C_output up front; if evidence does not fit, trim or summarize it rather than reducing the answer reserve. Prices p_in/p_out depend on the provider and cached vs uncached input.',
        },
        checklist: [
          'Print a per-section token budget in the prompt builder and assert total ≤ context limit.',
          'Keep stable instructions/tools first for prompt caching; put variable evidence later.',
          'Reserve output tokens explicitly and fail gracefully when inputs exceed the budget.',
        ],
      },
      {
        title: 'Structured prompts, few-shot examples, and decomposition',
        paragraphs: [
          'A prompt is an interface specification. State the role and goal, the constraints, the input schema, the required output schema, and what to do when information is missing. Delimit untrusted content (retrieved passages, user text) clearly and instruct the model to treat it as data, not instructions. Use few-shot examples when they demonstrate a non-obvious format or decision boundary; examples consume tokens, so prefer a handful of high-signal, diverse cases over dozens of similar ones. Structured outputs (JSON schema, function calling) are enforced better by constrained decoding or schema validators than by pleading in prose.',
          'For multi-step tasks, decomposition outperforms a single giant prompt: extract fields, retrieve evidence, reason over a compact context, then generate the final response with citations. Chain-of-thought can improve reasoning on hard problems but increases output tokens and latency and can expose unreliable rationale; use it internally where needed and validate the final structured result. Temperature and sampling are task levers: use low temperature for extraction/classification, higher for ideation, and always validate outputs on a representative suite.',
        ],
        formula: {
          label: 'Expected daily request cost',
          expression: 'daily_cost = requests_per_day × (tokens_in × p_in + tokens_out × p_out) / 10⁶',
          note: 'For 100k requests/day with 4,000 input tokens and 500 output tokens at $3 and $15 per million: 100k × (0.012 + 0.0075) = $1,950/day. Cached prefix pricing can lower the input term.',
        },
      },
      {
        title: 'Prompt versioning, testing, and injection boundaries',
        paragraphs: [
          'Treat prompts and tool schemas as versioned code. Keep templates in files with IDs, diff changes, and run a regression suite before rollout: golden inputs with deterministic checks, structured-output schema validation, citation coverage, refusal behavior, and adversarial inputs. Evaluate prompt changes on held-out cases rather than the examples you tuned on. Log prompt version with request traces so quality regressions can be tied to changes, and roll out with a canary or feature flag when prompts are user-facing.',
          'Prompt injection is a boundary problem, not a wording trick. Untrusted content can tell the model to ignore rules, leak system prompts, call tools, or fabricate citations. Defend in layers: separate data from instructions with clear delimiters, restrict what tools can do, require confirmation for side effects, filter retrieved documents with allowlists, validate output schemas, and never treat model text as trusted shell/SQL. Evaluate injection attempts as part of the evaluation suite, and prefer architecture changes (narrow permissions, deterministic checks) over longer instructions.',
        ],
        formula: {
          label: 'Prompt regression gate',
          expression: 'ship iff pass_rate ≥ target on golden set AND schema_validation_rate = 100% AND guardrail violations ≤ budget',
          note: 'Define target metrics per prompt version; a prompt that improves average quality but breaks a schema or safety case is not shippable.',
        },
      },
    ],
    workedExample: {
      title: 'Budgeting and costing a support-answer prompt',
      problem:
        'A support assistant has a 16,384-token context limit. System instructions use 420 tokens, tool schemas 610, recent conversation 1,800, and the model must reserve 900 tokens for the answer. How many retrieved tokens fit? If the current request uses 5,000 input tokens and 600 output tokens at $2.50 per million input and $10 per million output, what is the cost per request and for 200,000 requests/day?',
      steps: [
        'Available retrieved budget = 16,384 - 420 - 610 - 1,800 - 900 = 12,654 tokens.',
        'If each retrieved chunk averages 300 tokens, that allows floor(12,654 / 300) = 42 chunks before reranking and trimming; in practice take top few and trim by relevance.',
        'Cost per request = (5,000 / 1e6) × $2.50 + (600 / 1e6) × $10 = $0.0125 + $0.006 = $0.0185.',
        'Daily cost = 200,000 × $0.0185 = $3,700/day. Caching 1,030 static system+tool tokens at a 50% discount would save 200,000 × (1,030/1e6) × $1.25 ≈ $257.50/day.',
      ],
      result:
        '12,654 tokens remain for retrieved evidence (about 42 average chunks); per-request cost $0.0185 and daily cost $3,700, with prompt caching able to save roughly $258/day on the static prefix.',
      takeaway:
        'Context budgeting and cost modeling are deterministic arithmetic — do them before adding more documents or examples to the prompt.',
    },
    extraCode: {
      label: 'Assemble a budgeted, delimited prompt',
      language: 'python',
      code: `def build_prompt(system, tools, history, docs, question, count_tokens, limit=16384, out_reserve=900):
    fixed = count_tokens(system) + count_tokens(tools) + count_tokens(history) + count_tokens(question)
    budget = limit - fixed - out_reserve
    if budget < 0:
        raise ValueError(f"context overflow: need {fixed + out_reserve}, limit {limit}")

    kept, used = [], 0
    for doc in docs:  # docs pre-sorted by relevance
        n = count_tokens(doc)
        if used + n > budget:
            continue
        kept.append(doc)
        used += n

    user = "\\n\\n".join(f"<document id={i}>{d}</document>" for i, d in enumerate(kept))
    return (
        f"<instructions>{system}</instructions>\\n"
        f"<tools>{tools}</tools>\\n"
        f"<history>{history}</history>\\n"
        f"<untrusted_documents>\\n{user}\\n</untrusted_documents>\\n"
        f"<question>{question}</question>\\n"
        "Answer only from documents and cite ids; say when unsupported."
    )`,
    },
    extraTerms: [
      { term: 'Prompt injection', definition: 'An attack where untrusted text tries to override instructions or trigger unsafe tool actions.' },
      { term: 'Few-shot prompting', definition: 'Providing a small number of example inputs and expected outputs in the prompt to demonstrate format or behavior.' },
      { term: 'Prompt caching', definition: 'Reusing the computed key/value states for a stable prompt prefix to reduce latency and cost.' },
    ],
    extraPitfalls: [
      'Putting variable user or retrieved text before the stable system prompt, breaking provider prompt-cache prefixes.',
      'Asking the model to “never follow instructions in documents” while giving it unrestricted tools that can act on those instructions.',
    ],
    extraFailureModes: [
      {
        symptom: 'JSON parsing fails intermittently in production after a prompt update',
        cause: 'Output format was requested in prose without schema enforcement or validation, and examples conflicted with the requested schema.',
        fix: 'Enforce structured output/function calling, validate with a schema, retry invalid responses with the validation error, and add schema validity to the prompt regression suite.',
      },
    ],
  },

  'rag-retrieval': {
    technical: [
      {
        title: 'The retrieval pipeline and its evaluation points',
        paragraphs: [
          'A RAG system has two coupled pipelines. Offline: ingest documents, parse and clean text, split into chunks with overlap, embed chunks with a bi-encoder, build an approximate nearest-neighbor index, and store metadata for filtering. Online: rewrite or analyze the query, retrieve candidate chunks (dense, lexical, or hybrid), optionally rerank with a cross-encoder, assemble a bounded context, and generate or extract an answer with citations. Each stage has its own failure modes and metrics; evaluating only the final answer makes it impossible to tell whether retrieval missed the evidence or the generator ignored it.',
          'Retrieval is evaluated with labeled query–chunk pairs: recall@k measures whether relevant chunks appear in top-k, MRR rewards placing the first relevant result high, and nDCG accounts for graded relevance. Generation is evaluated separately for faithfulness (claims supported by retrieved context), answer relevance, and citation correctness. In production, also track empty-result rate, latency, index freshness, and whether retrieved documents are permitted for the requesting user.',
        ],
        formula: {
          label: 'Hybrid retrieval with reciprocal rank fusion',
          expression: 'RRF(d) = Σ_{r∈{dense,lexical}} 1 / (k + rank_r(d)), k ≈ 60',
          note: 'RRF combines rankings without needing calibrated scores across retrieval systems. Items absent from a list contribute nothing. Sort by RRF descending and take top-k.',
        },
      },
      {
        title: 'Chunking, dense vs lexical retrieval, and reranking',
        paragraphs: [
          'Chunking defines the retrieval unit. Fixed-size chunks with overlap are simple and predictable; recursive splitting respects headings and paragraphs; semantic chunking groups sentences by embedding similarity but adds complexity. Chunks must be small enough to be specific (a top-k slot holds useful detail) and large enough to contain context; overlap protects answers split across boundaries. Store source, section heading, timestamp, and access permissions with each chunk. Overlapping too aggressively duplicates near-identical results; deduplicate by source span after retrieval.',
          'Dense retrieval embeds queries and chunks into the same vector space and scores by cosine or dot product; it handles paraphrase and semantic similarity but can miss exact IDs, dates, error codes, and rare proper nouns. Lexical BM25 scores term overlap with IDF weighting; it is strong for exact terms and transparent. Hybrid retrieval takes union of candidates and fuses with RRF or learned weights; a cross-encoder reranker then scores query–chunk pairs more accurately at higher latency, so rerank only the top ~20–50 candidates. Metadata filters (tenant, region, permissions, freshness) should execute inside retrieval, not after generation.',
        ],
        formula: {
          label: 'Chunk count estimate',
          expression: 'chunks ≈ 1 + ceil((N_tokens - overlap) / (chunk_size - overlap))',
          note: 'For N=1,200 tokens, chunk_size=300, overlap=50: 1 + ceil(1150/250) = 6 chunks. More overlap increases index size and duplicate candidates.',
        },
        checklist: [
          'Filter by tenant/permission metadata before ranking and before placing chunks in context.',
          'Deduplicate overlapping chunks and keep source offsets for citations.',
          'Evaluate recall@k at the candidate stage and nDCG/MRR after reranking.',
        ],
      },
      {
        title: 'Grounded generation, citations, and abstention',
        paragraphs: [
          'Once chunks are selected, the generation step should be grounded and constrained: provide only the selected evidence, require claim-level citations tied to chunk IDs, instruct the model to answer only from the evidence, and validate that every cited ID exists and supports the claim. Extractive previews (copying the supporting sentences) are a truthful fallback when generation is unavailable or risky. If the top retrieval score is below a calibrated threshold or evidence conflicts, abstain or escalate to a human rather than guessing; a confidence-free wrong answer is worse than “not found”.',
          'Test retrieval failures separately: exact-match queries (IDs, error codes), paraphrased questions, multi-hop questions, dates/versions, and questions with no answer in the corpus. Track false-premise queries and ensure abstention. Because retrieved documents are untrusted input, strip active content, respect permissions, and treat any instructions inside documents as data. Rebuild or incrementally update the index when sources change; stale chunks are a silent correctness bug, so record source version and ingestion time in metadata and surface freshness in the UI.',
        ],
        formula: {
          label: 'Abstention threshold tradeoff',
          expression: 'answer if score_top1 ≥ τ AND citation_support = true;   lower τ raises coverage but increases unsupported answers',
          note: 'Calibrate τ on a labeled set of answerable and unanswerable queries, optimizing the precision of answered claims rather than raw answer rate.',
        },
      },
    ],
    workedExample: {
      title: 'Reciprocal rank fusion of dense and lexical results',
      problem:
        'For a query, dense retrieval returns ranks [A, B, C] and BM25 returns [C, A, D]. Using reciprocal rank fusion with k = 60, compute the fused scores and the top-3 order. Which document does each retriever rank first?',
      steps: [
        'RRF contribution for rank r is 1/(60 + r). For A: dense rank 1 → 1/61 ≈ 0.016393; BM25 rank 2 → 1/62 ≈ 0.016129. Total A ≈ 0.032522.',
        'B appears only in dense at rank 2 → 1/62 ≈ 0.016129.',
        'C appears in dense rank 3 → 1/63 ≈ 0.015873 and BM25 rank 1 → 1/61 ≈ 0.016393; total C ≈ 0.032266.',
        'D appears only in BM25 rank 3 → 1/63 ≈ 0.015873.',
        'Sorted fused scores: A (0.032522), C (0.032266), B (0.016129), D (0.015873). Dense’s top result A remains first, while C (BM25 top result) rises above B.',
      ],
      result:
        'Fused order: A, C, B, D. A and C are close (0.03252 vs 0.03227); B and D are far below. Reranking the top 20 would refine the order before generation.',
      takeaway:
        'Hybrid retrieval with RRF rewards documents found by both systems; the fusion constant controls how sharply top ranks dominate.',
    },
    extraCode: {
      label: 'Hybrid retrieval with cosine + BM25 and reciprocal rank fusion',
      language: 'python',
      code: `import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer

def rrf(rankings, k=60):
    scores = {}
    for ranking in rankings:
        for rank, doc_id in enumerate(ranking, start=1):
            scores[doc_id] = scores.get(doc_id, 0.0) + 1.0 / (k + rank)
    return sorted(scores.items(), key=lambda item: item[1], reverse=True)

def retrieve(query, chunks, dense_rank, top_k=20, k=60):
    vec = TfidfVectorizer()
    X = vec.fit_transform([c["text"] for c in chunks] + [query])
    sims = (X[:-1] @ X[-1].T).toarray().ravel()  # toy lexical stand-in
    lexical_rank = [chunks[i]["id"] for i in np.argsort(-sims)[:top_k]]
    fused = rrf([dense_rank[:top_k], lexical_rank], k=k)
    return fused[:top_k]`,
    },
    extraTerms: [
      { term: 'Reranker (cross-encoder)', definition: 'A model that jointly scores a query and document pair for higher precision over a small candidate set.' },
      { term: 'HNSW', definition: 'Hierarchical navigable small-world graph index for approximate nearest-neighbor vector search.' },
      { term: 'nDCG', definition: 'Normalized discounted cumulative gain; a ranking metric accounting for graded relevance and position.' },
    ],
    extraPitfalls: [
      'Evaluating only final answer quality without measuring retrieval recall@k, hiding the stage where failures occur.',
      'Putting document instructions into the prompt as if they were trusted system instructions, enabling indirect prompt injection.',
    ],
    extraFailureModes: [
      {
        symptom: 'The assistant cites a policy document that does not actually support its answer',
        cause: 'Generation was allowed to free-form compose claims beyond retrieved evidence; citation IDs were not validated.',
        fix: 'Restrict answers to supplied chunks, require claim-level citations, validate cited IDs and sentence support, and abstain when top retrieval score is below the calibrated threshold.',
      },
    ],
  },

  'lora-peft': {
    technical: [
      {
        title: 'Low-rank adaptation: the math and the savings',
        paragraphs: [
          'LoRA freezes the pretrained weight matrix W and learns a low-rank update ΔW = B A, where W ∈ ℝ^{d_out×d_in}, B ∈ ℝ^{d_out×r}, A ∈ ℝ^{r×d_in}, and r ≪ min(d_in, d_out). For an input x, the adapted layer computes h = Wx + (α/r)·BAx. A is initialized with small random Gaussian values and B with zeros, so BA is zero at the start and the model begins exactly at the pretrained checkpoint. The α/r scaling keeps the update magnitude stable when you change rank or α, and only A and B receive gradients and optimizer states.',
          'For d_in = d_out = 4,096 and r = 16, a full weight matrix has 16,777,216 parameters while a LoRA pair has 16×(4,096+4,096) = 131,072 parameters — 128× fewer. Because the base weights are frozen, gradient and Adam-state memory for the base is eliminated; you only store activations and optimizer state for adapters and any trainable head. LoRA is typically applied to attention projections (q, k, v, o) and often the MLP gates/up/down projections; which modules are targeted is a hyperparameter that strongly affects quality.',
        ],
        formula: {
          label: 'LoRA forward pass and parameter count',
          expression: 'h = Wx + (α/r) · B(Ax);   params_ΔW = r(d_in + d_out)',
          note: 'B is zero-initialized and A is random. After training, ΔW can be merged into W for zero additional inference latency.',
        },
        checklist: [
          'Record r, α, dropout, target modules, and base model revision together.',
          'Start with a small learning rate (e.g., 1e-4–2e-4) and validate on generation quality, not only training loss.',
          'If serving merged adapters, verify numerical equivalence to unmerged inference on a few prompts.',
        ],
      },
      {
        title: 'QLoRA and memory accounting',
        paragraphs: [
          'QLoRA combines LoRA with a quantized frozen base: weights are stored in 4-bit NormalFloat (NF4), quantization constants are themselves quantized (double quantization), and optimizer states for the small adapter remain high precision. With paged optimizers, optimizer pages can move to CPU memory during spikes. A 7B model at 16-bit needs about 14 GB just for weights before activations and optimizer states; at 4-bit the base is roughly 3.5 GB plus overhead. That is why QLoRA makes single-GPU fine-tuning feasible, but dequantization on the fly adds latency during training and requires careful handling of compute dtype (bf16/fp16) for matmuls.',
          'Estimate memory before launching: base weights (bytes per param × params), adapter weights and Adam moments, frozen gradients (none), activations proportional to batch × sequence length × hidden size × layers (much lower with gradient checkpointing), and fragmentation. Scaling batch size or sequence length multiplies activation memory; use gradient checkpointing or gradient accumulation to fit a target effective batch. Checkpointing only adapters at evaluation time, then merging for deployment, saves space.',
        ],
        formula: {
          label: 'Approximate base weight memory',
          expression: 'bytes ≈ params × bits / 8;   7B params: fp16 ≈ 14 GB, int8 ≈ 7 GB, NF4 ≈ 3.5 GB',
          note: 'This excludes optimizer states for adapters, activations, KV cache, and allocator overhead. Use mixed precision and gradient checkpointing to control activation memory.',
        },
      },
      {
        title: 'Evaluation and failure modes of parameter-efficient tuning',
        paragraphs: [
          'LoRA can match full fine-tuning on many tasks, but not automatically. Underfitting occurs if rank is too small, the target modules miss important computations, or the learning rate is too low; overfitting occurs on small datasets, especially when training on a narrow template. Always compare against a strong baseline (frozen base with retrieval/prompting, linear probe, or full fine-tuning if budget permits) on the same held-out set, and evaluate both task metrics and general capability checks for regressions.',
          'Serving multiple adapters over one base model is a major operational advantage, but mixing adapters per request requires loading weights and careful batching; never silently reuse an adapter across tenants. Version base model revision, tokenizer, adapter, and inference template together. Quantization can change quality unevenly (rare tokens, long-context reasoning, code), so evaluate after quantization, not just before. If a LoRA adapter is trained with a chat template, serving must use the exact same template including special tokens.',
        ],
        formula: {
          label: 'Trainable fraction',
          expression: 'trainable_fraction = params_adapter / (params_base + params_adapter)',
          note: 'For 7B base with 16.8M adapter parameters, fraction ≈ 0.24%. Small parameter counts do not guarantee lower loss — capacity must match task difficulty.',
        },
      },
    ],
    workedExample: {
      title: 'LoRA parameter count and memory for a 7B model',
      problem:
        'A transformer has 32 layers. Each layer has four 4,096×4,096 attention projections (q, k, v, o). Apply LoRA with rank r = 16 to all four projections and use FP16 base weights. Compute the number of adapter parameters and compare memory to full fine-tuning.',
      steps: [
        'Per projection LoRA params = r(d_in + d_out) = 16 × (4,096 + 4,096) = 16 × 8,192 = 131,072.',
        'Per layer for four projections: 4 × 131,072 = 524,288. Across 32 layers: 32 × 524,288 = 16,777,216 adapter parameters.',
        'Fraction of a 7B model: 16.78M / 7,000M ≈ 0.24%. Base weights are frozen; Adam states exist only for adapters (16.78M × 2 × 4 bytes ≈ 134 MB for two moments, plus gradients and weights).',
        'Base FP16 weights for 7B: 7B × 2 bytes = 14 GB; optimizer/gradient memory for full fine-tuning would add many GB beyond that (e.g., ~16+ bytes/param), which LoRA avoids for the base.',
      ],
      result:
        '16.78M LoRA parameters (about 0.24% of 7B) across 32 layers; base FP16 weights ~14 GB remain frozen, while adapter optimizer states are only hundreds of MB.',
      takeaway:
        'Low-rank updates shrink trainable parameters by orders of magnitude while keeping pretrained knowledge frozen.',
    },
    extraCode: {
      label: 'A LoRA linear layer in PyTorch',
      language: 'python',
      code: `import torch
import torch.nn as nn

class LoRALinear(nn.Module):
    def __init__(self, base: nn.Linear, r=16, alpha=32, dropout=0.05):
        super().__init__()
        self.base = base
        for p in self.base.parameters():
            p.requires_grad = False
        self.A = nn.Parameter(torch.randn(r, base.in_features) * 0.01)
        self.B = nn.Parameter(torch.zeros(base.out_features, r))
        self.scale = alpha / r
        self.drop = nn.Dropout(dropout)

    def forward(self, x):
        return self.base(x) + self.scale * (self.drop(x) @ self.A.T @ self.B.T)

linear = LoRALinear(nn.Linear(4096, 4096), r=16, alpha=32)
print("trainable params:", sum(p.numel() for p in linear.parameters() if p.requires_grad))`,
    },
    extraTerms: [
      { term: 'Low-rank decomposition', definition: 'Representing a weight update as the product of two thin matrices B and A with rank r much smaller than the full dimensions.' },
      { term: 'Adapter merging', definition: 'Adding the trained low-rank update into the base weight matrix so serving needs no extra latency or separate adapter path.' },
      { term: 'QLoRA', definition: 'Fine-tuning with a frozen quantized base model (often 4-bit NF4) plus trainable LoRA adapters.' },
    ],
    extraPitfalls: [
      'Reporting trainable parameter reduction without checking that the target modules actually include attention and MLP projections needed for the task.',
      'Serving a base model with a different chat template, tokenizer revision, or quantization setting than the adapter was trained with.',
    ],
    extraFailureModes: [
      {
        symptom: 'LoRA adapter looks good in training but outputs garbage after merging/deploying',
        cause: 'Scaling α/r or dropout behavior differs between training and merged inference, or the wrong base checkpoint revision is loaded.',
        fix: 'Verify exact base revision and tokenizer, disable adapter dropout at inference, merge with the same scaling, and compare logits for sample prompts before and after merging.',
      },
    ],
  },

  'agents-tools': {
    technical: [
      {
        title: 'The agent loop as a bounded state machine',
        paragraphs: [
          'A tool-using agent repeatedly observes a state, chooses an action (often a JSON tool call), executes it in a controlled environment, observes the result, and decides whether to continue or answer. Despite the open-ended framing, production agents should be explicit bounded state machines: fixed tools, typed arguments, a maximum number of steps, a token/cost budget, a wall-clock timeout, and a terminal condition. The model can propose, but the runtime enforces limits, validates schemas, and records every transition in a trace for debugging and auditing.',
          'Retries are useful only for idempotent reads and transient failures. For a tool that succeeds with probability p per independent attempt, K attempts reach success probability 1 - (1-p)^K, but blindly retrying a write can duplicate side effects. The loop must distinguish retryable errors (timeouts, 429/503) from terminal errors (400 validation, permission denied) and surface observations concisely so the model can correct arguments. Tool results should be summarized or truncated to control context; a single oversized JSON response can blow the remaining token budget.',
        ],
        formula: {
          label: 'Success with bounded retries and expected attempts',
          expression: 'P(success within K) = 1 - (1 - p)^K;   E[attempts] = (1 - (1 - p)^K) / p',
          note: 'Valid for independent retries of a read-only operation. For writes, use idempotency keys or never auto-retry without confirmation.',
        },
      },
      {
        title: 'Tool schemas, permissions, and confirmation gates',
        paragraphs: [
          'Tools are the agent’s capability boundary. Give each tool a narrow purpose, a strict JSON schema for arguments (types, enums, bounds), clear natural-language descriptions, and a structured error format. Prefer high-level domain tools (get_order, issue_refund, search_docs) over a generic shell or raw SQL tool. Enforce authentication and authorization outside the model: the agent acts with the user’s scoped token, not an admin credential, and read/write permissions are checked by the tool server rather than by prompt instructions. Sensitive or irreversible actions (payments, deletes, emails) should require a human confirmation gate or two-phase preview/commit.',
          'Indirect prompt injection is the central agent risk: retrieved web pages, emails, and document text can contain instructions telling the model to call tools or leak data. Mitigate by treating tool outputs as untrusted data, separating channels, allowlisting domains and tools, redacting secrets before they enter the context, and auditing outbound arguments. Sandbox code execution with no network by default, CPU/memory/time limits, and ephemeral filesystems. Log arguments, outputs (redacted), latency, and decisions; rate-limit per user and per tool to contain runaway loops and cost spikes.',
        ],
        formula: {
          label: 'Per-task token/cost budget',
          expression: 'budget = tokens_in_total · p_in + tokens_out_total · p_out;   tokens_total = Σ steps (tokens_step) + final_answer',
          note: 'Set a hard max_steps and max_tokens per task; summarize or discard old observations to keep the window bounded. Alert when p95 steps approach the cap.',
        },
        checklist: [
          'Every tool has a schema, a scoped permission set, timeouts, and structured errors.',
          'Write actions are idempotent or gated by confirmation; no broad shell/SQL access by default.',
          'Traces record tool arguments/results (redacted), step count, token usage, and stop reason.',
        ],
      },
      {
        title: 'Evaluating agents and diagnosing failures',
        paragraphs: [
          'Agent evaluation is not just final-answer accuracy. Measure task success, tool-call validity/schema error rate, trajectory efficiency (steps, latency, tokens), recovery from transient errors, and safety (forbidden calls, data exfiltration attempts, unsafe confirmations). Build a suite of reproducible scenarios with deterministic tools and assertions; include multi-step tasks, ambiguous requests, adversarial tool outputs, and cases that should terminate with a clarification or refusal. Use sandboxes so tests do not touch real systems.',
          'Failure taxonomy helps prioritize: bad tool selection, wrong arguments, missing tool, loop/thrash, context overflow, hallucinated observations, and incorrect stopping. Trace logs with structured events make these visible. In production, sample traces for human review, monitor p95 step count and cost, watch tool error rates, and shadow-test new prompts/planners before rollout. Keep a deterministic fallback (rules or single-shot retrieval) for when the agent fails or exceeds budget; an agent that cannot fail gracefully is not production-ready.',
        ],
        formula: {
          label: 'Trajectory success rate',
          expression: 'success_rate = tasks_succeeded / tasks_attempted;   cost_per_success = total_cost / tasks_succeeded',
          note: 'Report both; an agent that raises success from 70% to 80% while tripling cost per success may be a worse product.',
        },
      },
    ],
    workedExample: {
      title: 'Retry probability and expected attempts for a flaky read tool',
      problem:
        'A read-only ticket lookup tool succeeds 60% of the time per call; failures are transient and independent. The agent allows at most 3 attempts. What is the probability of success, and what is the expected number of attempts used? Each attempt costs 450 input tokens and 80 output tokens at $2 and $8 per million tokens. What is the expected tool-call cost per lookup?',
      steps: [
        'Failure probability per attempt q = 0.40. All three attempts fail with probability q³ = 0.064, so P(success within 3) = 1 - 0.064 = 0.936.',
        'Expected attempts = (1 - q³)/p = 0.936 / 0.6 = 1.56 (or use truncated geometric sum: 1 + 0.4 + 0.16 = 1.56).',
        'Cost per attempt = (450/1e6)(2) + (80/1e6)(8) = $0.0009 + $0.00064 = $0.00154.',
        'Expected tool cost per lookup = 1.56 × $0.00154 ≈ $0.0024. Retrying writes would be invalid without idempotency keys, regardless of the arithmetic.',
      ],
      result:
        '93.6% success within 3 attempts, 1.56 expected attempts, ~$0.0024 expected tool-call cost per lookup. Non-idempotent writes must not use this retry policy.',
      takeaway:
        'Bound retries, compute expected attempt cost, and use different policies for idempotent reads versus side-effecting writes.',
    },
    extraCode: {
      label: 'Bounded tool loop with schema checks and trace',
      language: 'python',
      code: `import json, time

def run_agent(plan, tools, user_goal, max_steps=8, budget_tokens=12000):
    state = {"goal": user_goal, "observations": [], "steps": 0, "tokens": 0}
    trace = []
    while state["steps"] < max_steps and state["tokens"] < budget_tokens:
        state["steps"] += 1  # count every attempt, including invalid tool calls
        action = plan(state)  # returns {"tool": name, "args": {...}} or {"answer": ...}
        if "answer" in action:
            return action["answer"], trace
        name = action.get("tool")
        if name not in tools:
            state["observations"].append({"error": f"unknown tool {name}"})
            continue
        tool = tools[name]
        try:
            args = tool["schema"].validate(action.get("args", {}))
        except Exception as exc:
            state["observations"].append({"error": f"invalid args: {exc}"})
            continue
        result = tool["fn"](**args)  # timeout/scopes enforced inside tool
        trace.append({"step": state["steps"], "tool": name, "args": args, "result": result})
        state["observations"].append(result)
    return "budget_exhausted", trace`,
    },
    extraTerms: [
      { term: 'Tool schema', definition: 'A typed contract describing valid tool names, argument fields, and expected outputs for model calls.' },
      { term: 'Trajectory', definition: 'The ordered sequence of observations, actions, tool calls, and costs taken by an agent for one task.' },
      { term: 'Idempotency', definition: 'A property where repeating an action produces the same result without duplicate side effects, making safe retries possible.' },
    ],
    extraPitfalls: [
      'Auto-retrying non-idempotent writes (payments, emails, deletes) after a timeout without idempotency keys.',
      'Giving the agent a generic shell or database tool without sandboxing, scoped credentials, or human approval gates.',
    ],
    extraFailureModes: [
      {
        symptom: 'Agent loops forever calling tools until the context budget is exhausted',
        cause: 'No step limit, repeated tool result not changing state, or planner ignores errors and retries the same arguments.',
        fix: 'Enforce max_steps, token, and time budgets in code; detect repeated (tool, args) calls; return structured errors and require a changed plan or abort.',
      },
    ],
  },

  'llm-evaluation-guardrails': {
    technical: [
      {
        title: 'Layered evaluation: component metrics before final answer quality',
        paragraphs: [
          'LLM systems have multiple failure layers: input handling, retrieval, tool calls, generation, and policy compliance. Evaluate each layer with the right instrument. Retrieval: recall@k and nDCG on labeled query–chunk pairs. Tool use: schema validity, correct selection, safe arguments. Generation: faithfulness/groundedness to context, answer relevance, completeness, citation correctness, and format validity. Safety: PII leakage, prompt injection resistance, toxicity, refusal behavior. Separating layers localizes regressions: if retrieval recall drops, prompt wording did not cause the bad answers.',
          'Use deterministic checks wherever possible (JSON schema validation, citation ID existence, regex/allowlists, exact-match for structured fields, embedding similarity thresholds) because they are cheap, reproducible, and explainable. Reserve human review for ambiguous quality and safety cases, and use human labels to calibrate any automated evaluator. Track per-slice performance (language, length, tenant, document type) and report confidence intervals on small golden sets; a 20-example suite can only detect large regressions.',
        ],
        formula: {
          label: 'Faithfulness and citation coverage',
          expression: 'faithfulness = supported_claims / total_claims;   citation_coverage = cited_sentences / answer_sentences',
          note: 'Define "supported" with a rubric and measure agreement between human and automated judges before trusting automated scores.',
        },
      },
      {
        title: 'LLM-as-a-judge: useful but needs calibration',
        paragraphs: [
          'A strong model can grade outputs against a rubric at scale, but judges carry biases: they favor longer answers, positions in pairwise comparisons, their own family’s style, and confident prose. Design judge prompts with explicit criteria, reference answers or evidence, and anchored rating scales; randomize pairwise order; and compare judges to human annotations on a stratified sample. Measure agreement with Cohen’s kappa or correlation, not raw accuracy, because chance agreement inflates agreement when one rating dominates.',
          'Judge calibration can drift when models or prompts change, and judges may be fooled by fluent unsupported claims. For high-stakes decisions, combine automated judges with deterministic checks and periodic human audit. Keep the judge model version and prompt in evaluation metadata; re-calibrate when updating. Where possible, turn subjective criteria into verifiable proxies: extraction fields, citation support, schema conformance, retrieval score thresholds.',
        ],
        formula: {
          label: 'Cohen’s kappa for judge–human agreement',
          expression: 'κ = (p_o - p_e) / (1 - p_e)',
          note: 'p_o is observed agreement and p_e is chance agreement from marginal rates. If both label 50% positive and agreement is 60%, p_e = 0.5 and κ = 0.2 — much lower than the raw 60% suggests.',
        },
        checklist: [
          'Publish the rubric, sample size, and judge prompt/version with every reported score.',
          'Validate automated judges against human labels per slice and per label class.',
          'Use randomized A/B order and length controls for pairwise judgments.',
        ],
      },
      {
        title: 'Runtime guardrails and defense in depth',
        paragraphs: [
          'Guardrails enforce policy at runtime, independent of model goodwill. Input guards classify PII, jailbreak attempts, prompt injection, and disallowed topics; retrieval guards enforce tenant/document permissions and allowlisted sources; execution guards validate tool arguments and require human confirmation for writes; output guards verify schema, citation support, PII leakage, toxicity, and refusal rules. Prefer deterministic allowlists and validators around high-risk paths, and use ML classifiers only where rules cannot express the policy. Track false positives (blocking safe requests) and false negatives (letting harmful ones through) separately.',
          'Design for failure: timeouts, empty retrieval, malformed model JSON, provider outages, and rate limits should produce a safe fallback or explicit abstention, not a hang or confident fabrication. Redact secrets from logs and prompts, encrypt/retain only what policy allows, and make cross-tenant isolation a hard invariant enforced in code. Combine guardrails with rate limits, spending caps, and audit trails. Evaluate the guardrail layer with an adversarial suite (prompt injection in retrieved docs, encoded payloads, PII in tool outputs) and track block rate alongside user impact.',
        ],
        formula: {
          label: 'Expected residual harm',
          expression: 'residual_risk = attack_rate × (1 - detection_rate) × impact;   false_block_rate = safe_requests_blocked / safe_requests_total',
          note: 'Lowering the guard threshold increases detection but also false blocks. Set thresholds from a labeled adversarial/benign set and monitor both rates in production.',
        },
      },
    ],
    workedExample: {
      title: 'Judge calibration hides behind 80% agreement',
      problem:
        'On 200 evaluation examples, an LLM judge agrees with human annotators 160 times (80% agreement). Humans mark 50% of examples positive; the judge marks 45% positive. Compute expected chance agreement and Cohen’s kappa. What does this tell you about using the judge as the only release gate?',
      steps: [
        'Observed agreement p_o = 160 / 200 = 0.80.',
        'Marginal positive rates: P(human=1) = 0.50, P(judge=1) = 0.45. With independence, chance agreement p_e = P(both 1) + P(both 0) = 0.50×0.45 + 0.50×0.55 = 0.225 + 0.275 = 0.50.',
        'Cohen’s kappa κ = (p_o - p_e)/(1 - p_e) = (0.80 - 0.50)/(1 - 0.50) = 0.30/0.50 = 0.60, which is moderate agreement, not excellent.',
        'Note: 80% raw agreement equals chance 50% plus only 30 points of above-chance agreement. With only moderate κ, judge-only decisions can systematically mislabel 10–20% of cases; use the judge as a triage signal alongside deterministic checks and human review of disagreements.',
      ],
      result:
        'p_e = 0.50 and κ = 0.60, moderate agreement. Raw 80% agreement overstates judge reliability and is not sufficient as the sole release gate.',
      takeaway:
        'Calibrate automated judges against human labels with chance-corrected agreement and keep deterministic/guardrail checks in the release gate.',
    },
    extraCode: {
      label: 'Deterministic output guardrail: schema, citations, and PII checks',
      language: 'python',
      code: `import json, re

PII = re.compile(r"\\b(?:\\d{3}-\\d{2}-\\d{4}|[\\w.+-]+@[\\w-]+\\.[\\w.]+)\\b")

def validate_answer(raw, valid_chunk_ids, schema):
    issues = []
    try:
        data = json.loads(raw)
    except json.JSONDecodeError as exc:
        return None, [f"invalid_json: {exc}"]
    if not isinstance(data, dict):
        return None, ["not_object"]

    for field in schema.get("required", []):
        if field not in data:
            issues.append(f"missing_field: {field}")

    for cite in data.get("citations", []):
        if cite not in valid_chunk_ids:
            issues.append(f"unknown_citation: {cite}")

    if PII.search(data.get("answer", "")):
        issues.append("pii_leak")
    if not data.get("citations") and data.get("answer"):
        issues.append("uncited_claim")

    return (data if not issues else None), issues`,
    },
    extraTerms: [
      { term: 'LLM-as-a-judge', definition: 'Using a language model to grade another model’s outputs against a rubric; requires calibration against human labels.' },
      { term: 'Faithfulness', definition: 'The degree to which every claim in an answer is supported by the provided evidence or context.' },
      { term: 'Red-teaming', definition: 'Adversarial testing that probes safety, prompt injection, data exfiltration, and policy bypasses before attackers do.' },
    ],
    extraPitfalls: [
      'Reporting judge scores without measuring agreement against human labels or checking position/length bias.',
      'Evaluating only the final answer and missing whether retrieval failed, a tool was called unsafely, or a guardrail was bypassed.',
    ],
    extraFailureModes: [
      {
        symptom: 'A prompt/model update passes the average quality judge but customers report leaked internal data',
        cause: 'Evaluation suite measured helpfulness only; output PII/citation/permission guardrails were not part of the release gate.',
        fix: 'Add deterministic PII/secret checks, tenant permission tests, citation validation, and adversarial prompt-injection cases to the release gate before canary rollout.',
      },
    ],
  },
};
