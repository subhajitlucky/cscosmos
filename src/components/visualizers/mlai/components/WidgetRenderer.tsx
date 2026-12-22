'use client';

import type { MlWidgetKind } from '../data/concepts';
import {
  EmbeddingWidget,
  FramingWidget,
  ImbalanceWidget,
  NoiseWidget,
  ReproWidget,
  SplitsWidget,
} from './DataWidgets';
import {
  BiasVarianceWidget,
  BoundaryWidget,
  ThresholdWidget,
  TreeDepthWidget,
} from './ModelWidgets';
import {
  AttentionWidget,
  ConvWidget,
  FinetuneWidget,
  InitNormWidget,
  NeuralForwardWidget,
  OptimizerWidget,
} from './DeepWidgets';
import {
  AgentWidget,
  ContextBudgetWidget,
  GuardrailWidget,
  RagWidget,
  TokenizerWidget,
} from './LlmWidgets';
import {
  AbTestWidget,
  DriftWidget,
  ServingWidget,
  SystemDesignWidget,
  TrackingWidget,
} from './OpsWidgets';

export function WidgetRenderer({ kind }: { kind: MlWidgetKind }) {
  switch (kind) {
    case 'framing':
      return <FramingWidget />;
    case 'splits':
      return <SplitsWidget />;
    case 'embedding':
      return <EmbeddingWidget />;
    case 'noise':
      return <NoiseWidget />;
    case 'imbalance':
      return <ImbalanceWidget />;
    case 'repro':
      return <ReproWidget mode="version" />;
    case 'boundary':
      return <BoundaryWidget />;
    case 'tree':
      return <TreeDepthWidget />;
    case 'regularization':
      return <BiasVarianceWidget mode="regularization" />;
    case 'bias-variance':
      return <BiasVarianceWidget mode="bias-variance" />;
    case 'thresholds':
      return <ThresholdWidget mode="metrics" />;
    case 'cross-val':
      return <BiasVarianceWidget mode="cross-val" />;
    case 'neural-forward':
      return <NeuralForwardWidget />;
    case 'optimizer':
      return <OptimizerWidget />;
    case 'init-norm':
      return <InitNormWidget />;
    case 'conv':
      return <ConvWidget />;
    case 'attention':
      return <AttentionWidget />;
    case 'finetune':
      return <FinetuneWidget mode="transfer" />;
    case 'tokenizer':
      return <TokenizerWidget />;
    case 'context-budget':
      return <ContextBudgetWidget />;
    case 'rag':
      return <RagWidget />;
    case 'lora':
      return <FinetuneWidget mode="lora" />;
    case 'agent':
      return <AgentWidget />;
    case 'guardrails':
      return <GuardrailWidget />;
    case 'tracking':
      return <TrackingWidget />;
    case 'serving':
      return <ServingWidget mode="serving" />;
    case 'drift':
      return <DriftWidget />;
    case 'ab-test':
      return <AbTestWidget />;
    case 'gpu-cost':
      return <ServingWidget mode="gpu-cost" />;
    case 'system-design':
      return <SystemDesignWidget />;
  }
}
