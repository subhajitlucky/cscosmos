import type { MlDepthContent } from '../concepts';

export const classicalDepth: Record<string, MlDepthContent> = {
  'linear-logistic': {
    technical: [
      {
        title: 'Linear models: weighted sums, least squares, and geometry',
        paragraphs: [
          'Linear regression models an outcome as a weighted sum of features plus noise: ŷ = w·x + b. Stacking n examples as rows of a design matrix X and writing intercepts as a constant column gives the normal-equation geometry: residuals y - Xβ are orthogonal to the column space of X at the least-squares solution. Each coefficient is the expected change in y for a one-unit change in that feature holding the others fixed, which is why scaling matters — comparing an unscaled coefficient for income in dollars with one for age in years is meaningless.',
          'The closed-form solution (XᵀX)⁻¹Xᵀy is useful for small dense problems, but in practice we solve the linear system or use iterative methods, especially for large sparse data. Collinearity makes XᵀX ill-conditioned and inflates coefficient variance; ridge regularization (XᵀX + λI)⁻¹Xᵀy stabilizes the inverse by shrinking coefficients toward zero. Linear models are not limited to straight-line relationships: splines, interactions, log transforms, and polynomial basis expansions let the same machinery fit curved responses while keeping the loss convex.',
        ],
        formula: {
          label: 'Least squares and ridge solution',
          expression: 'β_OLS = argmin ‖y - Xβ‖₂²;   β_ridge = (XᵀX + λI)⁻¹ Xᵀy',
          note: 'λ controls shrinkage. Standardize features before penalizing the intercept. Note that adding a column of ones to X should generally not be penalized.',
        },
      },
      {
        title: 'Logistic regression: log-odds as a linear function',
        paragraphs: [
          'Logistic regression models the conditional probability with a sigmoid applied to a linear score: p(y=1|x) = σ(w·x + b) = 1 / (1 + exp(-(w·x + b))). Equivalently, the log-odds log(p/(1-p)) is linear in x. The negative log-likelihood (binary cross-entropy) is convex in the parameters, so gradient descent or quasi-Newton solvers find a global optimum unless the data is separable. The per-example gradient has an elegant form: (σ(w·x+b) - y)·x, which means errors scale feature updates.',
          'Regularization is essential when features outnumber examples, when categories create high-dimensional one-hot matrices, or when classes are separable: without it, weights can grow without bound and probabilities become overconfident. L2 shrinks all coefficients smoothly; L1 drives some exactly to zero and performs feature selection. Class weights rescale the loss for rare positives, which changes the effective prior; if calibrated probabilities are required for a fixed production prior, apply prior correction or calibrate the final scores on validation data.',
        ],
        formula: {
          label: 'Logistic loss and gradient',
          expression: 'L(w,b) = -(1/n) Σ [ yᵢ log pᵢ + (1-yᵢ) log(1-pᵢ) ] + (λ/2)‖w‖₂²;   ∇w L = (1/n) Xᵀ(p - y) + λw',
          note: 'pᵢ = σ(w·xᵢ + b). The gradient is residual-weighted features; logits are the linear scores before the sigmoid.',
        },
        checklist: [
          'Standardize numeric features and inspect for extreme outliers before fitting regularized logistic regression.',
          'Check solver convergence warnings and condition number / multicollinearity, not just final accuracy.',
          'Evaluate calibration (reliability curve, Brier score) whenever probabilities drive decisions.',
        ],
      },
      {
        title: 'Diagnostics, nonlinearity, and when linear is the right baseline',
        paragraphs: [
          'A logistic regression should be the first baseline for tabular classification: it trains in seconds, coefficients are auditable, and it exposes whether a signal exists before complexity is added. Inspect coefficient signs against domain expectations, partial effects across feature ranges, and per-segment performance. If the validation error is high on both train and validation, the model is underfitting: add interaction terms, splines, or a stronger learner rather than more regularization. If train metrics are strong and validation lags, the model has high variance or leakage; reduce dimensionality and inspect features.',
          'Linear models also fail in specific ways: they cannot represent XOR-like interactions without explicit basis terms, are sensitive to outliers under squared loss (use Huber or quantile loss), and extrapolate linearly beyond the training range. For inference, report coefficients with uncertainty (standard errors or bootstrap intervals) and be careful with causal language. A high R² does not prove a causal relationship, and a coefficient can flip sign under correlated features.',
        ],
        formula: {
          label: 'Huber loss (robust regression)',
          expression: 'L_δ(r) = ½r² if |r| ≤ δ else δ(|r| - ½δ)',
          note: 'r is the residual y - ŷ. Huber behaves quadratically for small residuals and linearly for large ones, limiting outlier influence.',
        },
      },
    ],
    workedExample: {
      title: 'One logistic regression prediction and gradient step',
      problem:
        'A model has weights w = [0.8, -1.2, 0.3] and bias b = -0.5 for features x = [1.0, 0.4, 2.0]. The true label is y = 1. Compute the score, probability, loss, and the gradient contribution of this example before regularization.',
      steps: [
        'Linear score: z = w·x + b = (0.8)(1.0) + (-1.2)(0.4) + (0.3)(2.0) - 0.5 = 0.8 - 0.48 + 0.6 - 0.5 = 0.42.',
        'Probability: p = σ(0.42) = 1 / (1 + e^-0.42) ≈ 1 / (1 + 0.657) ≈ 0.6035.',
        'Cross-entropy loss for y=1: -log(0.6035) ≈ 0.505. If y were 0, the loss would be -log(1 - 0.6035) ≈ 0.924.',
        'Gradient with respect to w for this single example: (p - y)·x = (0.6035 - 1)·[1.0, 0.4, 2.0] = -0.3965·[1.0, 0.4, 2.0] ≈ [-0.397, -0.159, -0.793]. Gradient with respect to b is p - y ≈ -0.3965.',
        'A gradient descent step with learning rate 0.1 subtracts 0.1·gradient, increasing each weight and the bias — the model was too confident the example was negative, so it moves toward classifying it positive.',
      ],
      result:
        'Score 0.42, probability 0.604, loss 0.505, gradient ≈ [-0.397, -0.159, -0.793] and bias gradient -0.397 for this example. The direction of the update is intuitive: features with positive values receive positive weight updates when the model under-predicts a positive.',
      takeaway:
        'The logit is a linear score, the sigmoid turns it into a probability, and the gradient is just the prediction error times the features.',
    },
    extraCode: {
      label: 'Logistic regression from scratch with L2 regularization',
      language: 'python',
      code: `import numpy as np

def sigmoid(z):
    return 1.0 / (1.0 + np.exp(-np.clip(z, -30, 30)))

def fit_logistic(X, y, lr=0.1, l2=1e-3, steps=2000):
    n, d = X.shape
    w = np.zeros(d)
    b = 0.0
    for _ in range(steps):
        p = sigmoid(X @ w + b)
        err = p - y
        gw = (X.T @ err) / n + l2 * w
        gb = err.mean()
        w -= lr * gw
        b -= lr * gb
    return w, b

# X must be standardized before L2 regularization
w, b = fit_logistic(X_train_scaled, y_train)
proba = sigmoid(X_val_scaled @ w + b)`,
    },
    extraTerms: [
      { term: 'Log-odds', definition: 'The logarithm of the odds p/(1-p); logistic regression models it as a linear function of features.' },
      { term: 'Collinearity', definition: 'Highly correlated features that make coefficient estimates unstable and standard errors large.' },
      { term: 'Convex loss', definition: 'A loss whose Hessian is positive semidefinite, so any local minimum is global and optimization is reliable.' },
    ],
    extraPitfalls: [
      'Penalizing unscaled features and then comparing coefficient magnitudes across variables.',
      'Reading coefficients as causal effects when the features are correlated or were selected using the target.',
    ],
    extraFailureModes: [
      {
        symptom: 'Logistic regression predicts mostly one class despite a balanced dataset',
        cause: 'Numerical instability from unscaled features or complete separation without regularization.',
        fix: 'Standardize features, add L2 regularization, check solver convergence, and inspect feature distributions for rare perfect predictors.',
      },
    ],
  },

  'trees-ensembles': {
    technical: [
      {
        title: 'Decision trees: recursive partitioning and impurity',
        paragraphs: [
          'A decision tree partitions the feature space with axis-aligned thresholds. At each node it searches candidate features and split points to maximize an impurity reduction: Gini impurity or entropy for classification, variance/MSE for regression. The greedy search sorts values per feature and evaluates thresholds; it is local and does not guarantee a globally optimal tree. Depth, minimum samples per leaf, and minimum impurity decrease control capacity — fully grown trees can memorize training data with zero training error.',
          'Impurity gain is the difference between parent impurity and the sample-weighted impurity of the two children. Gini impurity for a node with class probability p is 1 - Σ p_k², which is 0 for pure nodes and 0.5 for a balanced binary node. Information gain uses entropy, -Σ p_k log₂ p_k. Because the tree only makes axis-aligned cuts, scaling is irrelevant, but correlated features split importance arbitrarily, and linear or diagonal boundaries require many steps to approximate.',
        ],
        formula: {
          label: 'Weighted Gini impurity and split gain',
          expression: 'Gini(node) = 1 - Σₖ pₖ²;   gain = Gini(parent) - (n_L/n)Gini(left) - (n_R/n)Gini(right)',
          note: 'pₖ is the fraction of class k in the node. The gain is weighted by child sample counts; a split that makes children pure yields gain equal to parent impurity.',
        },
      },
      {
        title: 'Random forests and gradient boosting',
        paragraphs: [
          'A single tree has low bias and high variance. Bagging trains many deep trees on bootstrap samples and averages them; random forests add random feature subsampling at each split to decorrelate trees. Averaging correlated predictors reduces variance: if B trees have variance σ² and pairwise correlation ρ, the ensemble variance is ρσ² + (1-ρ)σ²/B. That equation explains why increasing B helps quickly but cannot remove the ρσ² floor; lowering correlation via feature subsampling is the other lever. Out-of-bag samples give a built-in validation estimate.',
          'Gradient boosting builds trees sequentially: each new shallow tree fits the negative gradient (pseudo-residuals) of the loss with respect to current predictions, and the ensemble updates F_m(x) = F_{m-1}(x) + η·h_m(x). Shrinkage η (learning rate), tree depth, and subsampling control overfitting. Modern implementations (XGBoost, LightGBM, CatBoost) use second-order approximations, regularized split objectives, histogram binning, and categorical handling. Boosting reduces bias; shallow trees and low learning rates are usually better than one deep tree.',
        ],
        formula: {
          label: 'Bagged ensemble variance',
          expression: 'Var(ensemble) = ρσ² + (1 - ρ)σ² / B',
          note: 'ρ is pairwise correlation between tree predictions. Increasing B reduces the uncorrelated term; random feature subsets reduce ρ, which lowers the floor.',
        },
        checklist: [
          'Tune depth/min_child_weight/learning_rate jointly on validation folds; use early stopping with a validation set.',
          'Prefer out-of-fold predictions and stacked models when combining tree ensembles with other model families.',
          'Check calibration for boosted classifiers; log-loss training usually calibrates better than accuracy-focused settings.',
        ],
      },
      {
        title: 'Inductive bias, extrapolation, and diagnostics',
        paragraphs: [
          'Tree ensembles are strong on tabular data with mixed types and nonlinear interactions, but they have important blind spots. They cannot extrapolate beyond the range of the training target: splits are constant outside the observed feature thresholds, so a demand forecast with a linear trend will flatten or oscillate unless a trend/time feature is modeled separately or a linear model is blended. Deep trees also fragment the feature space and can memorize IDs, so high-cardinality columns need target encoding or boosting-specific category handling with leakage control.',
          'Impurity feature importance is biased toward high-cardinality features because they offer more split points. Prefer permutation importance, drop-column importance, or SHAP-style attributions evaluated on validation data (and consider correlation between features). For diagnosis, compare training vs validation learning curves, inspect partial dependence or ICE plots for the top features, and slice performance by cohort. Boosting algorithms can overfit noisy labels quickly; monitor validation loss per iteration and use early stopping.',
        ],
        formula: {
          label: 'Gradient boosting update',
          expression: 'F_m(x) = F_{m-1}(x) + η · h_m(x), where h_m ≈ argmin_h Σᵢ L(yᵢ, F_{m-1}(xᵢ) + h(xᵢ))',
          note: 'η is the learning rate (shrinkage). Smaller η requires more trees but often generalizes better. h_m is typically a shallow regression tree.',
        },
      },
    ],
    workedExample: {
      title: 'Compute a Gini split gain',
      problem:
        'A binary classification node has 20 examples: 8 positive and 12 negative. A candidate split creates a left child with 6 positive and 2 negative (8 rows) and a right child with 2 positive and 10 negative (12 rows). What is the parent Gini impurity, child impurities, and weighted gain?',
      steps: [
        'Parent positive rate = 8/20 = 0.4; negative = 0.6. Gini(parent) = 1 - (0.4² + 0.6²) = 1 - (0.16 + 0.36) = 0.48.',
        'Left child: p_pos = 6/8 = 0.75, p_neg = 0.25. Gini(left) = 1 - (0.75² + 0.25²) = 1 - (0.5625 + 0.0625) = 0.375.',
        'Right child: p_pos = 2/12 ≈ 0.1667, p_neg = 10/12 ≈ 0.8333. Gini(right) = 1 - (0.0278 + 0.6944) = 0.2778.',
        'Weighted child impurity = (8/20)(0.375) + (12/20)(0.2778) = 0.4(0.375) + 0.6(0.2778) = 0.15 + 0.1667 = 0.3167.',
        'Information gain = 0.48 - 0.3167 = 0.1633. The split is useful but neither child is pure; deeper splits or other features may improve further.',
      ],
      result:
        'Parent impurity 0.480, children 0.375 and 0.2778, weighted child impurity 0.3167, gain 0.1633.',
      takeaway:
        'Tree learning is greedy impurity reduction. Computing the gain on a small example makes it clear why high-cardinality features can look artificially attractive.',
    },
    extraCode: {
      label: 'Compare a random forest and histogram gradient boosting',
      language: 'python',
      code: `from sklearn.ensemble import HistGradientBoostingClassifier, RandomForestClassifier
from sklearn.metrics import average_precision_score
from sklearn.model_selection import train_test_split

X_tr, X_va, y_tr, y_va = train_test_split(X, y, test_size=0.2, stratify=y, random_state=42)

rf = RandomForestClassifier(
    n_estimators=400, max_features="sqrt", min_samples_leaf=5,
    n_jobs=-1, random_state=42
).fit(X_tr, y_tr)

gb = HistGradientBoostingClassifier(
    max_iter=500, learning_rate=0.05, max_leaf_nodes=31,
    l2_regularization=1.0, early_stopping=True, validation_fraction=0.15,
    random_state=42
).fit(X_tr, y_tr)

for name, model in [("rf", rf), ("gb", gb)]:
    score = average_precision_score(y_va, model.predict_proba(X_va)[:, 1])
    print(name, f"PR-AUC={score:.3f}")`,
    },
    extraTerms: [
      { term: 'Bagging', definition: 'Bootstrap aggregating: training models on resampled datasets and averaging to reduce variance.' },
      { term: 'Shrinkage', definition: 'Scaling each boosting tree or update by a learning rate to slow overfitting and improve generalization.' },
      { term: 'Out-of-bag estimate', definition: 'Validation prediction from trees that did not see a row during bootstrap sampling.' },
    ],
    extraPitfalls: [
      'Reading impurity importance as a causal or clean ranking of feature value, especially with high-cardinality columns.',
      'Trying to forecast a strong linear time trend using only tree models that cannot extrapolate beyond the observed feature range.',
    ],
    extraFailureModes: [
      {
        symptom: 'Validation PR-AUC is great, but the model collapses on a new region or future period',
        cause: 'Distribution shift outside training thresholds; trees output constant leaves and have no extrapolation mechanism.',
        fix: 'Add time/trend features or blend with a linear/state-space model; validate on out-of-time and worst-slice cohorts; track feature range violations.',
      },
    ],
  },

  'loss-regularization': {
    technical: [
      {
        title: 'Loss functions encode assumptions about noise and cost',
        paragraphs: [
          'The loss defines what errors you are willing to trade. Mean squared error corresponds to Gaussian noise and penalizes large residuals quadratically, making it sensitive to outliers. Mean absolute error corresponds to Laplace noise and estimates the conditional median, so it is robust but has a non-smooth gradient at zero. Huber loss blends them: quadratic for small residuals, linear for large ones. For binary outcomes, log loss (cross-entropy) matches probabilistic predictions and is proper: it is minimized by the true conditional probability. Hinge loss optimizes a margin rather than a probability.',
          'Loss choice changes both the fitted model and the evaluation story. Poisson/deviance loss is natural for count targets with variance proportional to the mean; quantile loss estimates intervals rather than a single expectation. When examples have unequal business costs, using a cost-sensitive loss or threshold adjustment is more principled than post-hoc patching. Always validate with the same loss the business cares about, or at least report the decision metric alongside the training loss — an accurate model in log loss may have the wrong bias at the operating threshold.',
        ],
        formula: {
          label: 'MSE, MAE, and Huber loss',
          expression: 'MSE = (1/n)Σ(yᵢ - ŷᵢ)²;  MAE = (1/n)Σ|yᵢ - ŷᵢ|;  Huber_δ(r) = ½r² if |r|≤δ else δ|r| - ½δ²',
          note: 'r = y - ŷ. δ is the pivot between squared and linear regions; tune it to the residual scale of inliers.',
        },
      },
      {
        title: 'Regularization: L2, L1, and path behavior',
        paragraphs: [
          'L2 regularization penalizes the squared norm of weights and pulls them smoothly toward zero (ridge); L1 penalizes absolute weights and produces sparse solutions (lasso); elastic net mixes both, which helps when features are correlated. Regularization reduces variance at the cost of some bias, so the penalty strength λ should be selected by cross-validation on the validation metric, not by training loss. Because penalties are scale-sensitive, standardize features and avoid penalizing the intercept.',
          'In linear regression, L2 has a closed-form shrinkage that multiplies coefficients by a factor depending on λ; as λ grows, coefficients shrink monotonically. L1 corresponds to soft-thresholding and can produce different variable sets under tiny data perturbations when features are correlated. The regularization path — coefficients or validation error versus λ — is informative. For deep networks, weight decay, dropout, early stopping, label smoothing, and data augmentation are different regularizers targeting different failure modes, not interchangeable switches.',
        ],
        formula: {
          label: 'Penalized objective',
          expression: 'J(w) = L(w) + λ₂‖w‖₂² + λ₁‖w‖₁',
          note: 'λ₂ shrinks smoothly, λ₁ promotes exact zeros. Scale features before applying L1/L2 so the penalty is comparable across coefficients.',
        },
      },
      {
        title: 'Validation, identifiability, and practical pitfalls',
        paragraphs: [
          'Regularization is only meaningful relative to data size and feature scale: a λ that stabilizes a 50-feature model can over-shrink a 5-feature one. Use nested cross-validation or a validation split for λ, then refit on training data and evaluate once on a held-out test set. Examine learning curves at the chosen λ: if training and validation errors meet high, regularization is not the bottleneck — the model is underfitting or features are uninformative; if there is a large gap, stronger regularization, more data, or a simpler model may help.',
          'Identifiability is a separate concern: with correlated features, L2 distributes weight across both, while L1 picks one arbitrarily; causal claims require design assumptions, not just a penalty. Early stopping uses validation loss as an implicit regularizer and is standard for neural networks (and gradient boosting). Report validation curves rather than a single lucky epoch. For imbalanced losses, reducing regularization can also reduce calibration quality, so check reliability alongside ranking.',
        ],
        formula: {
          label: 'Learning-curve diagnosis',
          expression: 'gap = E_val - E_train;  if E_train ≈ E_val high → bias;  if E_train ≪ E_val → variance',
          note: 'The absolute error matters too: high validation error with a small gap means underfitting; a large gap suggests overfitting and regularization or more data.',
        },
        checklist: [
          'Standardize features before penalizing them; leave the intercept unpenalized.',
          'Choose λ on validation folds and retrain on full training data before the final test.',
          'Compare regularization changes on the decision metric and calibration, not just training loss.',
        ],
      },
    ],
    workedExample: {
      title: 'Ridge shrinkage for a one-feature model',
      problem:
        'You fit y = βx (no intercept) on x = [1, 2] and y = [1, 2]. What is the OLS slope, the ridge slope with λ = 1, and the prediction at x = 2 for each?',
      steps: [
        'Compute Σxᵢyᵢ = 1·1 + 2·2 = 5 and Σxᵢ² = 1 + 4 = 5.',
        'OLS slope: β_OLS = Σxᵢyᵢ / Σxᵢ² = 5 / 5 = 1.0. Prediction at x=2 is ŷ = 1.0 × 2 = 2.0, matching the training point.',
        'Ridge objective: minimize Σ(yᵢ - βxᵢ)² + λβ². Derivative gives β_ridge = Σxᵢyᵢ / (Σxᵢ² + λ) = 5 / (5 + 1) = 0.8333.',
        'Ridge prediction at x=2: ŷ = 0.8333 × 2 = 1.667, pulling the fit toward zero. Training error rises (residuals 0.167 and 0.333), but the model is less sensitive to noise in two data points.',
      ],
      result:
        'OLS slope 1.000 with prediction 2.000; ridge (λ=1) slope 0.833 with prediction 1.667. Increasing λ shrinks the slope further.',
      takeaway:
        'Regularization intentionally introduces bias to reduce variance; the right λ is determined by validation performance, not by training loss.',
    },
    extraCode: {
      label: 'Cross-validated regularized regression with scaling',
      language: 'python',
      code: `import numpy as np
from sklearn.linear_model import ElasticNetCV
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

model = make_pipeline(
    StandardScaler(),
    ElasticNetCV(
        l1_ratio=[0.1, 0.5, 0.9],
        alphas=np.logspace(-4, 2, 40),
        cv=5,
        max_iter=10000,
        random_state=42,
        n_jobs=-1,
    ),
)
model.fit(X_train, y_train)
enet = model.named_steps["elasticnetcv"]
print("alpha:", enet.alpha_, "l1_ratio:", enet.l1_ratio_)
print("nonzero coefs:", int((enet.coef_ != 0).sum()), "/", X_train.shape[1])`,
    },
    extraTerms: [
      { term: 'Huber loss', definition: 'A robust loss that is quadratic for small residuals and linear for large ones.' },
      { term: 'Elastic net', definition: 'A linear combination of L1 and L2 penalties that handles correlated features with some sparsity.' },
      { term: 'Early stopping', definition: 'Stopping training when validation loss stops improving, acting as an implicit regularizer.' },
    ],
    extraPitfalls: [
      'Applying L1/L2 penalties to unstandardized features and interpreting the selected coefficients.',
      'Choosing λ by training error or by a single random validation split with high variance.',
    ],
    extraFailureModes: [
      {
        symptom: 'MSE-trained demand model is dominated by a few outlier days',
        cause: 'Squared error gives outliers quadratic influence, so the model bends to fit rare spikes.',
        fix: 'Inspect residuals for outliers; consider Huber/quantile loss, robust scaling, or modeling tails separately, and validate on both typical and extreme days.',
      },
    ],
  },

  'bias-variance': {
    technical: [
      {
        title: 'The bias–variance decomposition',
        paragraphs: [
          'For squared loss, the expected prediction error at a point x decomposes into irreducible noise, squared bias, and variance across training sets: E[(y - ŷ(x))²] = σ²_noise + (E[ŷ(x)] - f(x))² + Var(ŷ(x)). Bias measures how far the average model is from the true function; variance measures how much the fitted model changes when training data is resampled. A high-degree polynomial has low bias and high variance; a linear model has high bias and low variance on a curved truth.',
          'This decomposition assumes a fixed true function and a distribution of training sets, so in practice we observe proxies: training error, validation error, learning curves, and variance across CV folds. The decomposition explains why adding capacity does not always help: once bias is low, more flexible models mostly amplify variance. It also explains why ensembles work: bagging average models with similar bias but decorrelated variance; boosting sequentially reduces bias.',
        ],
        formula: {
          label: 'Bias–variance decomposition (squared loss)',
          expression: 'E[(y - ŷ)²] = σ²_noise + Bias(ŷ)² + Var(ŷ)',
          note: 'Noise σ² is irreducible. Bias² is the squared difference between the average prediction and the true target; variance is the expected squared deviation of predictions around their average.',
        },
      },
      {
        title: 'Learning curves, capacity, and resampling',
        paragraphs: [
          'A learning curve plots training and validation error as a function of training set size. High bias shows both curves high and converging quickly with a small gap; more data will not help much — add features or capacity. High variance shows low training error and much higher validation error that is still falling with more data; collect more data, regularize, or reduce capacity. Early in a project, learning curves tell you whether to invest in data collection or model improvements before you spend weeks on the wrong lever.',
          'Cross-validation repeats the train/validate split to estimate both the mean and variance of validation metrics. Variance across folds can be large with small datasets, so comparing two models on overlapping folds without paired tests can overstate differences. Ensembles reduce prediction variance; for bagging with B models and pairwise correlation ρ, Var = ρσ² + (1 - ρ)σ²/B, so decorrelating base learners matters more than adding identical ones. Double descent is a modern caveat: very overparameterized models can eventually interpolate training data while generalizing again, but this does not remove the need to monitor validation behavior.',
        ],
        formula: {
          label: 'Effect of decorrelated ensemble members',
          expression: 'Var(avg) = ρσ² + (1 - ρ)σ² / B',
          note: 'With ρ = 0.6, σ² = 0.04, B = 10: variance = 0.6(0.04) + 0.4(0.04)/10 = 0.0256, down from 0.04 for one model.',
        },
      },
      {
        title: 'Diagnosis table and practical interventions',
        paragraphs: [
          'Diagnose before acting. If training and validation errors are both high and close, treat bias: inspect whether the features carry signal, add interactions or nonlinear basis terms, train a more expressive model, or check optimization. If training error is low and validation error is high, treat variance: gather more diverse data, simplify the model, add regularization, use augmentation, stop early, or average models. If both are high but validation is much worse, suspect leakage or distribution mismatch between train and validation splits before tweaking capacity.',
          'Use validation curves over a capacity or regularization parameter to locate the sweet spot, and learning curves over data size to decide whether more labels are worth collecting. For neural networks and boosted trees, monitor both training and validation loss per epoch/iteration and restore the best checkpoint. Keep a clean test set for the final estimate; repeated choices on validation still overfit the validation set, especially with many hyperparameters.',
        ],
        formula: {
          label: 'Practical diagnosis from errors',
          expression: 'bias ≈ E_train (high → underfit);   variance ≈ E_val - E_train (large → overfit)',
          note: 'These are heuristics, not exact estimators; combine with learning curves and CV spread.',
        },
        checklist: [
          'Plot train and validation curves before changing model class or hyperparameters.',
          'Use a validation curve over complexity/regularization to choose capacity.',
          'Keep repeated test-set evaluations out of model selection.',
        ],
      },
    ],
    workedExample: {
      title: 'Pick the polynomial degree from train/validation curves',
      problem:
        'A regression model is evaluated at polynomial degrees 1, 3, and 9 on the same 80/20 split. Results (RMSE): degree 1 train 0.64, validation 0.67; degree 3 train 0.42, validation 0.45; degree 9 train 0.08, validation 0.71. Which degree should you choose and what would you try next?',
      steps: [
        'Degree 1 has high train and validation error and a gap of 0.03: classic underfitting (high bias). Add flexibility or features before collecting more data.',
        'Degree 3 cuts both errors substantially with a small gap of 0.03: the sweet spot on this split.',
        'Degree 9 has near-zero training error (0.08) but validation error 0.71, a gap of 0.63: high variance/overfitting. More data, stronger regularization, or lower capacity is needed.',
        'Choose degree 3 as the current candidate. Check a learning curve at degree 3: if train≈0.40 and validation≈0.45 at 100% training data and still falling with more data, collect more labeled examples or add informative features.',
      ],
      result:
        'Degree 3 has validation RMSE 0.45 versus 0.67 for underfit degree 1 and 0.71 for overfit degree 9.',
      takeaway:
        'Train/validation curves separate bias from variance and turn “more data or more model?” into an evidence-based decision.',
    },
    extraCode: {
      label: 'Training and validation error across model complexity',
      language: 'python',
      code: `import numpy as np
from sklearn.metrics import mean_squared_error
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import PolynomialFeatures, StandardScaler
from sklearn.linear_model import Ridge

X_tr, X_va, y_tr, y_va = train_test_split(X, y, test_size=0.2, random_state=42)
rows = []
for degree in [1, 2, 3, 5, 9]:
    model = make_pipeline(PolynomialFeatures(degree), StandardScaler(), Ridge(alpha=1.0))
    model.fit(X_tr, y_tr)
    train_rmse = mean_squared_error(y_tr, model.predict(X_tr)) ** 0.5
    val_rmse = mean_squared_error(y_va, model.predict(X_va)) ** 0.5
    rows.append((degree, round(train_rmse, 3), round(val_rmse, 3)))
print(rows)
best = min(rows, key=lambda r: r[2])
print("best degree by validation:", best[0])
print("train-validation gap:", round(best[2] - best[1], 3))`,
    },
    extraTerms: [
      { term: 'Irreducible error', definition: 'The noise variance in the target that no model can predict from the features.' },
      { term: 'Learning curve', definition: 'Training and validation error plotted against training set size or model complexity.' },
      { term: 'Variance inflation', definition: 'Sensitivity of fitted predictions to differences in the training sample.' },
    ],
    extraPitfalls: [
      'Concluding “more data will fix it” for an underfitting model whose validation error is already flat and high.',
      'Choosing model complexity repeatedly on the test set, turning the test estimate into an optimistically biased validation estimate.',
    ],
    extraFailureModes: [
      {
        symptom: 'Cross-validation shows low variance but the deployed model is unstable across retrains',
        cause: 'Validation folds share temporal or entity structure with training, masking distribution shifts that change between retrains.',
        fix: 'Use time/group-aware validation, evaluate retraining on out-of-time windows, and inspect learning curves per segment.',
      },
    ],
  },

  'metrics-thresholds': {
    technical: [
      {
        title: 'From confusion counts to decision metrics',
        paragraphs: [
          'Every thresholded classifier produces four counts: true positives (TP), false positives (FP), true negatives (TN), and false negatives (FN). Precision is TP/(TP+FP) — how often an alert is correct; recall (sensitivity) is TP/(TP+FN) — what fraction of true positives are captured; specificity is TN/(TN+FP); F1 is the harmonic mean of precision and recall. Fβ weights recall β times more than precision, and balanced accuracy averages recall and specificity. Choose metrics from error costs, not habit.',
          'Precision and recall trade off as the threshold changes: lowering the threshold raises recall and alerts but lowers precision. F1 hides the tradeoff in a single number, which is useful for ranking models but dangerous for capacity planning. When positives are rare, accuracy can be 99% while recall is 0; PR curves and precision@k reveal the behavior where the product acts. Always report the confusion matrix at the operating threshold and compare against the base rate / random baseline.',
        ],
        formula: {
          label: 'Precision, recall, F1',
          expression: 'precision = TP/(TP+FP);  recall = TP/(TP+FN);  F1 = 2·precision·recall/(precision+recall)',
          note: 'Fβ = (1+β²)·(precision·recall)/(β²·precision + recall). β>1 favors recall; β<1 favors precision.',
        },
      },
      {
        title: 'ROC, PR curves, and ranking quality',
        paragraphs: [
          'A ranking model emits scores; sweeping thresholds traces an ROC curve of true-positive rate vs false-positive rate. ROC-AUC is the probability that a randomly chosen positive is ranked above a randomly chosen negative, and it is invariant to class balance. PR curves plot precision against recall, and average precision (AP) is the step-wise weighted area; AP emphasizes the positive class and is more sensitive to false positives when prevalence is low. Both describe ranking quality, not the business value at one operating point.',
          'Threshold selection is a separate decision from ranking quality. If a false negative costs C_FN and a false positive costs C_FP, the Bayes-optimal threshold on calibrated probabilities satisfies C_FP·(1-p) vs C_FN·p, equivalent to odds p/(1-p) > C_FP/C_FN. With a review capacity K, choose the top K scores; with a recall target, choose the lowest threshold meeting it and report resulting precision. Thresholds selected on one batch often drift with prevalence; recompute on recent validation data or calibrate and update prior correction.',
        ],
        formula: {
          label: 'Ranking metrics and optimal cost threshold',
          expression: 'ROC-AUC = P(s₊ > s₋);  AP = Σₙ (Rₙ - Rₙ₋₁)·Pₙ;  threshold odds: p/(1-p) > C_FP/C_FN',
          note: 'ROC-AUC measures ranking independent of threshold. AP is the standard single-number summary for imbalanced precision–recall behavior. The threshold rule assumes calibrated probabilities.',
        },
      },
      {
        title: 'Calibration, error bars, and segmented evaluation',
        paragraphs: [
          'A model is calibrated if among predictions with probability p, roughly p·100% are positive. Calibration is separate from ranking: a model can rank perfectly yet be uncalibrated (e.g., predict 0.9 for events that occur 60% of the time). Assess with reliability diagrams, expected calibration error, and Brier score = mean squared error of probabilities, which decomposes into reliability, resolution, and uncertainty. Platt scaling (logistic fit on validation scores) and isotonic regression can recalibrate, but must be fit on a separate calibration split.',
          'Report uncertainty: with n positive examples, recall has a binomial standard error sqrt(p(1-p)/n), so 40 positives gives ±15 percentage points around p=0.5. Bootstrap intervals or Wilson intervals are more honest than decimal-only metrics. Evaluate per segment (language, device, region, new vs returning) and report how slices were chosen to avoid cherry-picking. Track metric definitions and thresholds in version control alongside model artifacts.',
        ],
        formula: {
          label: 'Brier score and binomial standard error',
          expression: 'Brier = (1/n)Σ(pᵢ - yᵢ)²;   SE(recall) ≈ sqrt(recall·(1 - recall) / n₊)',
          note: 'Brier rewards both discrimination and calibration. n₊ is the number of positives; confidence intervals are wide when events are rare.',
        },
        checklist: [
          'Report confusion matrix, precision/recall/F1, and PR-AUC at the operating threshold.',
          'Check calibration curve and Brier score if scores feed thresholds or costs.',
          'Slice key metrics by cohort and include confidence intervals on rare outcomes.',
        ],
      },
    ],
    workedExample: {
      title: 'All four metrics from one confusion matrix',
      problem:
        'A model flags 100 of 1,000 transactions as fraud. Of the 80 true fraud cases, 60 are flagged. Compute precision, recall, specificity, accuracy, F1, balanced accuracy, and lift over the 8% base rate.',
      steps: [
        'From the counts: TP = 60, FN = 80 - 60 = 20, FP = 100 - 60 = 40, TN = 1,000 - 80 - 40 = 880.',
        'Precision = 60 / (60 + 40) = 60 / 100 = 0.600. Recall = 60 / (60 + 20) = 60 / 80 = 0.750. Specificity = 880 / (880 + 40) = 880 / 920 ≈ 0.9565.',
        'Accuracy = (60 + 880) / 1,000 = 0.940. Balanced accuracy = (0.75 + 0.9565) / 2 = 0.8533.',
        'F1 = 2 × (0.60 × 0.75) / (0.60 + 0.75) = 0.90 / 1.35 ≈ 0.667. Precision lift over base rate = 0.60 / 0.08 = 7.5×.',
        'If the threshold is raised so only the top 60 are flagged and 50 are true positives: precision = 50/60 ≈ 0.833, recall = 50/80 = 0.625, F1 = 2(0.833×0.625)/1.458 ≈ 0.714 — a better F1 but fewer frauds stopped. The right choice depends on capacity and cost.',
      ],
      result:
        'At the current threshold: precision 60%, recall 75%, specificity 95.7%, accuracy 94%, F1 0.667, balanced accuracy 85.3%, lift 7.5× over base rate.',
      takeaway:
        'One confusion matrix tells very different stories depending on the metric; always connect the numbers to the decision cost.',
    },
    extraCode: {
      label: 'Precision–recall curve, threshold sweep, and calibration check',
      language: 'python',
      code: `import numpy as np
from sklearn.metrics import brier_score_loss, precision_recall_curve, average_precision_score

p = model.predict_proba(X_val)[:, 1]
prec, rec, thr = precision_recall_curve(y_val, p)
print("AP:", round(average_precision_score(y_val, p), 3))
print("Brier:", round(brier_score_loss(y_val, p), 4))

# Pick the threshold with at least 0.80 recall and highest resulting precision
mask = rec[:-1] >= 0.80
if mask.any():
    idx = np.argmax(np.where(mask, prec[:-1], -1.0))
    t = thr[idx]
    print("threshold for recall>=0.80:", round(float(t), 3), "precision:", round(float(prec[idx]), 3))

# Reliability table: mean predicted probability vs observed rate per decile
bins = np.linspace(0, 1, 11)
idx = np.clip(np.digitize(p, bins) - 1, 0, 9)
for b in range(10):
    m = idx == b
    if m.sum():
        print(b, round(float(p[m].mean()), 3), round(float(y_val[m].mean()), 3), int(m.sum()))`,
    },
    extraTerms: [
      { term: 'PR-AUC / average precision', definition: 'Summary of the precision–recall curve that focuses on positive-class performance under imbalance.' },
      { term: 'Brier score', definition: 'Mean squared error of predicted probabilities; lower is better and reflects both calibration and resolution.' },
      { term: 'Reliability diagram', definition: 'A plot of observed positive rate versus predicted probability bins used to assess calibration.' },
    ],
    extraPitfalls: [
      'Comparing two models by ROC-AUC alone when the product operates at one fixed alert volume.',
      'Choosing the threshold on the test set and then reporting the test metrics at that threshold.',
    ],
    extraFailureModes: [
      {
        symptom: 'Metrics were strong offline, but the alert threshold produces too many false alarms after launch',
        cause: 'Prevalence shifted downward and the fixed threshold was never recalibrated for the new base rate.',
        fix: 'Monitor label prevalence and score distribution; recalibrate on recent validation data, apply prior correction, and re-select thresholds from an explicit capacity target.',
      },
    ],
  },

  'cross-validation': {
    technical: [
      {
        title: 'What k-fold cross-validation estimates',
        paragraphs: [
          'k-fold cross-validation splits the data into k folds, trains on k-1 folds and evaluates on the held-out fold, and averages the k validation scores. It estimates the expected generalization error of the training procedure (including preprocessing and hyperparameter choices within each fold), not just the specific fitted model. Compared with a single holdout, it uses all data for both training and validation and yields a distribution of scores across folds, exposing instability. k=5 or k=10 is a common bias–variance tradeoff: larger k means more training data per fold but more computation and higher variance across estimates.',
          'The mean CV score and its standard error matter together. With k=5, the standard error of the mean score is s/√k, where s is the sample standard deviation across folds. If two models differ by less than the fold noise, the difference may not be meaningful. Repeated k-fold or bootstrapping can further reduce dependence on a lucky partition, at extra compute. For small datasets, leave-one-out estimates have low bias but high variance and are expensive; stratified folds should preserve class prevalence for classification.',
        ],
        formula: {
          label: 'CV estimate and standard error',
          expression: 'CV = (1/k) Σᵢ₌₁ᵏ scoreᵢ;   SE(CV) = s / √k, where s² = (1/(k-1)) Σ(scoreᵢ - CV)²',
          note: 'The folds are not independent because training sets overlap, so SE underestimates uncertainty if treated as iid samples; still useful as a signal of fold-to-fold stability.',
        },
      },
      {
        title: 'Nested cross-validation and dependent data',
        paragraphs: [
          'If you use cross-validation to choose hyperparameters and then report the best score from those same folds, you leak validation information into evaluation and get an optimistic estimate. Nested CV solves this with an outer loop for evaluation and an inner loop for model selection: for each outer training set, tune on inner folds, then evaluate the chosen model on the outer validation fold. The result is an unbiased estimate of the entire model-selection procedure, at k_outer × k_inner training runs.',
          'Dependent data requires matching split geometry: grouped data (multiple rows per user) must use GroupKFold or StratifiedGroupKFold; time-series data must use forward-chaining splits such as TimeSeriesSplit or expanding-window CV with a gap; spatially correlated data needs block CV. Random k-fold on these datasets produces optimistic estimates. All preprocessing — imputation, scaling, feature selection, resampling, and calibration — must happen inside the training fold; the validation fold must never influence any fitted parameter.',
        ],
        formula: {
          label: 'Nested CV estimate',
          expression: 'Nested CV = (1/k_out) Σᵢ₌₁ᵏout score( model selected by inner CV on D_train⁽ⁱ⁾, D_val⁽ⁱ⁾ )',
          note: 'Inner CV selects hyperparameters using only the outer training fold; outer fold is touched once for evaluation. The test set remains untouched.',
        },
        checklist: [
          'Put all preprocessing in a Pipeline so it is fitted inside each fold.',
          'Match folds to data dependency: groups, time, or space.',
          'Use nested CV when reporting performance of a tuned model.',
        ],
      },
      {
        title: 'Model selection, variance, and honest reporting',
        paragraphs: [
          'Cross-validation is an estimation procedure, and repeatedly selecting the best model across many candidates on the same folds overfits the CV estimate. Start with a small number of principled candidates, record the search process, and use the one-standard-error rule when differences are within noise: choose the simpler model whose CV score is within one SE of the best. Learning curves across different training sizes show whether performance is limited by data or model capacity.',
          'After selection, refit on all training data with the chosen hyperparameters and evaluate once on the held-out test set. Report both the CV estimate and the test result, plus slice metrics and calibration where relevant. Track the random seeds and fold assignments so comparisons are reproducible. If production retrains regularly, use a rolling out-of-time validation protocol that mirrors the retraining cadence instead of relying on random folds.',
        ],
        formula: {
          label: 'One-standard-error rule',
          expression: 'choose the simplest model with CV_score ≥ best_CV_score - SE(CV)',
          note: 'When candidates have overlapping uncertainty, prefer simplicity for stability and interpretability instead of chasing noise.',
        },
      },
    ],
    workedExample: {
      title: 'Five-fold scores and the uncertainty on the mean',
      problem:
        'Five-fold cross-validation produces accuracy scores [0.81, 0.85, 0.84, 0.79, 0.86]. A second model scores [0.82, 0.84, 0.82, 0.83, 0.82]. Which model should you prefer, and how large is the uncertainty on the mean?',
      steps: [
        'Model A mean = (0.81+0.85+0.84+0.79+0.86)/5 = 4.15/5 = 0.830. Deviations from 0.83: -0.02, 0.02, 0.01, -0.04, 0.03. Squares: 0.0004, 0.0004, 0.0001, 0.0016, 0.0009; sum 0.0034; sample variance = 0.0034/4 = 0.00085; s = 0.0292.',
        'SE of model A mean = 0.0292/√5 ≈ 0.0130. A rough 95% interval using t(4) ≈ 2.776 is 0.830 ± 0.036 → [0.794, 0.866].',
        'Model B mean = (0.82+0.84+0.82+0.83+0.82)/5 = 4.13/5 = 0.826. Deviations: -0.006, 0.014, -0.006, 0.004, -0.006; squares sum ≈ 0.00032; sample variance = 0.00032/4 = 0.00008; s ≈ 0.0089; SE = 0.0089/√5 ≈ 0.0040. Model B is much more stable across folds.',
        'Difference in means is 0.004 — far smaller than the fold-to-fold uncertainty of either model. The apparent edge of model A is likely noise; the large variance of model A is itself a risk for future retrains.',
        'If both pass business requirements and model B is simpler/faster, prefer model B for stability. Confirm on a held-out time window before deployment.',
      ],
      result:
        'Model A mean 0.830 with SE 0.013 and fold std 0.029; model B mean 0.826 with SE 0.0040 and fold std 0.0089. The difference is within noise; stability favors model B.',
      takeaway:
        'Cross-validation produces an estimate with variance; report spread and uncertainty, not just the highest mean.',
    },
    extraCode: {
      label: 'Nested CV with preprocessing and grouped folds',
      language: 'python',
      code: `import numpy as np
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.metrics import average_precision_score
from sklearn.model_selection import GridSearchCV, GroupKFold
from sklearn.pipeline import make_pipeline
from sklearn.impute import SimpleImputer

pipe = make_pipeline(
    SimpleImputer(strategy="median"),
    HistGradientBoostingClassifier(random_state=42),
)
param_grid = {
    "histgradientboostingclassifier__learning_rate": [0.03, 0.08],
    "histgradientboostingclassifier__max_leaf_nodes": [15, 31],
}
inner = GroupKFold(n_splits=3)
outer = GroupKFold(n_splits=5)
search = GridSearchCV(pipe, param_grid, cv=inner, scoring="average_precision")

outer_scores = []
for tr, va in outer.split(X, y, groups=user_id):
    search.fit(X.iloc[tr], y.iloc[tr], groups=user_id.iloc[tr])
    proba = search.predict_proba(X.iloc[va])[:, 1]
    outer_scores.append(average_precision_score(y.iloc[va], proba))
outer_scores = np.asarray(outer_scores)
print("outer folds:", np.round(outer_scores, 3))
print("mean ± se:", round(outer_scores.mean(), 3), "±", round(outer_scores.std(ddof=1) / np.sqrt(len(outer_scores)), 3))`,
    },
    extraTerms: [
      { term: 'Nested cross-validation', definition: 'An outer evaluation loop around an inner model-selection loop to estimate the tuned procedure without leakage.' },
      { term: 'Stratified k-fold', definition: 'Folds that preserve class prevalence, important for imbalanced classification.' },
      { term: 'Forward-chaining CV', definition: 'Time-series validation where each training window ends before the next validation window.' },
    ],
    extraPitfalls: [
      'Tuning hyperparameters on the same folds used to report the final score.',
      'Using random k-fold for grouped or time-series data and reporting an optimistic estimate.',
    ],
    extraFailureModes: [
      {
        symptom: 'Cross-validation average is high, but one fold is terrible',
        cause: 'A segment, time period, or entity group behaves differently and random folds hide the structure.',
        fix: 'Inspect per-fold and per-slice metrics, switch to group/time-aware folds, and report the worst-case window alongside the mean.',
      },
    ],
  },
};
