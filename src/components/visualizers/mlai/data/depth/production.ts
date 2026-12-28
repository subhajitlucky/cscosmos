import type { MlDepthContent } from '../concepts';

export const productionDepth: Record<string, MlDepthContent> = {
  'experiment-tracking-repro': {
    technical: [
      {
        title: 'Anatomy of a reproducible training run',
        paragraphs: [
          'A training run is identified by everything that affects its output: code revision, environment (Python and library versions, CUDA/cuDNN, hardware), data snapshot or query, feature definitions, label version, hyperparameters, preprocessing, random seeds, and checkpoint/evaluation code. Logging only the learning rate and a metric is not reproducibility. Assign a run ID and record a content hash over code commit, config, environment lock, and dataset/snapshot ID; store artifacts (checkpoints, vocabularies, scalers, evaluation reports) in immutable object storage with lineage back to the run.',
          'Determinism is a spectrum. Exact bitwise reproducibility requires fixed seeds, deterministic kernels, fixed data order, and identical hardware/software; GPU reductions and some libraries remain nondeterministic unless deterministic flags are enabled, which may slow training. Statistical reproducibility — rerunning with different seeds and obtaining the same conclusion within expected variance — is often more useful than bitwise reproducibility. Log per-step or per-epoch training/validation metrics, system metrics, and dataset statistics so anomalies can be explained after the fact.',
        ],
        formula: {
          label: 'Run identity hash',
          expression: 'run_id = H(code_commit, config_json, dataset_snapshot_id, env_lock_hash, seed)',
          note: 'H is a cryptographic hash. Store the manifest with the checkpoint and metrics; two runs with the same ID should be equivalent under the stated determinism assumptions.',
        },
        checklist: [
          'Record code commit and environment lockfile/container digest with every run.',
          'Pin dataset snapshot and feature/label versions; never point a run at a mutable “latest” table.',
          'Save random seeds and deterministic flags; document what is not bitwise reproducible.',
        ],
      },
      {
        title: 'Comparing experiments without fooling yourself',
        paragraphs: [
          'Validation metrics are random variables. A single run with a different seed can beat the baseline by luck, especially on small test sets or when selecting the best of many trials. Report mean and standard deviation across seeds (or repeated CV folds), and compare paired runs on the same folds/seeds to reduce variance. A difference smaller than the seed noise is not evidence of improvement; choose the number of seeds and minimum detectable difference before running the sweep.',
          'Hyperparameter search itself overfits the validation set if you evaluate too many configurations on the same folds. Keep a final test set untouched, limit the search space using domain knowledge, log all trials (not just winners), and consider nested CV or a fresh validation window for final selection. Watch for multiple-comparison effects across metrics and slices: a small p-value among dozens of subgroup checks is expected by chance. Pre-register primary metrics and guardrails, and treat exploratory slices as hypotheses for future tests.',
        ],
        formula: {
          label: 'Mean, standard error, and paired difference',
          expression: 'mean = (1/n)Σxᵢ;  SE = s/√n;  paired diff dᵢ = xᵢᴮ - xᵢᴬ;  SE(d) = s_d/√n',
          note: 'Pair runs by seed/fold. If seeds are reused across the two models, the paired standard error is usually smaller than the unpaired one.',
        },
      },
      {
        title: 'Artifacts, model registry, and promotion',
        paragraphs: [
          'A model artifact should include weights, preprocessing/tokenizer state, inference config, model card, evaluation report, and pointers to the dataset and code that produced it. A model registry adds versions, stage transitions (candidate → validated → canary → production), owners, and rollback references. Promotion should be gated on reproducible checks: evaluation on the agreed test window, slice metrics, latency/cost budget, security/licensing review, and compatibility with the serving contract. Record the exact artifact digest served in production and in experiment logs.',
          'When an incident happens, traceability matters more than cleverness. If production is serving model v42, you need to retrieve its training data snapshot, feature versions, evaluation evidence, and previous rollback version in minutes. Immutable artifact storage plus a registry entry with lineage turns a frantic investigation into a lookup. Treat deletion/privacy requests with tombstones and lineage so derived artifacts can be rebuilt or removed consistently.',
        ],
        formula: {
          label: 'Promotion gate',
          expression: 'promote iff primary_metric_CI_low > baseline_metric AND guardrail_violations = 0 AND p95_latency ≤ budget AND cost ≤ budget',
          note: 'Use confidence intervals rather than point estimates for noisy metrics; guardrails are hard constraints even if the primary metric improves.',
        },
      },
    ],
    workedExample: {
      title: 'Three paired seeds show whether a 0.9-point gain is real',
      problem:
        'Model A (baseline) and model B (new feature) are trained with the same three seeds. Validation PR-AUC: A = [0.812, 0.818, 0.815], B = [0.824, 0.826, 0.822]. Compute the paired differences, their mean, standard error, and a rough t-statistic. What should you report?',
      steps: [
        'Paired differences B - A per seed: [0.824-0.812, 0.826-0.818, 0.822-0.815] = [0.012, 0.008, 0.007].',
        'Mean difference = (0.012 + 0.008 + 0.007)/3 = 0.027/3 = 0.009.',
        'Deviations from 0.009: [0.003, -0.001, -0.002]; squares sum = 9e-6 + 1e-6 + 4e-6 = 14e-6. Sample variance = 14e-6/2 = 7e-6; s_d = sqrt(7e-6) ≈ 0.00265.',
        'SE of mean difference = s_d/√3 ≈ 0.00265/1.732 ≈ 0.00153. t = 0.009/0.00153 ≈ 5.9 with 2 degrees of freedom — note that with only 2 df, the t critical value is large (4.30 for 95% two-sided), so even this gap has limited statistical power with 3 seeds.',
        'Also report the means: A mean 0.815, B mean 0.824, gain +0.009 absolute (+1.1% relative). Run more seeds (e.g., 5–8) if the decision hinges on a narrow margin, and verify the improvement holds on a held-out time window.',
      ],
      result:
        'Paired mean difference +0.009 PR-AUC, paired SE ≈ 0.0015, t ≈ 5.9 (df=2). The direction is consistent across seeds, but three seeds is few for a high-confidence claim; report median/mean with CI and intended test window.',
      takeaway:
        'Pairing seeds reduces variance and reveals consistency; always report uncertainty and test-window performance, not a single best run.',
    },
    extraCode: {
      label: 'Log a reproducible run manifest',
      language: 'python',
      code: `import hashlib, json, platform, subprocess, uuid
from datetime import datetime, timezone
from pathlib import Path

def git_sha():
    return subprocess.check_output(["git", "rev-parse", "HEAD"], text=True).strip()

def run_manifest(config, dataset_id, seed, lockfile="requirements.lock"):
    env_hash = hashlib.sha256(Path(lockfile).read_bytes()).hexdigest()
    payload = {
        "code_commit": git_sha(),
        "config": config,
        "dataset_id": dataset_id,
        "env_lock_sha": env_hash,
        "seed": seed,
        "python": platform.python_version(),
    }
    payload["config_sha"] = hashlib.sha256(
        json.dumps(config, sort_keys=True).encode()
    ).hexdigest()
    payload["run_id"] = hashlib.sha256(
        json.dumps(payload, sort_keys=True).encode()
    ).hexdigest()[:16]
    payload["created_at"] = datetime.now(timezone.utc).isoformat()
    return payload

manifest = run_manifest({"lr": 3e-4, "batch": 32}, "orders@snapshot-2026-10-01", seed=42)
print(json.dumps(manifest, indent=2))`,
    },
    extraTerms: [
      { term: 'Model registry', definition: 'A catalog of model versions with lineage, stage, owner, and artifact digests used for promotion and rollback.' },
      { term: 'Data snapshot', definition: 'An immutable, identified version of a dataset at a point in time used for reproducible training and evaluation.' },
      { term: 'Nondeterminism', definition: 'Run-to-run variation from random seeds, data order, or non-deterministic hardware/library operations.' },
    ],
    extraPitfalls: [
      'Logging only the best metric from a hyperparameter sweep and dropping the failed runs and their configs.',
      'Tracking metrics without saving the dataset snapshot, environment lockfile, and preprocessing artifacts needed to reproduce the result.',
    ],
    extraFailureModes: [
      {
        symptom: 'Nobody can reproduce the model that won last week’s evaluation',
        cause: 'The run pointed at mutable tables, seeds/hyperparameters were overwritten, and code changed after the run without a version tag.',
        fix: 'Pin dataset snapshots and feature versions, log complete configs/seeds/environment hashes, store checkpoints immutably, and register the model artifact with lineage.',
      },
    ],
  },

  'model-serving-inference': {
    technical: [
      {
        title: 'Latency budgets, queueing, and Little’s law',
        paragraphs: [
          'Online serving has a latency budget for every request, typically expressed at p95 or p99 rather than the mean. Break the budget into network hop, queue wait, feature lookup, preprocessing/tokenization, model inference, postprocessing, and response serialization; leave explicit headroom for traffic bursts. Tail latency is dominated by queueing: as utilization approaches 100%, waits explode nonlinearly, so capacity planning targets a utilization ceiling (often 60–80% depending on burstiness and SLO).',
          'Little’s law connects throughput, concurrency, and latency: L = λ · W, where L is average number of in-flight requests, λ is throughput (requests/second), and W is average time in system (seconds). If a service must handle 80 requests/second at 250 ms p95, steady-state concurrency is at least 20 requests; if each GPU worker can keep 8 sequences in flight while meeting p95, two workers are needed before redundancy/margin. Throughput and latency trade off with batching: bigger batches improve GPU utilization but increase per-request queueing delay.',
        ],
        formula: {
          label: 'Little’s law and latency budget',
          expression: 'L = λ · W;   budget: t_queue + t_features + t_preprocess + t_infer + t_post ≤ SLO_p95 - margin',
          note: 'λ is requests per second, W is latency in seconds, L is in-flight requests. Measure p95/p99 per component; averages hide tail latency.',
        },
      },
      {
        title: 'Inference optimization: batching, KV cache, and quantization',
        paragraphs: [
          'LLM decoding is largely memory-bandwidth bound: each generated token requires reading model weights and the KV cache, so throughput rises with batch size until compute or memory limits bind. Continuous batching schedules new requests into running batches at token boundaries, improving GPU utilization; the tradeoff is increased queueing and inter-token latency for individual requests. Paged attention manages KV cache in blocks to reduce fragmentation; grouped-query attention reduces the number of KV heads and therefore cache memory. Quantization reduces weight/KV bytes (FP16 → INT8 → INT4) and often speeds memory-bound decoding, but changes outputs and can hurt rare-token or long-context quality; validate quality and latency on representative prompts.',
          'Memory planning must include weights, KV cache, activations, CUDA graphs/workspace, and fragmentation. For a transformer with L layers, n_kv_heads KV heads, head dimension d_head, sequence length S, batch B, and b bytes per element, the KV cache is approximately 2 · L · n_kv_heads · d_head · S · B · b. A 32-layer model with 8 KV heads, head_dim 128, fp16, batch 16, and 4,096-token context needs 2 × 32 × 8 × 128 × 4,096 × 16 × 2 bytes ≈ 8.6 GB just for KV cache — often larger than weight savings from quantization.',
        ],
        formula: {
          label: 'KV cache memory (no paging/quantization)',
          expression: 'KV_bytes ≈ 2 · L · n_kv_heads · d_head · S · B · bytes_per_elem',
          note: 'The factor 2 is for keys and values. Longer contexts and larger batches scale memory linearly; quantization of KV cache can halve or quarter this.',
        },
        checklist: [
          'Measure p50/p95/p99 latency and throughput under realistic prompt/output length distributions.',
          'Plan VRAM for weights + KV cache + activations + overhead; test long-context worst cases.',
          'Validate quantized models on task quality, not only perplexity, before rollout.',
        ],
      },
      {
        title: 'Reliability, rollout, and graceful degradation',
        paragraphs: [
          'Serving reliability is an engineering contract: health and readiness checks, timeouts on every dependency, connection pooling, retries with budgets, circuit breakers for failing upstreams, and overload protection (load shedding or graceful rejection) so one slow dependency does not cascade. Models should load once and be kept warm; cold starts are hidden behind readiness gates or pre-warmed pools. Versioned model artifacts, deterministic preprocessing, and compatibility checks between feature schema and model expected schema prevent silent prediction errors.',
          'Rollout should be staged: shadow traffic (log predictions without acting), canary (small traffic slice), then progressive percentage with automated guardrails on error rate, latency, and business metrics. Keep a fast rollback pointer and a fallback baseline (rule-based score or previous model) that returns useful decisions if the model or feature service fails. Log inputs/outputs with privacy redaction, request IDs, model version, and timings so debugging and audits connect serving behavior back to offline experiments.',
        ],
        formula: {
          label: 'Replica capacity estimate',
          expression: 'replicas ≥ ceil(λ_target / throughput_per_replica) with utilization ≤ 0.7;   spare ≥ N+1 for HA',
          note: 'throughput_per_replica must be measured at the p95 latency SLO, not peak batch throughput. Include headroom for bursts and rolling deploys.',
        },
      },
    ],
    workedExample: {
      title: 'Latency budget, concurrency, and KV-cache memory for an LLM endpoint',
      problem:
        'An LLM service has a 400 ms p95 time-to-first-token SLO and must handle 60 requests/second at peak. The planned GPU worker can hold 12 concurrent sequences while meeting the SLO. The model has 32 layers, 8 KV heads, head_dim 128, fp16, and will serve batch 16 at 4,096-token context (a single worker batches up to 16 sequences). Does the worker handle the traffic, and how much KV cache does a full batch need?',
      steps: [
        'Little’s law: required concurrency L = λ × W = 60 × 0.400 = 24 in-flight requests at peak.',
        'Each worker supports 12 concurrent sequences at the SLO, so minimum workers = ceil(24 / 12) = 2; with N+1 availability, plan 3 workers or more depending on burst headroom (utilization target ≤ 70% suggests 24/12/0.7 ≈ 2.9 → 3 workers).',
        'KV cache per token = 2 × L_layers × n_kv_heads × head_dim × bytes = 2 × 32 × 8 × 128 × 2 bytes = 131,072 bytes = 128 KiB per token.',
        'For batch 16 at 4,096 tokens: 16 × 4,096 × 131,072 bytes = 8,589,934,592 bytes ≈ 8.59 GB. That is before weights (e.g., 7B fp16 ≈ 14 GB), activations, and workspace, so a 24 GB GPU is tight; quantizing KV cache or limiting batch/context is necessary.',
      ],
      result:
        'Peak concurrency 24 → at least 2 workers by concurrency and about 3 for 70% utilization; KV cache for full batch 16 × 4k context is ~8.6 GB, leaving very little headroom on a 24 GB GPU.',
      takeaway:
        'Serving capacity is a joint latency, concurrency, and memory calculation; KV cache often determines whether a configuration fits.',
    },
    extraCode: {
      label: 'Inference endpoint with timeout, fallback, and timing logs',
      language: 'python',
      code: `import asyncio, time, uuid
from fastapi import FastAPI

app = FastAPI()

@app.get("/health")
def health():
    return {"ok": True}

async def score_with_model(payload):
    await asyncio.sleep(0.08)  # placeholder for feature lookup + model call
    return {"score": 0.87, "model": "ranker-v42"}

def fallback_score(payload):
    return {"score": 0.35, "model": "rules-v1-fallback"}

@app.post("/score")
async def score(payload: dict):
    req_id = str(uuid.uuid4())
    t0 = time.perf_counter()
    try:
        result = await asyncio.wait_for(score_with_model(payload), timeout=0.25)
    except (asyncio.TimeoutError, Exception):
        result = fallback_score(payload)
    latency_ms = (time.perf_counter() - t0) * 1000
    result.update({"request_id": req_id, "latency_ms": round(latency_ms, 1)})
    return result`,
    },
    extraTerms: [
      { term: 'P95 latency', definition: 'The 95th percentile of request latency; 95% of requests finish at or below this value.' },
      { term: 'Continuous batching', definition: 'Scheduling new requests into an active inference batch at token boundaries to improve GPU utilization.' },
      { term: 'Circuit breaker', definition: 'A reliability pattern that stops calling a failing dependency temporarily to prevent cascading failures.' },
    ],
    extraPitfalls: [
      'Measuring average latency and GPU utilization while ignores p95/p99 tail latency and queueing under peak load.',
      'Estimating VRAM from model weights alone and forgetting KV cache, activations, CUDA workspace, and fragmentation.',
    ],
    extraFailureModes: [
      {
        symptom: 'Under peak traffic, p95 latency spikes and requests time out in waves',
        cause: 'Queueing at high GPU utilization plus a long-running request blocks batch slots; retries amplify load.',
        fix: 'Cap max batch size and context length, add admission control and timeouts, scale replicas for headroom, separate long-context traffic, and add retry budgets.',
      },
    ],
  },

  'monitoring-drift': {
    technical: [
      {
        title: 'Monitoring layers: system, data, predictions, and outcomes',
        paragraphs: [
          'Monitoring must cover every layer between input event and business outcome. System metrics (availability, latency, error rates, queue depth, GPU utilization) catch operational failures. Data quality metrics (schema violations, null rate, range violations, freshness lag, volume) catch broken pipelines, which often masquerade as model errors. Input drift compares feature distributions to a reference window; prediction drift compares score distributions and alert rates. Outcome metrics (AUC, calibration, recall at budget, business KPI) require delayed labels, so they must be tracked with explicit label-delay awareness and clearly separated from leading indicators.',
          'A fixed threshold on a single metric creates alert fatigue or misses slow degradation. Monitor by segment (region, device, new vs returning users, merchant size) because aggregate stability can hide a severe cohort failure. Compare current windows to an appropriate baseline: same season last year, prior week, or the fixed training distribution depending on the question. Track model version, feature version, and serving path in metric labels so regressions can be attributed to a deploy versus a data change.',
        ],
        formula: {
          label: 'Population Stability Index (PSI)',
          expression: 'PSI = Σ_bins (q_i - p_i) · ln(q_i / p_i)',
          note: 'p is reference proportion, q is current proportion in each bin. Common heuristic: <0.10 stable, 0.10–0.25 investigate, >0.25 notable shift. It is symmetric but sample-size and binning sensitive.',
        },
        checklist: [
          'Separate operational alerts, data-quality alerts, drift alerts, and outcome alerts with different owners.',
          'Compare drift against both the training reference and recent rolling windows.',
          'Track metrics by slice and model/feature version; check null rates and schema first.',
        ],
      },
      {
        title: 'Covariate shift, label shift, and concept drift',
        paragraphs: [
          'Drift is not one phenomenon. Covariate shift changes P(X) while P(Y|X) stays fixed (for example, a marketing campaign changes the mix of device types); a model may still rank well but calibration or thresholds can drift. Label shift changes P(Y) (fraud prevalence rises during holidays), which changes optimal thresholds and expected alert volume. Concept drift changes P(Y|X): the relationship itself changes, such as user behavior after a competitor launch or a pricing change that alters demand elasticity. Distinguishing them matters because retraining on more of the same data helps some and not others; threshold recalibration may fix label shift, while concept drift needs fresh labels and retraining.',
          'Drift can be benign or a symptom of a pipeline bug. A feature pipeline that silently starts emitting nulls or default zeros, a changed timezone, or a newly deployed upstream service will look like dramatic drift. Investigate data quality and lineage first. Use statistical tests (KS for continuous features, chi-square for categoricals) with minimum sample sizes, and account for multiple testing when scanning many features. Combine statistical significance with effect size and business impact: a tiny distribution shift on an unimportant feature should not page anyone.',
        ],
        formula: {
          label: 'Delayed outcome evaluation',
          expression: 'available_outcomes(t) = events with t_pred + Δ_label ≤ t;  metric(t) computed only on mature cohort',
          note: 'At day t, recent predictions lack labels for Δ_label days (or longer). Reporting AUC on partially observed recent data biases toward easy/fast outcomes.',
        },
      },
      {
        title: 'Alert policy, retraining triggers, and rollback',
        paragraphs: [
          'Design alerts around decisions. Tier 1 pages for availability, severe latency, or error spikes. Tier 2 opens a ticket for schema violations, freshness breaches, and major drift. Tier 3 feeds a weekly review for slow drift, calibration error, and slice regressions. Attach a playbook to each alert: verify dashboards and recent deployments, compare slices, inspect raw feature distributions, check label availability, and decide between rollback, threshold update, or retrain. Alert thresholds should account for natural traffic cycles and minimum volume so low-traffic hours do not flap.',
          'Retraining should be a controlled pipeline, not an automatic infinite loop. Trigger candidates include scheduled cadence, drift/performance thresholds, and new data volume since last retrain. Before promotion, every retrain must pass data-quality gates, out-of-time evaluation, slice checks, calibration checks, and shadow/canary tests; store the previous production model for instant rollback. Automated retraining without these gates can chase noise or poison itself through feedback loops. Keep a manual override and document who approved each promotion.',
        ],
        formula: {
          label: 'Minimum sample size intuition for alerts',
          expression: 'SE(mean) ≈ σ/√n;   required n grows as (z·σ / margin)²',
          note: 'A detection threshold smaller than sampling noise will fire randomly. With rare events (low positive rate), outcome metrics need far more samples than aggregate traffic.',
        },
      },
    ],
    workedExample: {
      title: 'Distinguish a benign shift from a real performance drop',
      problem:
        'On day 3 after a marketing campaign, a churn model’s mean score drops from 0.18 to 0.14 and PSI on the tenure feature is 0.29. Outcome labels need 14 days, so AUC is not yet available for the new cohort; last available AUC (day -14 to day -1) is 0.84. What should the team do?',
      steps: [
        'Compute/review PSI: 0.29 on tenure indicates a substantial shift in the input distribution; inspect whether the campaign brought in newer customers with shorter tenure. If so, this is covariate shift, not necessarily model failure.',
        'Check operational and data-quality metrics first: null rate, schema, feature freshness, and upstream version changes. Rule out a pipeline bug before assuming behavior changed.',
        'Because labels have not matured, do not use the recent unlabeled scores to compute AUC. Wait or use a proxy outcome available sooner, and evaluate the campaign cohort once 14-day labels exist.',
        'Segment by tenure bucket: compare score distribution and calibration (predicted vs observed churn) for new vs existing cohorts. If calibration shifts, consider recalibrating on recent labeled data or adjusting thresholds for the new mix; if ranking within cohorts is still fine, no emergency retrain.',
        'Set a dated review for day 14 when labels arrive; if recall at budget drops materially in the campaign cohort, trigger retraining with a data-quality gate and shadow evaluation before rollout.',
      ],
      result:
        'PSI 0.29 flags a real input shift, but the correct action is investigate/segment and wait for labels; premature retraining on unlabeled drift or old outcomes risks a worse model.',
      takeaway:
        'Drift metrics are leading indicators; decisions require checking data quality, segmenting, and using mature outcome metrics, not reacting to one alert.',
    },
    extraCode: {
      label: 'PSI and KS diagnostics with minimum-sample guardrails',
      language: 'python',
      code: `import numpy as np

def psi(reference, current, bins=10, eps=1e-6):
    if len(current) < 100:
        return None
    edges = np.quantile(reference, np.linspace(0, 1, bins + 1))
    edges[0], edges[-1] = -np.inf, np.inf
    p = np.histogram(reference, bins=edges)[0] / len(reference)
    q = np.histogram(current, bins=edges)[0] / len(current)
    p = np.clip(p, eps, None); q = np.clip(q, eps, None)
    return float(np.sum((q - p) * np.log(q / p)))

def ks_stat(reference, current):
    a = np.sort(reference); b = np.sort(current)
    grid = np.concatenate([a, b])
    cdf_a = np.searchsorted(a, grid, side="right") / len(a)
    cdf_b = np.searchsorted(b, grid, side="right") / len(b)
    return float(np.max(np.abs(cdf_a - cdf_b)))

print("PSI:", psi(ref_scores, new_scores, bins=10))
print("KS:", ks_stat(ref_scores, new_scores))`,
    },
    extraTerms: [
      { term: 'Covariate shift', definition: 'A change in the input feature distribution P(X) while the conditional label distribution P(Y|X) is unchanged.' },
      { term: 'Concept drift', definition: 'A change in the relationship P(Y|X) between features and outcomes over time, requiring retraining or adaptation.' },
      { term: 'Delayed label', definition: 'An outcome observed only after a maturation window, creating a lag between predictions and available performance metrics.' },
    ],
    extraPitfalls: [
      'Alerting on every statistically significant drift metric without minimum sample-size and business-impact thresholds.',
      'Automatically retraining on newly arrived data without data-quality gates, out-of-time validation, and shadow evaluation.',
    ],
    extraFailureModes: [
      {
        symptom: 'A feature drift alert fires and predictions degrade sharply within hours',
        cause: 'An upstream pipeline stopped populating a feature, so serving fills a default value (silent data corruption, not organic drift).',
        fix: 'Alert on null rate, default-value rate, schema, and freshness before drift; validate feature parity with an online/offline check; rollback or restore the pipeline.',
      },
    ],
  },

  'online-evaluation': {
    technical: [
      {
        title: 'Why randomized online experiments are the gold standard',
        paragraphs: [
          'Offline validation estimates performance on historical data, not the causal effect of deploying a model in the product. Deploying changes user behavior, triggers feedback loops, and shifts traffic mixes; offline evaluation cannot see whether the new ranking increases long-term retention or simply captures clicks. A randomized controlled A/B test assigns users (or another suitable unit) to control and treatment via a deterministic hash, holds everything else constant, and compares pre-registered metrics. The difference in means estimates the average treatment effect under assumptions of no interference and consistent assignment.',
          'Randomization must happen at the right unit and stay consistent: if treatment changes user experience, randomize by user, not by request, or the same user flickers between models and contaminates both arms. Hash user_id with a salt tied to experiment ID so assignment is stable across services. Check sample ratio mismatch (SRM): if the split is supposed to be 50/50 and observed traffic is far from it, randomization or logging is broken and results are invalid. Choose primary metric, guardrails, and analysis window before looking at data.',
        ],
        formula: {
          label: 'Average treatment effect and SRM check',
          expression: 'ATE = E[Y|T=1] - E[Y|T=0];   χ²_SRM = (n_A - n/2)²/(n/2) + (n_B - n/2)²/(n/2)',
          note: 'Under a valid 50/50 split, χ² is approximately chi-square with 1 df. A large value (e.g., >10.8 at p<0.001) signals assignment/logging problems.',
        },
      },
      {
        title: 'Power, metric variance, and experiment duration',
        paragraphs: [
          'Experiments need enough samples to detect an effect that matters. For a two-arm test with a continuous or proportion metric of variance σ² and minimum detectable effect δ, the approximate sample size per arm is n ≈ 2(z_{1-α/2} + z_{1-β})² σ² / δ². Smaller effects need quadratically more data. For ratio metrics (clicks per session, revenue per user) use the delta method or bootstrap to estimate variance; for heavy-tailed metrics, cap outliers or use variance reduction like CUPED (using pre-experiment covariates to strip predictable variance).',
          'Peeking at results and stopping when p < 0.05 inflates false positives. Use a fixed sample size/duration, sequential testing methods designed for continuous monitoring, or group-sequential boundaries. Run at least one full business cycle (typically 1–2 weeks) to avoid day-of-week effects, and plan for novelty and primacy effects. Keep guardrail metrics (latency, error rate, unsubscribe/complaint rate, fairness slices) with non-inferiority bounds so a gain in one metric cannot hide harm elsewhere.',
        ],
        formula: {
          label: 'Sample size per arm (two-sided test)',
          expression: 'n ≈ 2 (z_{1-α/2} + z_{1-β})² σ² / δ²',
          note: 'For 95% confidence (α=0.05) and 80% power, (1.96 + 0.84)² ≈ 7.85, so n ≈ 15.7 σ²/δ². For proportions, σ² ≈ p(1-p).',
        },
        checklist: [
          'Pre-register primary metric, guardrails, analysis unit, and stopping rule.',
          'Check SRM before interpreting any outcome; verify assignment stability and exposure logging.',
          'Report confidence intervals and practical significance, not only p-values.',
        ],
      },
      {
        title: 'Interleaving, bandits, and non-randomizable rollouts',
        paragraphs: [
          'Some products cannot randomize at the user level or cannot wait weeks. Interleaving blends results from two rankers in one session and measures which ranker’s items users prefer; it is far more sensitive than A/B for ranking relevance but only measures relative preference, not long-term business outcomes. Multi-armed bandits adapt traffic allocation toward better arms while exploring; they reduce regret during experimentation but complicate inference and can amplify novelty or feedback effects. Shadow deployment logs new model predictions without acting on them, useful for catching latency and error issues but not causal impact.',
          'When user-level randomization is impossible (marketplace network effects, shared inventory, geo pricing), use switchback tests (alternate treatments by time block in a region), cluster/geo randomization, or difference-in-differences with a parallel-trends check. Interference violates the simple ATE interpretation; model it explicitly or choose an assignment unit that internalizes spillover. Always keep a holdout for long-term effects when treatment could change user learning or supply. Document the experiment’s interference assumptions and limitations alongside the result.',
        ],
        formula: {
          label: 'Switchback/geo experiment effect',
          expression: 'effect ≈ 2 × (mean_treat_time_blocks - mean_control_time_blocks) after controlling for time trends',
          note: 'Switchback designs alternate treatment by time block within a unit; use cluster-robust standard errors and check that blocks cover comparable periods.',
        },
      },
    ],
    workedExample: {
      title: 'Sample size, duration, and an SRM sanity check',
      problem:
        'A checkout page has baseline conversion p = 10%. The team wants to detect a 5% relative lift (absolute δ = 0.005) with 95% confidence and 80% power. Traffic is 20,000 eligible sessions/day. Later, an experiment supposed to be 50/50 records 10,400 control and 9,600 treatment sessions. Should the team trust the experiment?',
      steps: [
        'Variance of a proportion σ² ≈ p(1-p) = 0.10 × 0.90 = 0.09. δ = 0.005, δ² = 0.000025.',
        'n per arm ≈ 2(z_{0.975} + z_{0.80})² × 0.09 / 0.000025 ≈ 2(1.95996 + 0.84162)² × 0.09 / 0.000025 ≈ 15.6978 × 0.09 / 0.000025 ≈ 56,512 sessions per arm.',
        'Total sessions needed = 113,024. At 20,000/day, duration = 113,024 / 20,000 ≈ 5.65 → 6 days minimum (often run full weeks to cover weekday/weekend variation).',
        'SRM check on observed 10,400 vs 9,600 (total 20,000, expected 10,000 each): χ² = (400²/10,000) + (-400²/10,000) = 16 + 16 = 32.',
        'A chi-square statistic of 32 with 1 df has p < 0.000001, far beyond chance. Do not interpret the treatment effect; investigate assignment hashing, exposure logging, bot filtering, or a bug that drops users in one arm.',
      ],
      result:
        'Need ~56,512 sessions per arm (~6 days at 20k/day, preferably 7). Observed split yields χ²=32 (highly significant SRM), so the experiment is invalid until the pipeline bug is fixed.',
      takeaway:
        'Compute required sample size before launch and always run an SRM check; a broken split invalidates even a large, statistically significant result.',
    },
    extraCode: {
      label: 'Power calculator and SRM chi-square check',
      language: 'python',
      code: `import math
from statistics import NormalDist
from scipy.stats import chi2

def sample_size_per_arm(p, rel_lift, alpha=0.05, power=0.80):
    nd = NormalDist()
    z_alpha = nd.inv_cdf(1 - alpha / 2)
    z_beta = nd.inv_cdf(power)
    sigma2 = p * (1 - p)
    delta = p * rel_lift
    return math.ceil(2 * (z_alpha + z_beta) ** 2 * sigma2 / delta ** 2)

def srm_p_value(n_control, n_treat):
    n = n_control + n_treat
    expected = n / 2
    stat = (n_control - expected) ** 2 / expected + (n_treat - expected) ** 2 / expected
    return stat, 1 - chi2.cdf(stat, df=1)

print("n per arm:", sample_size_per_arm(0.10, 0.05))
print("SRM stat, p:", srm_p_value(10400, 9600))`,
    },
    extraTerms: [
      { term: 'Minimum detectable effect (MDE)', definition: 'The smallest true effect an experiment has a specified probability of detecting at a given sample size and significance level.' },
      { term: 'Sample ratio mismatch (SRM)', definition: 'A significant deviation from the intended treatment/control traffic split, indicating assignment or data collection is broken.' },
      { term: 'CUPED', definition: 'Variance reduction in online experiments using pre-experiment covariates correlated with the outcome metric.' },
    ],
    extraPitfalls: [
      'Peeking repeatedly and stopping an A/B test as soon as p < 0.05, inflating false positive rates.',
      'Randomizing by request/session when treatment affects the user experience across sessions, causing contamination and inconsistent estimates.',
    ],
    extraFailureModes: [
      {
        symptom: 'Experiment reports a large significant lift but product metrics later show no benefit',
        cause: 'Novelty effect, interference between treatment and control (shared marketplace/social graph), or guardrail degradation offsetting the primary metric.',
        fix: 'Run longer to separate novelty, randomize at an appropriate cluster/user level, pre-register guardrails and analyze them with non-inferiority, and validate with a long-term holdout.',
      },
    ],
  },

  'gpu-cost-performance': {
    technical: [
      {
        title: 'GPU economics: memory, compute, and unit cost',
        paragraphs: [
          'GPU cost is driven by three constraints: memory capacity (does the model plus KV cache and activations fit?), memory bandwidth (how fast can weights and cache be read?), and compute (FLOPs, especially for prompt processing and training). Training is often compute-bound; autoregressive LLM decoding is usually memory-bandwidth-bound because each token requires reading much of the model state. Utilization matters economically: a GPU at 20% utilization still costs the same per hour as one at 80%, so batching, routing, and model selection determine cost per 1M tokens and per request.',
          'The basic unit-economics identities are cost per 1M tokens = hourly_GPU_cost × 1e6 / (throughput_tokens_per_second × 3600) and cost per request = GPU cost per request + feature/compute overheads. Lower precision reduces bytes per parameter and can speed memory-bound work, but quality may drop. Smaller models are cheaper per token but may require more retries or higher escalation rates; the true cost includes quality failure costs. Capacity planning must use peak throughput at the p95 latency SLO, not the best benchmark batch size.',
        ],
        formula: {
          label: 'Cost per million tokens',
          expression: 'cost_per_1M = (gpu_hourly_cost × 1e6) / (tokens_per_second × 3600)',
          note: 'Example: $1.50/hour at 1,200 output tokens/s → $1.50e6 / (1,200 × 3,600) ≈ $0.347 per 1M tokens, before redundancy and idle capacity.',
        },
      },
      {
        title: 'Memory accounting: weights, KV cache, and batching',
        paragraphs: [
          'VRAM must hold model weights (params × bytes/param), KV cache for all in-flight sequences, activations/workspace, CUDA graphs, and allocator overhead. Weight precision: FP32 is 4 bytes/param, FP16/BF16 is 2, INT8 is 1, INT4 is roughly 0.5 plus scales. For transformer serving, KV cache grows with layers, KV heads, head_dim, context length, batch size, and precision; grouped-query attention and KV quantization are key levers. Long-context requests can dominate memory even at small batch sizes; paged KV allocation reduces fragmentation but total capacity still sets the concurrency limit.',
          'Batching and scheduling decide throughput. Continuous batching keeps the GPU busy by token-scheduling across requests; maximum batch size trades per-request latency for throughput. On-the-fly quantization, speculative decoding, and prefill/decode disaggregation can improve latency/throughput but add complexity and failure modes. Prompt caching (prefix caching) avoids recomputing shared system prefixes and can greatly reduce prefill cost for repeated prompts. Measure with realistic input/output length distributions and long-tail context lengths, not a single fixed benchmark.',
        ],
        formula: {
          label: 'VRAM and KV cache planning',
          expression: 'VRAM ≈ params·bytes_weight + 2·L·n_kv_heads·d_head·S·B·bytes_kv + activations + workspace',
          note: 'Example: 7B fp16 weights ≈ 14 GB; KV cache for 32 layers, 8 KV heads, head_dim 128, fp16 is 128 KiB/token, so 16 sequences × 4k tokens ≈ 8.6 GB.',
        },
        checklist: [
          'Model VRAM for the longest context and peak batch, plus overhead; load-test before promising a concurrency.',
          'Measure tokens/s at the p95 latency SLO and include idle/redundancy cost in unit economics.',
          'Evaluate quality after quantization and check rare/long-context cases, not only average perplexity.',
        ],
      },
      {
        title: 'Capacity planning, routing, and cost controls',
        paragraphs: [
          'Capacity planning combines traffic forecast, diurnal peaks, SLO latency, concurrency, and failure headroom. Use explicit budgets: expected peak requests/sec × latency SLO gives required concurrency (Little’s law), and throughput per replica at that latency yields replica count plus redundancy. Autoscaling GPU replicas is slower than CPU because model loading takes time; keep warm pools or pre-provisioned nodes for predictable peaks. Reserved/committed capacity is cheaper for baseline load; spot/on-demand can cover bursts if the service tolerates preemption with checkpoint/retry and fallback.',
          'Cost controls operate at multiple levels: route easy requests to smaller models or cached answers, batch offline jobs, cap max output tokens, cache frequent prompts/responses, and reject or queue excess load gracefully. Every optimization has a quality or latency tradeoff; use a model router or cascade with quality gates and monitor escalation rates. Track cost per successful task, per tenant, and per feature, and alert on anomalies (a prompt change that inflates output tokens can double spend overnight).',
        ],
        formula: {
          label: 'Replica capacity from concurrency and SLO',
          expression: 'L = λ · W_p95;   replicas = ceil(L / concurrency_per_replica / target_utilization) + redundancy',
          note: 'Example: λ=80 rps, W=0.25 s → L=20; with 8 concurrent sequences per GPU and 70% target utilization: ceil(20/8/0.7)=4 GPUs, plus N+1 if availability requires.',
        },
      },
    ],
    workedExample: {
      title: 'Cost per million tokens and VRAM fit for 7B on an A10G',
      problem:
        'A 7B-parameter model runs in FP16 on an A10G (24 GB, $1.10/hour) and generates 1,500 output tokens/second at the p95 latency SLO. Compute cost per 1M output tokens. Then check VRAM for batch 8 at 4,096-token context using the KV-cache example (32 layers, 8 KV heads, head_dim 128, FP16). Would INT8 weights change the fit?',
      steps: [
        'Cost per 1M tokens = $1.10 × 1e6 / (1,500 × 3,600) = 1,100,000 / 5,400,000 ≈ $0.204 per 1M output tokens.',
        'FP16 weights = 7B × 2 bytes = 14 GB. KV cache = 2 × 32 × 8 × 128 × 4,096 × 8 × 2 bytes = 4.295 GB (half the batch-16 value). Total ≈ 18.3 GB plus activations/workspace (~1–3 GB), which is tight but plausible on 24 GB with limits; long contexts or larger batches will OOM.',
        'INT8 weights would reduce weights to ~7 GB, freeing ~7 GB for KV cache/headroom; INT4 would be ~3.5 GB before scales. However, quality must be re-evaluated on task metrics.',
        'If traffic requires batch 16 at 4k context, KV cache alone is ~8.59 GB; with FP16 weights total ~22.6 GB plus overhead → likely OOM on 24 GB, so cap batch, shorten context, quantize KV cache, or use a larger GPU.',
      ],
      result:
        '$0.204 per 1M output tokens at 1,500 tok/s on $1.10/hr GPU. FP16 weights 14 GB + KV 4.3 GB fits tightly for batch 8 at 4k; batch 16 or long context requires quantization, smaller batch, or more VRAM.',
      takeaway:
        'Unit economics and VRAM fit are straightforward budgets; KV cache and real SLO throughput often decide the cheapest safe configuration.',
    },
    extraCode: {
      label: 'Plan GPU memory and cost per million tokens',
      language: 'python',
      code: `def plan_vram(params_b, layers, n_kv_heads, head_dim, seq_len, batch, weight_bits=16, kv_bits=16):
    weight_bytes = params_b * 1e9 * weight_bits / 8
    kv_bytes = 2 * layers * n_kv_heads * head_dim * seq_len * batch * kv_bits / 8
    total_gb = (weight_bytes + kv_bytes) / 1e9
    return {"weights_gb": weight_bytes / 1e9, "kv_gb": kv_bytes / 1e9, "total_gb": total_gb}

def cost_per_million(hourly_cost, tokens_per_second):
    return hourly_cost * 1e6 / (tokens_per_second * 3600)

print(plan_vram(7, 32, 8, 128, 4096, 8, weight_bits=16, kv_bits=16))
print(plan_vram(7, 32, 8, 128, 4096, 16, weight_bits=8, kv_bits=8))
print("cost/1M:", round(cost_per_million(1.10, 1500), 3))`,
    },
    extraTerms: [
      { term: 'KV cache', definition: 'Cached key and value tensors for previously processed tokens that avoid recomputation during autoregressive decoding.' },
      { term: 'Continuous batching', definition: 'Iteration-level scheduling that adds and removes requests from a running batch to maximize GPU utilization.' },
      { term: 'Memory-bound decoding', definition: 'Autoregressive generation limited by memory bandwidth for reading weights and KV cache rather than by compute FLOPs.' },
    ],
    extraPitfalls: [
      'Quoting per-token cost from single-request latency instead of throughput at the p95 SLO with realistic batching.',
      'Choosing the cheapest hourly GPU without checking whether the model and KV cache fit, or ignoring reliability/redundancy and idle capacity costs.',
    ],
    extraFailureModes: [
      {
        symptom: 'Serving costs triple overnight while traffic is flat',
        cause: 'Average output length increased after a prompt change (no max-token cap), or batching collapsed because requests became longer, reducing tokens/s and utilization.',
        fix: 'Cap output tokens, monitor prompt/completion length distributions and tokens per successful task, keep batch/context limits, and alert on cost per request and step.',
      },
    ],
  },

  'ml-system-design': {
    technical: [
      {
        title: 'Requirements first: functional and non-functional contracts',
        paragraphs: [
          'An ML system design starts with the decision and users, then constrains the solution with non-functional requirements: latency (p95/p99), throughput, availability, freshness, privacy/security, fairness, explainability, and cost. Write them as measurable SLOs. A fraud scorer at 100 ms p99, 99.99% availability, and explainability for disputes leads to a different architecture than a nightly batch churn report. Draw the end-to-end flow: event ingestion, feature computation (batch + streaming), label collection, training pipeline, evaluation, model registry, online serving with fallback, logging, monitoring, feedback/retraining, and human review.',
          'Identify where consistency is required: offline/online feature parity via shared transforms or a feature store, point-in-time joins, idempotent event processing, and versioned schemas. Decide synchronous versus asynchronous paths: precompute heavy aggregates offline, fetch only a few low-latency keys online, and move non-critical work (logging, embedding updates) off the critical path. Every model call must have a defined behavior on timeout, error, missing features, or out-of-range values.',
        ],
        formula: {
          label: 'Serial availability and latency budget',
          expression: 'A_serial = ∏ A_i;   p95_total ≈ Σ component_latencies;   L = λ · W (capacity)',
          note: 'Five dependencies at 99.9% each produce 99.5% serial availability. Use replication/fallbacks and protect each dependency with timeouts and circuit breakers.',
        },
        checklist: [
          'Write measurable SLOs for latency, availability, freshness, quality, privacy, and cost.',
          'Document every failure mode: stale feature, missing feature, model timeout, upstream outage, malicious input.',
          'Define the fallback path and who is paged when the primary model or feature store fails.',
        ],
      },
      {
        title: 'Trade-offs: quality, latency, cost, and complexity',
        paragraphs: [
          'Architecture is a series of explicit trade-offs. A larger model may improve quality but raise cost and p95 latency; a streaming feature store improves freshness but adds operational complexity; caching improves speed and cost but risks stale answers; a multi-region deployment improves availability but complicates data consistency and cost. Consider simple baselines first (rules, cached score, lightweight model) and only add complexity when it moves a measured constraint. Keep a build-vs-buy and model-size decision record with the numbers that justified it.',
          'Failure isolation and graceful degradation are mandatory. If the model is unavailable, can a rules baseline keep the product working? If feature lookup times out, should the request fail closed (no risky action) or fall back to a conservative score? In high-stakes domains, human confirmation and audit logs are requirements, not extras. Plan rollout stages — shadow, canary, A/B with guardrails, rollback — and ensure logs include model version, feature versions, request IDs, and redacted inputs for debugging.',
        ],
        formula: {
          label: 'Availability with fallback',
          expression: 'A_with_fallback = 1 - (1 - A_primary)(1 - A_fallback)',
          note: 'With primary 99.9% and fallback 99.99%, combined failure probability is 0.001 × 0.0001 = 1e-7. The fallback may have lower quality, but keeps the path available.',
        },
      },
      {
        title: 'Operating the system: monitoring, retraining, and communication',
        paragraphs: [
          'A production ML system is not finished at launch. Define SLIs and alerting: request latency/errors, feature freshness and null/default rates, prediction distribution, score/label drift, delayed outcome metrics, business KPIs, and cost per request. Set error budgets and retraining triggers (scheduled, drift, performance degradation) with gates: data quality, out-of-time validation, slice checks, shadow/canary. Maintain audit logs for model versions, inputs, and decisions to support debugging, appeals, and compliance.',
          'Communication and governance matter as much as code. Publish a model card covering intended use, training data/snapshots, metrics by slice, limitations, and owners. Review privacy (PII minimization, retention, access controls), fairness (disparate error rates), and security (prompt injection, adversarial inputs, tool abuse for LLM systems). Document rollback procedures and incident runbooks. A design answer that names the model but not the data contracts, fallback, monitoring, privacy, and cost is incomplete.',
        ],
        formula: {
          label: 'Error budget and alert threshold',
          expression: 'error_budget = (1 - SLO) × window_requests;   alert when burn_rate = observed_errors / expected_errors > threshold',
          note: 'Example: 99.9% over 30 days allows ~43 minutes downtime or ~0.1% failed requests. Burn-rate alerts catch rapid spend of the budget.',
        },
      },
    ],
    workedExample: {
      title: 'Designing a real-time fraud scoring system end to end',
      problem:
        'Design a fraud model for 5,000 transactions/second at peak, p95 decision latency 150 ms, availability 99.99%, with chargebacks as labels arriving up to 90 days later. The product must work if the ML service degrades. How do the pieces fit, and what does 150 ms mean for architecture?',
      steps: [
        'Functional flow: transaction event → online feature lookup (velocity counts, device history) + model score → policy/threshold → approve/decline/review → async logging → delayed labels → monitoring → retraining.',
        'Latency budget: 150 ms p95 = 35 ms network/serialization + 30 ms feature lookups + 50 ms model = 115 ms of core synchronous work, leaving 35 ms for queueing and headroom; logging stays asynchronous off the critical path. Compute heavy aggregates batch/streaming; keep each online key lookup to single-digit milliseconds.',
        'Capacity: Little’s law L = λW = 5,000 × 0.150 = 750 concurrent in-flight transactions; size replicas for throughput at p95 with ≤70% utilization plus N+1 redundancy across two regions.',
        'Reliability: primary model service 99.95% plus a rules-based fallback (conservative block/allow thresholds) with 99.99% availability → combined failure probability ~5e-8. Circuit-breaker timeouts prevent slow features from hanging checkout.',
        'Labels arrive up to 90 days later: monitor leading indicators (feature/schema health, score/alert-rate drift, manual review outcomes) and mature chargeback metrics on cohorts; trigger retraining only after out-of-time validation and shadow/canary rollout.',
        'Security/compliance: tokenized IDs, PII minimization, audit trail of model/feature versions for disputes, and slice monitoring for merchants/devices to catch fairness/abuse issues.',
      ],
      result:
        'A layered architecture with fast feature lookup, bounded model latency, rules fallback, two-region redundancy, delayed-label-aware monitoring, and gated retraining meets 150 ms p95 and 99.99% availability while keeping fraud losses observable.',
      takeaway:
        'System design connects decision requirements to latency, availability, data freshness, failure handling, and an operating loop — the model is only one component.',
    },
    extraCode: {
      label: 'Score service with budgeted timeout and rule fallback',
      language: 'python',
      code: `import asyncio, logging

log = logging.getLogger("fraud")

async def score_transaction(txn, feature_store, model, budget_ms=120):
    async def primary():
        feats = await asyncio.wait_for(feature_store.get(txn["id"]), timeout=0.035)
        return await asyncio.wait_for(model.predict(feats), timeout=0.060)

    try:
        result = await asyncio.wait_for(primary(), timeout=budget_ms / 1000)
        result["source"] = "model-v42"
        return result
    except (asyncio.TimeoutError, KeyError, RuntimeError) as exc:
        # Conservative fallback keeps checkout available; log for investigation
        log.warning("fallback txn=%s err=%s", txn["id"], exc)
        flagged = txn["amount"] > 5000 or txn["velocity_1h"] > 20
        return {"score": 0.9 if flagged else 0.1, "source": "rules-fallback"}

# Caller should also log request_id, model_version, latency_ms asynchronously.`,
    },
    extraTerms: [
      { term: 'SLO / SLI', definition: 'A service-level objective is a target for a service-level indicator (measurable latency, availability, or quality metric).' },
      { term: 'Graceful degradation', definition: 'Maintaining safe, reduced functionality (for example a rule-based fallback) when a critical ML dependency fails or slows.' },
      { term: 'Error budget', definition: 'The allowed amount of unreliability over a window implied by an SLO, used to balance release velocity and reliability work.' },
    ],
    extraPitfalls: [
      'Designing only the model and skipping data contracts, fallback behavior, monitoring, delayed-label handling, privacy, and cost.',
      'Treating logged outcomes from the current model as unbiased training data without exploration or propensity correction, creating feedback loops.',
    ],
    extraFailureModes: [
      {
        symptom: 'System passes design review but experiences a region-wide checkout outage after a feature-store slowdown',
        cause: 'Synchronous feature lookup lacked a tight timeout/circuit breaker and the ML path had no fallback, so slow calls exhausted request threads.',
        fix: 'Enforce per-dependency timeouts and circuit breakers, move logging/updates off the critical path, add a conservative rules fallback, and load-test degraded dependencies.',
      },
    ],
  },
};
