import type { MlDepthContent } from '../concepts';

export const deepDepth: Record<string, MlDepthContent> = {
  'neural-networks': {
    technical: [
      {
        title: 'Layers, activations, and function composition',
        paragraphs: [
          'A feedforward network composes affine maps with elementwise nonlinearities: h⁽ˡ⁾ = φ(W⁽ˡ⁾h⁽ˡ⁻¹⁾ + b⁽ˡ⁾). Without φ, stacking layers collapses into one linear map; with a nonlinearity, hidden units create features that linear output heads can combine. Width controls how many features a layer can represent; depth lets the network compose features hierarchically. Universal approximation guarantees say a sufficiently wide network can approximate continuous functions on a compact domain, but say nothing about whether gradient descent will find those weights from finite data.',
          'Activation and output choices pair with the loss. ReLU is cheap and sparse but can produce dead units when pre-activations stay negative; GELU and SiLU smooth it; tanh saturates at ±1; sigmoid is useful for binary gates but saturates badly in deep stacks. For binary classification, pair one logit with sigmoid + binary cross-entropy (or use BCEWithLogits); for multi-class, pair logits with softmax + cross-entropy; for regression, use a linear head with MSE, Huber, or quantile loss. Parameter count for one layer is d_in × d_out + d_out, which quickly dominates memory and compute in large models.',
        ],
        formula: {
          label: 'Layer computation and parameter count',
          expression: 'h⁽ˡ⁾ = φ(W⁽ˡ⁾h⁽ˡ⁻¹⁾ + b⁽ˡ⁾);   params(layer) = d_in · d_out + d_out',
          note: 'φ is applied elementwise. No nonlinearity between layers means the composition is linear regardless of depth.',
        },
      },
      {
        title: 'Backpropagation: reverse-mode automatic differentiation',
        paragraphs: [
          'Backpropagation is the chain rule evaluated efficiently on the computation graph. The forward pass saves intermediate activations; the backward pass starts from ∂L/∂ŷ and propagates gradients toward earlier layers using local Jacobians. For a two-layer network with output ŷ, hidden h = φ(W₁x + b₁), and loss L, reverse-mode differentiation costs roughly the same order as the forward pass — independent of the number of parameters — which is why we can train large models at all.',
          'For a two-layer binary classifier with sigmoid output and binary cross-entropy, the gradient at the logit simplifies to p - y. Then ∂L/∂W₂ = (p - y)hᵀ, ∂L/∂h = W₂ᵀ(p - y), and the hidden pre-activation gradient masks this by φ′(z₁). This chain explains vanishing gradients with saturating activations, dead ReLUs, and why gradient magnitudes vary by layer. Always verify custom backward code with finite differences on a small random input; a sign or reshape bug can look like slow learning for hours.',
        ],
        formula: {
          label: 'Two-layer gradient (binary log-loss)',
          expression: 'z₁ = W₁x + b₁; h = φ(z₁); z₂ = W₂h + b₂; p = σ(z₂); δ₂ = p - y; ∇W₂ = δ₂ hᵀ; δ₁ = (W₂ᵀδ₂) ⊙ φ′(z₁); ∇W₁ = δ₁ xᵀ',
          note: '⊙ is elementwise product. Gradients are averages over a mini-batch in practice, optionally with weight decay.',
        },
        checklist: [
          'Pair output activation with the numerically stable loss (use logits directly).',
          'Run a tiny-batch overfit test: the model should reach near-zero loss on a few examples.',
          'Inspect per-layer gradient norms and activation histograms when training stalls.',
        ],
      },
      {
        title: 'Training loops, mini-batches, and debugging',
        paragraphs: [
          'An epoch is one pass over the training set. Mini-batch SGD estimates the full gradient from a random subset, introduces beneficial noise, and fits hardware memory. The batch size trades gradient variance and step count: doubling batch size at fixed learning rate halves the number of updates per epoch and often requires a learning-rate adjustment. Shuffle training data each epoch, accumulate loss weighted by sample counts (not batch means averaged equally if the last batch is smaller), and keep a validation loop that disables dropout and puts batch-normalization layers in evaluation mode.',
          'Debug systematically: verify shapes and dtypes, check that loss decreases on one fixed batch, compare train and validation curves, log gradient norms and parameter updates, and test with a tiny model and tiny dataset. Overfitting one batch kills most pipeline bugs; if it fails, suspect learning rate, missing gradients (detached tensors), label shape mismatches, or a broken loss reduction. For sequence or image data, confirm that augmentation and tokenization produce correctly aligned targets before tuning capacity.',
        ],
        formula: {
          label: 'Mini-batch parameter update',
          expression: 'gₜ = (1/|Bₜ|) Σᵢ∈Bₜ ∇_θ L(f_θ(xᵢ), yᵢ);   θₜ₊₁ = θₜ - η · gₜ',
          note: 'θ includes all trainable weights and biases; η is the learning rate. Optimizers add momentum or adaptive scaling on top of gₜ.',
        },
      },
    ],
    workedExample: {
      title: 'Forward and backward pass through a tiny ReLU network',
      problem:
        'A 2-input, 2-hidden-unit, 1-output network has W₁ = [[0.5, -0.2], [0.1, 0.4]], b₁ = [0, 0], W₂ = [0.7, -0.3], b₂ = 0, ReLU hidden activation, sigmoid output, and binary cross-entropy loss. For x = [1, -1] and y = 1, compute the forward pass and gradients with respect to W₂, W₁, and b₂.',
      steps: [
        'Hidden pre-activations: z₁ = W₁x = [0.5(1) + (-0.2)(-1), 0.1(1) + 0.4(-1)] = [0.7, -0.3]. ReLU: h = [0.7, 0].',
        'Logit: z₂ = W₂h = 0.7(0.7) + (-0.3)(0) = 0.49. Probability p = σ(0.49) = 1/(1+e^-0.49) ≈ 0.6201. Loss = -log(0.6201) ≈ 0.478.',
        'Output gradient δ₂ = p - y = -0.3799. Gradients: ∇W₂ = δ₂ hᵀ = [-0.2659, 0] and ∇b₂ = -0.3799.',
        'Hidden gradient: ∇h = W₂ᵀδ₂ = [0.7(-0.3799), -0.3(-0.3799)] = [-0.2659, 0.1140]. Through ReLU, gradient flows only where z₁ > 0, so δ₁ = [-0.2659, 0].',
        'Input-layer gradients: ∇W₁ = δ₁ xᵀ = [-0.2659(1), -0.2659(-1)] = [-0.2659, 0.2659] for row 1 and [0, 0] for row 2; ∇b₁ = [-0.2659, 0]. The second hidden unit receives zero gradient for this example (dead for this input).',
      ],
      result:
        'Forward: h = [0.7, 0], p ≈ 0.620, loss ≈ 0.478. Gradients: ∇W₂ ≈ [-0.266, 0], ∇W₁ ≈ [[-0.266, 0.266], [0, 0]], ∇b₂ ≈ -0.380.',
      takeaway:
        'Backprop is local error signals multiplied by activation slopes and input activations; dead ReLUs and saturated outputs are visible in these gradients.',
    },
    extraCode: {
      label: 'Minimal NumPy backward pass for a two-layer network',
      language: 'python',
      code: `import numpy as np

def sigmoid(z):
    return 1.0 / (1.0 + np.exp(-np.clip(z, -30, 30)))

def forward_backward(x, y, W1, b1, W2, b2):
    z1 = x @ W1.T + b1          # [batch, hidden]
    h = np.maximum(z1, 0.0)     # ReLU
    z2 = h @ W2.T + b2          # [batch, 1]
    p = sigmoid(z2)
    n = x.shape[0]
    loss = -np.mean(y * np.log(p + 1e-12) + (1 - y) * np.log(1 - p + 1e-12))

    dz2 = (p - y) / n           # [batch, 1]
    dW2 = dz2.T @ h             # [1, hidden]
    db2 = dz2.sum(axis=0)
    dh = dz2 @ W2               # [batch, hidden]
    dz1 = dh * (z1 > 0)         # ReLU derivative
    dW1 = dz1.T @ x             # [hidden, input]
    db1 = dz1.sum(axis=0)
    return loss, dW1, db1, dW2, db2`,
    },
    extraTerms: [
      { term: 'Chain rule', definition: 'The derivative of a composition of functions is the product of local derivatives along the path.' },
      { term: 'Activation function', definition: 'An elementwise nonlinear function applied between affine layers; without it, stacked layers collapse to a linear map.' },
      { term: 'Mini-batch', definition: 'A small random subset of training examples used to estimate the gradient for one update.' },
    ],
    extraPitfalls: [
      'Applying softmax before cross-entropy or sigmoid before BCEWithLogits, causing numerical instability and weaker gradients.',
      'Forgetting to zero gradients between optimizer steps in frameworks like PyTorch, silently accumulating stale gradients.',
    ],
    extraFailureModes: [
      {
        symptom: 'Loss stays around log(2)≈0.693 for a binary classifier and never moves',
        cause: 'Labels are misaligned with inputs, the output layer is saturated, or gradients are detached/broken.',
        fix: 'Overfit one batch of 4–16 examples, print shapes and gradient norms per layer, verify loss and activation pairing, and check the data loader labels.',
      },
    ],
  },

  'optimizers-schedules': {
    technical: [
      {
        title: 'SGD, momentum, and adaptive optimizers',
        paragraphs: [
          'Vanilla SGD updates parameters along the negative mini-batch gradient. Momentum maintains an exponentially decaying velocity vₜ = βvₜ₋₁ + gₜ, so consistent gradient directions accumulate speed while oscillations cancel; Nesterov momentum looks ahead before computing the gradient. Adam adds elementwise adaptive scaling: it tracks exponential moving averages of the gradient (first moment) and squared gradient (second moment), applies bias correction for the initial zero initialization, and divides the step by √v̂ + ε. That makes early steps roughly scale-invariant across parameters, which helps with heterogeneous feature scales but can also overshoot.',
          'AdamW decouples weight decay from the adaptive gradient update: instead of adding L2 to the loss (which Adam then rescales by 1/√v̂), it shrinks weights multiplicatively. This matters for regularization and generalization. SGD with momentum often generalizes well in vision when tuned carefully; Adam/AdamW are standard for transformers and sparse or noisy gradients because they adapt to per-parameter variance. Learning-rate ranges differ by an order of magnitude (e.g., ~0.1 for tuned SGD vs ~1e-4–1e-3 for AdamW), so always tune for the optimizer you choose.',
        ],
        formula: {
          label: 'SGD with momentum and Adam',
          expression: 'SGD: vₜ = βvₜ₋₁ + gₜ; θₜ = θₜ₋₁ - η vₜ.  Adam: mₜ = β₁mₜ₋₁ + (1-β₁)gₜ; vₜ = β₂vₜ₋₁ + (1-β₂)gₜ²; θₜ = θₜ₋₁ - η m̂ₜ/(√v̂ₜ + ε)',
          note: 'm̂ₜ, v̂ₜ are bias-corrected by 1-βᵗ. Typical defaults: β₁=0.9, β₂=0.999, ε=1e-8. AdamW decays θ separately by η·λ.',
        },
      },
      {
        title: 'Learning-rate schedules, warmup, and clipping',
        paragraphs: [
          'The learning rate is the highest-leverage hyperparameter. A simple constant rate often works for small models, but larger models and transformers benefit from warmup and decay. Linear warmup for the first few hundred or thousand steps prevents large early updates when weights are random and gradients are noisy; cosine or inverse-square-root decay then reduces the step size so the model settles into a sharper minimum. One-cycle schedules tie peak LR to batch size and can train quickly, but are less common for fine-tuning where preserving pretrained weights is important.',
          'Gradient clipping by global norm rescales all gradients so their L2 norm is at most a threshold (commonly 1.0). It prevents occasional large batches from exploding updates, especially in recurrent nets, transformers, and mixed precision. Clipping does not fix a systematically too-high learning rate; if gradients are constantly clipped, lower η first. For very large batches, scale LR roughly linearly (or use LARS/LAMB for layer-wise adaptation) and watch for training instabilities; for small batches, gradient noise itself regularizes and smaller LRs may be needed.',
        ],
        formula: {
          label: 'Linear warmup + cosine decay',
          expression: 'η(t) = η_max · t/T_w for t < T_w;   η(t) = η_min + ½(η_max - η_min)(1 + cos(π(t - T_w)/(T - T_w))) after',
          note: 'T is total steps. Start from a nonzero η_min if training continues. Warmup length scales with model size and batch size.',
        },
        checklist: [
          'Log loss, gradient norm, and learning rate per step; spikes are easier to diagnose with all three aligned.',
          'Clip global gradient norm for transformers/RNNs and check how often clipping triggers.',
          'Restore optimizer and scheduler state when resuming training, not just model weights.',
        ],
      },
      {
        title: 'Optimization diagnosis and reproducibility',
        paragraphs: [
          'Loss-curve shapes diagnose most optimizer problems. A loss that increases immediately or becomes NaN usually means the learning rate is too high, gradients exploded, or the loss is numerically unstable (log(0), fp16 overflow). A loss that decreases painfully slowly may mean LR too low, poor initialization, saturating activations, or unnormalized inputs. Oscillating validation loss while training loss falls suggests high LR or overfitting; check both. With AdamW, verify weight decay is not applied to biases and normalization parameters if that matches your recipe, and separate parameter groups for weight decay when needed.',
          'For reproducible runs, log the exact optimizer hyperparameters, betas, epsilon, weight decay, schedule definition, warmup steps, batch size, and seed. Set deterministic flags only when needed — they can slow kernels and are not always bit-exact across hardware. Checkpointing must save model, optimizer, scheduler, and RNG states if exact resume matters. Compare runs at matched step counts or wall-clock budgets, and report variance across seeds when making optimization claims.',
        ],
        formula: {
          label: 'Global gradient-norm clipping',
          expression: 'if ‖g‖₂ > c: g ← g · c / ‖g‖₂',
          note: 'c is the clip norm (e.g., 1.0). Clip per step after backprop and before optimizer.step(). Constant clipping indicates the LR or model scale is wrong.',
        },
      },
    ],
    workedExample: {
      title: 'SGD vs Adam on a badly scaled gradient',
      problem:
        'At a parameter vector w, the loss gradient is g = [2.0, 0.02] (two orders of magnitude different). Compare one step with learning rate 0.01 for SGD and for Adam on its first step with β₁=0.9, β₂=0.999, ε=1e-8.',
      steps: [
        'SGD update: w ← w - 0.01 × [2.0, 0.02] = w - [0.020, 0.0002]. The first coordinate moves 20× faster in absolute terms than the second.',
        'Adam first moments: m = 0.1g = [0.2, 0.002]; bias correction divides by (1-0.9)=0.1, so m̂ = g = [2.0, 0.02].',
        'Second moments: v = 0.001g² = [0.004, 0.0000004]; bias correction divides by (1-0.999)=0.001, so v̂ = g² = [4.0, 0.0004].',
        'Adam update per coordinate: η · g/(|g| + ε) ≈ 0.01 for both [2.0/(√4+ε)=1.0, 0.02/(0.02+ε)≈1.0]. Both coordinates receive roughly a 0.01 step regardless of gradient magnitude.',
      ],
      result:
        'SGD moves [0.020, 0.0002]; Adam moves approximately [0.010, 0.010]. Adam equalizes early progress across scales but can overstep coordinates with tiny true curvature.',
      takeaway:
        'Adaptive optimizers normalize gradient scale per parameter; this helps conditioning but requires a smaller LR and careful validation.',
    },
    extraCode: {
      label: 'AdamW with warmup, cosine decay, and gradient clipping',
      language: 'python',
      code: `import torch

optimizer = torch.optim.AdamW(
    model.parameters(), lr=3e-4, betas=(0.9, 0.999),
    eps=1e-8, weight_decay=0.01,
)

epochs = 3
total_steps = len(loader) * epochs

def lr_lambda(step):
    warmup = 500
    if step < warmup:
        return (step + 1) / warmup
    progress = (step - warmup) / max(1, total_steps - warmup)
    return 0.1 + 0.9 * 0.5 * (1.0 + torch.cos(torch.tensor(3.14159265 * progress)).item())

scheduler = torch.optim.lr_scheduler.LambdaLR(optimizer, lr_lambda)

for step, batch in enumerate(loader):
    optimizer.zero_grad(set_to_none=True)
    loss = loss_fn(model(batch["x"]), batch["y"])
    loss.backward()
    grad_norm = torch.nn.utils.clip_grad_norm_(model.parameters(), max_norm=1.0)
    optimizer.step()
    scheduler.step()
    if step % 50 == 0:
        print(step, float(loss), float(grad_norm), scheduler.get_last_lr())`,
    },
    extraTerms: [
      { term: 'Weight decay', definition: 'A regularization term that shrinks weights toward zero; AdamW applies it separately from the adaptive gradient step.' },
      { term: 'Warmup', definition: 'Gradually increasing the learning rate from a small value at the start of training to avoid unstable early updates.' },
      { term: 'Gradient clipping', definition: 'Rescaling gradients whose norm exceeds a threshold to prevent exploding updates.' },
    ],
    extraPitfalls: [
      'Changing batch size or optimizer without retuning the learning rate, then blaming the architecture.',
      'Resuming from model weights only while resetting Adam moments and scheduler position, causing a loss spike.',
    ],
    extraFailureModes: [
      {
        symptom: 'Loss is fine for hundreds of steps, then suddenly spikes to NaN while training with mixed precision',
        cause: 'Learning rate is too high for the loss scale, or fp16 activations overflow before the scaler skips the step.',
        fix: 'Lower peak LR, add/extend warmup, enable dynamic loss scaling and gradient clipping, and log gradient norms to catch the first spike.',
      },
    ],
  },

  'initialization-normalization': {
    technical: [
      {
        title: 'Variance propagation and initialization',
        paragraphs: [
          'For a layer with n_in inputs and independent weights of variance Var(w), the pre-activation variance is Var(z) ≈ n_in · Var(w) · Var(x) when inputs are roughly zero-mean and independent. If Var(w)=1 and fan-in is 512, the signal variance grows by 512× through a linear layer; after several layers, activations explode or saturate. Initialization picks Var(w) to keep variance stable: Xavier/Glorot scales weights by 2/(n_in + n_out) (or n_in) for tanh/sigmoid linear regions, while He/Kaiming uses 2/n_in for ReLU, compensating for the fact that ReLU zeroes roughly half the variance.',
          'Biases are usually initialized to zero; with normalization layers they are often removed because normalization subtracts the mean anyway. Orthogonal initialization is popular for recurrent nets and deep linear stacks because it preserves norms across long products of weight matrices. Random initialization also breaks symmetry between hidden units; without symmetry breaking (e.g., all weights equal), every hidden unit in a layer computes the same feature and receives the same gradient forever.',
        ],
        formula: {
          label: 'Variance scaling under a linear layer',
          expression: 'Var(z) ≈ n_in · Var(w) · Var(x);   He init: Var(w) = 2 / n_in;   Xavier: Var(w) = 2 / (n_in + n_out)',
          note: 'For ReLU, half the pre-activations are clipped, so the factor 2 restores unit variance. These are expectations under independence assumptions.',
        },
      },
      {
        title: 'Normalization layers and their train/eval behavior',
        paragraphs: [
          'Batch normalization normalizes each feature within a mini-batch: x̂ = (x - μ_B)/√(σ²_B + ε), then applies a learnable scale γ and shift β. During training it maintains running estimates of μ and σ with momentum; during evaluation (model.eval()) it uses those running estimates, not the batch. With small batches, batch statistics are noisy and can hurt; batch size 1 fails in training mode. Layer normalization normalizes across features per example (standard in transformers and RNNs), GroupNorm splits channels into groups and is robust for small-batch vision, and RMSNorm skips mean-centering for speed.',
          'Residual connections add a skip path: y = x + F(x). The Jacobian is I + ∂F/∂x, so gradients have an identity highway even when the residual branch has small derivatives, which makes very deep networks trainable. Pre-norm blocks (normalize before attention/MLP) are easier to train at depth than post-norm blocks and are standard in modern transformers; their outputs grow in scale with depth, often requiring a final norm. Scaling the residual branch initialization (e.g., zero-initializing the last projection) can further stabilize training.',
        ],
        formula: {
          label: 'BatchNorm and residual block',
          expression: 'BatchNorm: x̂ = (x - μ_B)/√(σ²_B + ε); y = γx̂ + β.   Residual: y = x + F(x); ∂y/∂x = I + ∂F/∂x',
          note: 'ε prevents division by zero. During evaluation, μ and σ come from running statistics rather than the current batch.',
        },
        checklist: [
          'Call model.eval() before validation/inference and model.train() before training; batch norm and dropout depend on it.',
          'Use normalization compatible with batch size: BatchNorm for large batches, GroupNorm/LayerNorm for small or variable batches.',
          'Replace biases with normalization parameters carefully; avoid applying weight decay to normalization scales in some recipes.',
        ],
      },
      {
        title: 'Checking signal and gradient health',
        paragraphs: [
          'Healthy deep networks keep activation and gradient scales roughly stable across layers. Instrument them: forward hooks can log per-layer mean, standard deviation, and fraction of zero activations; backward hooks can log gradient norms. A ReLU layer where most activations are zero (dead units) receives little gradient; a layer whose activation standard deviation grows by 10× per layer will overflow. Gradient norms that shrink by orders of magnitude through depth indicate vanishing gradients; norms that blow up indicate exploding gradients or too-high learning rate.',
          'Initialization and normalization interact: normalization reduces sensitivity to initialization choices, but it is not a license to ignore scale — bad initialization still slows early optimization, and residual scale affects stability. For transformers, Pre-LN plus careful scaling of residual projections (sometimes initialized to zero) is common; for CNNs, He init with BatchNorm/GroupNorm and a standard residual stack is a robust default. When debugging, shrink the network to 2–4 layers to see if the problem is depth-related, then scale back up while watching activation statistics.',
        ],
        formula: {
          label: 'Layerwise signal health heuristic',
          expression: 'target: std(h⁽ˡ⁾) ≈ O(1) across layers;  gradient norm ratio ‖g⁽ˡ⁾‖/‖g⁽ˡ⁺¹⁾‖ not trending to 0 or ∞',
          note: 'Exact target scales depend on activation and architecture; investigate monotonic decay or growth across many layers.',
        },
      },
    ],
    workedExample: {
      title: 'Why He initialization keeps activation variance stable',
      problem:
        'A ReLU layer has n_in = 512 inputs with unit variance. Compare the pre-activation standard deviation after one layer if weights are initialized with variance 1 versus He initialization variance 2/512, assuming inputs are independent, zero-mean, and ReLU halves variance.',
      steps: [
        'With Var(w)=1: Var(z) ≈ n_in · Var(w) · Var(x) = 512 · 1 · 1 = 512, so std(z) ≈ √512 ≈ 22.6. After ReLU, about half the units are zero, but the nonzero scale is still 22.6, and another layer would multiply variance again.',
        'He init sets Var(w) = 2/n_in = 2/512 ≈ 0.003906. Then Var(z) ≈ 512 · (2/512) · 1 = 2, so std(z) ≈ √2 ≈ 1.414.',
        'ReLU zeroes roughly half the units and halves the second moment: Var(h) ≈ ½ · Var(z) = 1.0. The activation variance is preserved across layers.',
        'If batch normalization follows, it explicitly rescales the pre-activation distribution, but He init means the initial normalized input is already well-scaled and gradients are not dominated by one layer.',
      ],
      result:
        'Variance 1 weights give pre-activation std ≈ 22.6; He init keeps post-ReLU variance ≈ 1.0 and prevents exponential scale growth.',
      takeaway:
        'Initialization chooses a variance fixed point for signal propagation; normalization stabilizes training but does not replace thinking about scale.',
    },
    extraCode: {
      label: 'Log activation and gradient scales with forward/backward hooks',
      language: 'python',
      code: `import torch

def attach_scale_logs(model, log):
    for name, module in model.named_modules():
        if not isinstance(module, (torch.nn.Conv2d, torch.nn.Linear, torch.nn.LayerNorm)):
            continue
        def fwd_hook(m, inp, out, name=name):
            x = out.detach()
            log.setdefault(name, {})["act_std"] = float(x.std())
            log[name]["act_zero_frac"] = float((x == 0).float().mean())
        def bwd_hook(m, grad_in, grad_out, name=name):
            if grad_out and grad_out[0] is not None:
                log[name]["grad_norm"] = float(grad_out[0].detach().norm())
        module.register_forward_hook(fwd_hook)
        module.register_full_backward_hook(bwd_hook)

log = {}
attach_scale_logs(model, log)
loss = loss_fn(model(x), y)
loss.backward()
for name, stats in list(log.items())[:6]:
    print(name, stats)
optimizer.zero_grad(set_to_none=True)`,
    },
    extraTerms: [
      { term: 'Kaiming / He initialization', definition: 'Weight initialization scaled by 2/fan_in to preserve variance through ReLU layers.' },
      { term: 'LayerNorm', definition: 'Normalization of features within each example; does not depend on batch statistics and is standard in transformers.' },
      { term: 'Dead ReLU', definition: 'A ReLU unit stuck outputting zero for all inputs because its pre-activation is always negative, receiving no gradient.' },
    ],
    extraPitfalls: [
      'Leaving the model in training mode during validation, so BatchNorm uses batch statistics and dropout stays active.',
      'Using BatchNorm with batch size 1 or highly variable batch sizes where batch statistics become unstable.',
    ],
    extraFailureModes: [
      {
        symptom: 'Validation metrics are great during training epochs but collapse when serving a single example',
        cause: 'BatchNorm running statistics were never updated properly, or the model was left in train mode / batch size 1 at inference.',
        fix: 'Verify model.eval(), check running mean/var buffers, warm them up with a representative calibration pass, or switch to GroupNorm/LayerNorm.',
      },
    ],
  },

  'cnns-vision': {
    technical: [
      {
        title: 'Convolution arithmetic and parameter sharing',
        paragraphs: [
          'A 2D convolution slides a learned kernel over the input, sharing weights across spatial locations. For input height H, kernel size K, padding P, stride S, dilation D, output height is floor((H + 2P - D(K-1) - 1)/S) + 1. Each output channel is a learned filter over all input channels, so parameters for one conv layer are (K_h·K_w·C_in + 1)·C_out. Weight sharing gives translation equivariance (a shifted input produces a shifted feature map) and drastically reduces parameters versus fully connected layers, while local receptive fields build hierarchy through stacking.',
          'Stacking convolutions grows the receptive field: a 3×3 conv has receptive field 3, two 3×3 convs cover 5×5 with fewer parameters than one 5×5 conv (2·9=18 vs 25 weights per channel). Stride and pooling reduce spatial resolution and increase downstream receptive field; dilated convolutions expand the receptive field without downsampling. A 1×1 convolution mixes channels at each location (useful in bottlenecks and MLPs), and grouped/depthwise convolutions reduce compute for mobile and edge models.',
        ],
        formula: {
          label: 'Conv output size and parameter count',
          expression: 'H_out = ⌊(H_in + 2P - D(K-1) - 1)/S⌋ + 1;   params = (K_h·K_w·C_in + 1)·C_out',
          note: 'Use the same formula for width. Pooling has no parameters; depthwise-separable convolutions dramatically reduce parameter count when C_in and C_out are large.',
        },
      },
      {
        title: 'Architecture patterns: residual CNNs and vision transformers',
        paragraphs: [
          'Modern CNNs use blocks of convolution + normalization + activation, residual skip connections, and a stem that downsamples early. Bottleneck blocks use 1×1 convs to project high channel counts down before a 3×3 conv and back up, saving FLOPs. Depthwise separable convolutions split spatial filtering (one filter per input channel) from channel mixing (1×1 pointwise conv), reducing parameters roughly by the kernel area factor. Data augmentation (random crops, flips, color jitter, mixup/cutmix) and normalization statistics matching pretraining are part of the architecture recipe.',
          'Vision transformers (ViTs) split an image into patches, project each patch to a token embedding, add positional embeddings, and apply self-attention blocks. Attention gives global context from layer one but lacks the strong locality/translation prior of convolution; ViTs therefore often need more data or pretraining, though modern recipes use hierarchical or hybrid designs. Choose based on data scale and latency constraints: a well-tuned CNN or pretrained EfficientNet/ConvNeXt is strong on moderate datasets; a pretrained ViT or hybrid is competitive when large-scale pretraining is available. Comparing models requires matching preprocessing, augmentation, and input resolution.',
        ],
        formula: {
          label: 'Depthwise separable vs standard convolution parameters',
          expression: 'standard: K² · C_in · C_out;   depthwise separable: K² · C_in + C_in · C_out',
          note: 'Excluding biases: 36,864 vs 4,672 weights (≈7.9× fewer). Including one bias per output channel: 36,928 vs 4,736 (≈7.8× fewer).',
        },
        checklist: [
          'Keep preprocessing (normalization mean/std, interpolation, crop ratio) identical between pretraining and fine-tuning.',
          'Evaluate at the resolution and compression used in deployment, not only on clean val crops.',
          'Report per-class metrics and visual error slices; aggregate accuracy can hide systematic failures.',
        ],
      },
      {
        title: 'Training, validation, and failure analysis for vision',
        paragraphs: [
          'Start from the same input pipeline for train and validation: decode with the right color space, resize/crop consistently, normalize with dataset statistics, and apply augmentation only to training data. Watch for data leakage across near-duplicate images (same scene, burst frames, same patient or product), and split by group rather than random image when duplicates or correlated frames exist. Class imbalance and long-tailed distributions need per-class metrics, resampling or loss weighting, and threshold decisions for rare classes.',
          'Training issues often show up as accuracy gaps. High train accuracy with poor validation accuracy points to overfitting or leakage; check augmentation strength, weight decay, and whether validation images share preprocessing bugs with training. BatchNorm uses running statistics in eval mode — forgetting model.eval() gives inconsistent metrics. For transfer learning, unfreeze the backbone gradually and use a lower LR for pretrained layers. When debugging, inspect confusion matrices and misclassified examples, measure performance by brightness/blur/occlusion/object size, and run a small overfit test on one batch to verify labels and gradients.',
        ],
        formula: {
          label: 'Receptive-field growth by stacking',
          expression: 'RF_{l+1} = RF_l + (K_{l+1} - 1) · ∏_{i≤l} stride_i',
          note: 'Two 3×3 stride-1 convs give RF=5, not 9. Downsampling earlier increases the receptive field of subsequent layers faster.',
        },
      },
    ],
    workedExample: {
      title: 'Output shapes and parameter counts for a vision stem',
      problem:
        'Input images are 224×224×3. A stem uses a 7×7 convolution with stride 2, padding 3, and 64 output channels, followed by a 3×3 "same" convolution (stride 1, padding 1) from 64 to 64 channels. Compute the spatial sizes and parameter counts, then compare the second layer with a depthwise-separable equivalent.',
      steps: [
        'First layer output: H_out = floor((224 + 6 - 7)/2) + 1 = floor(223/2) + 1 = 111 + 1 = 112. Same for width → 112×112×64.',
        'Parameters layer 1: (7·7·3 + 1)·64 = (147 + 1)·64 = 9,472.',
        'Second layer output: floor((112 + 2 - 3)/1) + 1 = 112, preserving 112×112×64. Standard parameters: (3·3·64 + 1)·64 = (576 + 1)·64 = 36,928.',
        'Depthwise-separable version: depthwise 3×3 on 64 channels has 3·3·64 = 576 weights (plus bias 64 if used) and pointwise 1×1 64→64 has 64·64 + 64 = 4,160 weights, totaling 4,736 parameters vs 36,928 — a 7.8× reduction.',
      ],
      result:
        'Stem outputs 112×112×64 then 112×112×64. Standard second conv has 36,928 parameters; depthwise-separable has 4,736 (7.8× fewer).',
      takeaway:
        'Spatial size and parameter count follow simple formulas; depthwise-separable layers make high-resolution mobile models feasible.',
    },
    extraCode: {
      label: 'A small PyTorch conv block with shape verification',
      language: 'python',
      code: `import torch
import torch.nn as nn

class SepConvBlock(nn.Module):
    def __init__(self, c_in, c_out, k=3):
        super().__init__()
        self.depthwise = nn.Conv2d(c_in, c_in, k, padding=k // 2, groups=c_in, bias=False)
        self.pointwise = nn.Conv2d(c_in, c_out, 1, bias=False)
        self.bn = nn.BatchNorm2d(c_out)
        self.act = nn.ReLU(inplace=True)

    def forward(self, x):
        return self.act(self.bn(self.pointwise(self.depthwise(x))))

block = SepConvBlock(32, 64)
x = torch.randn(8, 32, 112, 112)
y = block(x)
print("input:", tuple(x.shape), "output:", tuple(y.shape))
print("params:", sum(p.numel() for p in block.parameters()))
block.eval()
with torch.no_grad():
    print("eval output:", tuple(block(x).shape))`,
    },
    extraTerms: [
      { term: 'Receptive field', definition: 'The region of the input image that can influence a given feature-map unit.' },
      { term: 'Depthwise separable convolution', definition: 'A spatial depthwise convolution followed by a 1×1 pointwise channel-mixing convolution.' },
      { term: 'Inductive bias', definition: 'Architectural assumptions such as locality and translation equivariance that shape what a model learns easily.' },
    ],
    extraPitfalls: [
      'Forgetting to call model.eval() before validation, letting BatchNorm use batch statistics and dropout remain active.',
      'Splitting video frames or burst images randomly across train and validation, leaking near-duplicates into the validation set.',
    ],
    extraFailureModes: [
      {
        symptom: 'Validation accuracy is excellent but the model fails on uploaded phone photos',
        cause: 'Training data preprocessing differs from deployment (wrong color channel order, normalization, aspect-ratio distortion, or resolution).',
        fix: 'Centralize preprocessing in one shared module, test with real phone images through the exact serving pipeline, and monitor input statistics in production.',
      },
    ],
  },

  'sequence-attention': {
    technical: [
      {
        title: 'From recurrence to content-based attention',
        paragraphs: [
          'Recurrent networks process a sequence one step at a time, carrying a hidden state hₜ = f(W_h hₜ₋₁ + W_x xₜ). LSTMs and GRUs add gates that control what to forget, write, and expose, mitigating vanishing gradients over short spans. But sequential computation limits parallelism, and long-range dependencies still decay through repeated state transitions. Attention replaces the fixed recurrent bottleneck with direct pairwise interactions: each position constructs a query, key, and value, computes compatibility scores between its query and all keys, normalizes them with softmax, and takes a weighted sum of values.',
          'Self-attention lets every token gather context from every other token in one layer. With queries Q, keys K, and values V (each matrices of shape sequence_length × d_k), scaled dot-product attention is softmax(QKᵀ/√d_k)V. The √d_k scaling keeps dot-product variance near 1 when q and k entries have unit variance (variance grows with d_k), preventing softmax saturation and tiny gradients. Attention is permutation-equivariant — it has no built-in notion of order — so positional information must be injected via sinusoidal encodings, learned embeddings, or rotary position embeddings (RoPE).',
        ],
        formula: {
          label: 'Scaled dot-product attention',
          expression: 'Attention(Q, K, V) = softmax(QKᵀ / √d_k) V',
          note: 'Rows of QKᵀ are attention scores over keys. Softmax converts each row to weights summing to 1; the output is a weighted combination of values.',
        },
      },
      {
        title: 'Multi-head attention, masks, and positional information',
        paragraphs: [
          'A single attention head can learn one type of relation; multi-head attention projects Q, K, V into h lower-dimensional subspaces, applies attention in parallel, concatenates the outputs, and projects back: MultiHead(Q,K,V) = Concat(head₁,...,head_h)W_O with head_i = Attention(QW_Qⁱ, KW_Kⁱ, VW_Vⁱ). Total width can stay the same, so heads add diversity without increasing the main projection cost. Causal masks set scores for future positions to -∞ before softmax, enforcing autoregressive prediction; padding masks prevent attention to pad tokens.',
          'Self-attention costs O(n² d) time and O(n²) memory for sequence length n, which makes long contexts expensive. Techniques such as sparse attention, sliding windows, linear attention, KV-cache compression, and grouped-query attention trade exactness or expressivity for throughput. Positional information is essential: without it, shuffling input tokens yields the same set of contextual outputs. Sinusoidal encodings add fixed waves at different frequencies; learned embeddings add a vector per position; RoPE rotates query/key pairs by an angle proportional to position so relative offsets appear in dot products.',
        ],
        formula: {
          label: 'Multi-head attention projection',
          expression: 'headᵢ = softmax(QᵢKᵢᵀ/√d_k) Vᵢ;   MultiHead = Concat(head₁..head_h) W_O,  d_k = d_model / h',
          note: 'Each head has its own projection matrices. Causal masks add -∞ to entries j > i before softmax so token i cannot see future tokens.',
        },
        checklist: [
          'Verify mask direction: score[i,j] must be -∞ whenever j > i for causal language modeling.',
          'Ignore padding tokens in the loss by masking labels (e.g., label = -100) as well as in attention.',
          'Measure memory and latency scaling with sequence length; quadratic attention limits long contexts.',
        ],
      },
      {
        title: 'Sequence training and failure analysis',
        paragraphs: [
          'Language models train with teacher forcing: predict token t+1 from tokens up to t using next-token cross-entropy, then generate autoregressively by sampling or argmax with a KV cache so past keys/values are reused. Training and generation distributions differ — exposure to the model’s own errors during generation can drift (exposure bias), and decoding parameters (temperature, top-k, top-p) affect diversity and factuality. Evaluate both token-level perplexity and task-level metrics; perplexity alone does not capture hallucination or instruction-following quality.',
          'Common failures are diagnosable. Attention becoming near one-hot with saturated softmax can come from missing 1/√d_k scaling or exploding scores; NaNs often come from masked softmax applied to an entire row (all -∞) or mixed-precision overflow. Sequence-length bugs often show up as wrong masks or position indices after padding/packing. When sequences are packed into one fixed-length batch for efficiency, verify that attention and loss do not leak across segment boundaries. Sequence models also have data-order sensitivities; shuffle documents/sequences when appropriate, but preserve within-sequence order.',
        ],
        formula: {
          label: 'Causal mask before softmax',
          expression: 'scores = QKᵀ/√d_k;  scores[i,j] = -∞ for j > i;  A = softmax(scores);  output = AV',
          note: 'A row that is entirely masked produces NaN after softmax; always leave at least one unmasked position per query (and handle padding correctly).',
        },
      },
    ],
    workedExample: {
      title: 'One attention head with two tokens',
      problem:
        'A single query vector q = [1, 0] (d_k = 2) attends over two keys k₁ = [1, 0] and k₂ = [0, 1], with values v₁ = [1, 2] and v₂ = [3, 0]. Compute scaled scores, softmax weights, and the attention output.',
      steps: [
        'Dot products: q·k₁ = 1·1 + 0·0 = 1; q·k₂ = 1·0 + 0·1 = 0.',
        'Scale by √d_k = √2 ≈ 1.414: scores = [1/1.414, 0] ≈ [0.707, 0].',
        'Softmax over the two scores: e^0.707 ≈ 2.028, e⁰ = 1.000; sum = 3.028; weights a₁ ≈ 0.6698, a₂ ≈ 0.3302.',
        'Weighted value: output = 0.6698[1, 2] + 0.3302[3, 0] = [0.6698 + 0.9906, 1.3396] = [1.6604, 1.3396].',
      ],
      result:
        'Scaled scores [0.707, 0], weights [0.670, 0.330], output ≈ [1.660, 1.340]. Token 1’s key is more aligned with the query, so its value gets about two-thirds of the weight.',
      takeaway:
        'Attention is a soft, content-addressed lookup: queries compare to keys, softmax normalizes, and values are averaged with those weights.',
    },
    extraCode: {
      label: 'Causal scaled dot-product attention in PyTorch',
      language: 'python',
      code: `import torch
import torch.nn.functional as F

def attention(q, k, v, mask=None):
    # q: [B, H, T, d_k], k/v: [B, H, S, d_k]
    d_k = q.size(-1)
    scores = q @ k.transpose(-2, -1) / (d_k ** 0.5)
    if mask is not None:
        scores = scores.masked_fill(mask, float("-inf"))
    weights = F.softmax(scores, dim=-1)
    return weights @ v, weights

T = 4
causal = torch.triu(torch.ones(T, T, dtype=torch.bool), diagonal=1)
q = torch.randn(1, 1, T, 8)
k = torch.randn(1, 1, T, 8)
v = torch.randn(1, 1, T, 8)
out, weights = attention(q, k, v, mask=causal)
print("output:", out.shape, "attention row sums:", weights.sum(-1)[0, 0])`,
    },
    extraTerms: [
      { term: 'Scaled dot-product attention', definition: 'Attention computed by softmax-normalized query–key dot products scaled by 1/√d_k, then applied to values.' },
      { term: 'Causal mask', definition: 'A mask preventing position i from attending to positions j > i so predictions cannot see future tokens.' },
      { term: 'Positional encoding', definition: 'Information added to token representations (sinusoidal, learned, or rotary) so attention can distinguish sequence order.' },
    ],
    extraPitfalls: [
      'Omitting the 1/√d_k scaling, causing softmax logits to grow with dimensionality and gradients to saturate.',
      'Using padding masks without ignoring padded positions in the loss, so the model learns to predict padding tokens.',
    ],
    extraFailureModes: [
      {
        symptom: 'Training produces NaN loss after a batch with variable-length sequences',
        cause: 'A fully masked attention row receives all -∞ scores, or label padding interacts with cross-entropy in an invalid way.',
        fix: 'Ensure every query has at least one unmasked key; use -1e9 or finfo min carefully; set pad labels to -100 so they are ignored by cross-entropy.',
      },
    ],
  },

  'transfer-finetuning': {
    technical: [
      {
        title: 'When transfer learning helps and what to freeze',
        paragraphs: [
          'A pretrained network has learned generic representations from a large corpus: edges and textures in early vision layers, object parts deeper, and broad language statistics in text encoders. Transfer learning reuses those features for a new task. With very little labeled data (hundreds of examples), extracting frozen features and training a linear classifier or small head is usually best: it has few parameters, resists overfitting, and trains in seconds. With more data, fine-tune the top blocks while freezing early layers; with abundant data and a task distribution close to pretraining, update the whole network with a small learning rate.',
          'Pretraining statistics are part of the model. Input normalization means/stds, tokenizer vocabulary, image channel order, text templates, and label mapping must match the pretrained checkpoint. Replacing a classifier head means removing the old class count and initializing a new linear layer, typically zero or small random rather than accidentally keeping a randomly reinitialized backbone. For small batches in vision, freezing BatchNorm statistics during fine-tuning often improves stability; for transformers, keep the tokenizer and special tokens consistent with pretraining.',
        ],
        formula: {
          label: 'Feature extractor vs full fine-tuning',
          expression: 'feature extraction: θ_backbone frozen, train head h_φ;   full fine-tune: θ ← θ - η_disc · ∇L with η_backbone < η_head',
          note: 'Discriminative learning rates use a smaller step for pretrained layers and a larger step for the new head. Total memory includes weights + gradients + optimizer states.',
        },
      },
      {
        title: 'Parameter-efficient adaptation and full fine-tuning costs',
        paragraphs: [
          'Full fine-tuning updates every parameter and requires optimizer states for all of them: Adam keeps roughly two extra moments per parameter, so optimizer memory can exceed the weights themselves. Parameter-efficient fine-tuning (PEFT) methods adapt a frozen backbone with a small number of new parameters. The most common is LoRA: for a weight matrix W ∈ ℝ^{d_out×d_in}, add a low-rank update BA scaled by α/r, with B ∈ ℝ^{d_out×r}, A ∈ ℝ^{r×d_in}; only A and B train. Adapters insert small bottleneck layers, and prefix/prompt tuning learns soft tokens. LoRA is often applied to attention projections and MLP matrices and can be merged back into W for deployment.',
          'PEFT trades expressivity and implementation complexity for lower memory, faster iteration, and easier multi-tenant serving of one base model with many adapters. It is not automatically better than full fine-tuning when the distribution differs drastically or a large amount of task data is available. LoRA rank controls capacity; rank too small underfits, too large recovers full fine-tuning cost. Quantized base weights (QLoRA) reduce memory further but introduce quantization noise and kernel constraints; validate carefully on long-context and rare-token behavior.',
        ],
        formula: {
          label: 'LoRA update and parameter count',
          expression: 'W_eff = W + (α/r) · B A;   params_lora = r · (d_in + d_out) vs full d_in · d_out',
          note: 'For d_in=d_out=768 and r=8: LoRA has 12,288 parameters vs 589,824 full (48× fewer). B is often zero-initialized, A random Gaussian.',
        },
      },
      {
        title: 'Validation and common transfer-learning failures',
        paragraphs: [
          'Evaluate on a split that mirrors deployment: same domain, device/camera type, language, and time period. Fine-tuning on a small dataset can overfit in a few epochs; use early stopping, small learning rates, weight decay, and data augmentation. Monitor both head and backbone gradients for NaNs and for layer-wise over-updating. Compare against strong baselines: frozen-feature linear probe, TF-IDF or gradient-boosted trees for tabular/text, and a non-ML rule. Improvements must survive a held-out slice and latency/cost constraints.',
          'Leakage is a frequent failure mode: image duplicates, frames from the same video, near-duplicate documents, or multiple rows per user can span train/validation after random splitting. Label shift (pretraining fine-tuned on imbalanced labels) distorts calibration; recalibrate or adjust thresholds on validation. Catastrophic forgetting appears when aggressive fine-tuning degrades general capabilities; preserve a small mix of general data or use PEFT if broader retention matters. Always verify preprocessing and tokenization on the serving path, not just in an offline notebook.',
        ],
        formula: {
          label: 'Expected parameter memory for full fine-tuning',
          expression: 'memory_weights ≈ params × bytes;   Adam train memory ≈ params × (4 + 4 + 4 + 4) bytes + activations',
          note: 'For mixed-precision training with fp16 weights, keep an fp32 master copy and two Adam moments plus gradients — roughly 16+ bytes/parameter before activations.',
        },
        checklist: [
          'Start with a linear probe or partial fine-tuning before committing to full fine-tuning.',
          'Group-split near-duplicates by patient/video/document/user and hold out a real deployment slice.',
          'Compare parameter count, trainable memory, inference latency, and per-slice quality against the baseline.',
        ],
      },
    ],
    workedExample: {
      title: 'Choosing a fine-tuning strategy for three data sizes',
      problem:
        'A team has a pretrained image encoder with 25.6M parameters. Their target task has a labeled dataset of either 500, 5,000, or 500,000 images. They need a classifier for 12 classes. Compare feature extraction, last-stage fine-tuning, and full fine-tuning, including rough Adam training memory for full fine-tuning.',
      steps: [
        'Feature extraction: freeze the encoder, train a 12-class linear head. If features are 2,048-dimensional, head params = 2,048 × 12 + 12 = 24,588 — tiny. With 500 images (~41 per class), this avoids overfitting and trains quickly.',
        'Last-stage fine-tuning: unfreeze the final block and head for 5,000 images, use a small LR (e.g., 1e-4 head, 1e-5 backbone) and early stopping. This adapts high-level features while preserving low-level filters.',
        'Full fine-tuning: with 500,000 images, training all 25.6M parameters with AdamW is feasible. Rough optimizer memory: weights 25.6M × 4 bytes ≈ 102 MB; gradients another 102 MB; two moments 204 MB; total ≈ 409 MB in fp32 before activations (roughly 16 bytes/param).',
        'For comparison, a LoRA adaptation on a 768×768 projection with rank 8 costs 2·768·8 = 12,288 params instead of 589,824 (48× fewer) and adds almost no optimizer memory for the frozen backbone.',
      ],
      result:
        '500 images → linear probe; 5,000 images → partial/last-block fine-tuning; 500,000 images → full fine-tuning or high-rank LoRA depending on data similarity; full Adam training budget ≈ 16 bytes × 25.6M ≈ 410 MB plus activations.',
      takeaway:
        'Match the adaptation method to data size and compute budget; parameter count, memory, and overfitting risk move together.',
    },
    extraCode: {
      label: 'Freeze a backbone, replace the head, and use discriminative LRs',
      language: 'python',
      code: `import torch
import torch.nn as nn
import torchvision.models as models

model = models.resnet18(weights=models.ResNet18_Weights.IMAGENET1K_V1)
for p in model.parameters():
    p.requires_grad = False

# Replace the classifier head
model.fc = nn.Linear(model.fc.in_features, num_classes=12)
# Keep the new head trainable and optionally unfreeze the last residual stage
for p in model.fc.parameters():
    p.requires_grad = True
for p in model.layer4.parameters():
    p.requires_grad = True

optimizer = torch.optim.AdamW([
    {"params": model.fc.parameters(), "lr": 1e-3},
    {"params": model.layer4.parameters(), "lr": 1e-5},
], weight_decay=0.01)

# Match pretrained preprocessing: apply ResNet18_Weights.IMAGENET1K_V1.transforms()
# to both train and eval images; augment only the training split.`,
    },
    extraTerms: [
      { term: 'Linear probe', definition: 'Training only a linear classifier on frozen pretrained features to measure their transferability cheaply.' },
      { term: 'Catastrophic forgetting', definition: 'Degradation of general capabilities when fine-tuning too aggressively on a narrow task.' },
      { term: 'Discriminative learning rate', definition: 'Using smaller learning rates for pretrained layers and larger ones for newly initialized heads.' },
    ],
    extraPitfalls: [
      'Replacing the classifier head with a random layer while accidentally unfreezing and randomly reinitializing the pretrained backbone.',
      'Forgetting to freeze BatchNorm running statistics during small-batch fine-tuning, causing noisy feature statistics.',
    ],
    extraFailureModes: [
      {
        symptom: 'Fine-tuned model beats the baseline in validation but drops performance on real user images',
        cause: 'Validation images came from the same host as training images while deployment has different devices, lighting, or compression; preprocessing also differs.',
        fix: 'Build a validation set from the real deployment distribution, centralize preprocessing for train and serving, and evaluate robustness under compression and lighting shifts.',
      },
    ],
  },
};
