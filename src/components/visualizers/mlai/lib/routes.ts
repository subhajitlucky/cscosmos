export const MLAI_BASE = '/ai/ml-ai-engineering';

export interface MlaiLabMeta {
  id: 'training' | 'evaluation' | 'rag' | 'serving';
  number: string;
  title: string;
  navTitle: string;
  summary: string;
  controls: string;
  conceptId: string;
}

export const MLAI_LABS: MlaiLabMeta[] = [
  {
    id: 'training',
    number: 'Lab 01',
    title: 'Training Run — Neural Network Lab',
    navTitle: 'Training Run',
    summary:
      'Train a real 2-layer neural network with full-batch backpropagation on XOR, circles, clusters, and spirals. Watch the decision surface bend, losses diverge, and regularization matter.',
    controls: 'Dataset, hidden units, activation, learning rate, L2, Train / step / reset',
    conceptId: 'neural-networks',
  },
  {
    id: 'evaluation',
    number: 'Lab 02',
    title: 'Evaluation & Threshold Lab',
    navTitle: 'Evaluation Lab',
    summary:
      'Drag the decision threshold on realistic binary scores and watch precision, recall, F1, ROC, PR curves, and the confusion matrix respond.',
    controls: 'Scenario, threshold, business presets (max F1, precision floor, alert budget)',
    conceptId: 'metrics-thresholds',
  },
  {
    id: 'rag',
    number: 'Lab 03',
    title: 'RAG Workbench',
    navTitle: 'RAG Workbench',
    summary:
      'Query a local policy handbook with real chunking, hashed embeddings, hybrid keyword search, and rerank boosts. Inspect every ranked chunk and the extractive cited draft.',
    controls: 'Query, retrieval mode, chunk size, top-k',
    conceptId: 'rag-retrieval',
  },
  {
    id: 'serving',
    number: 'Lab 04',
    title: 'Serving & GPU Cost Lab',
    navTitle: 'Serving & Cost Lab',
    summary:
      'Plan inference across GPUs, model sizes, precision, batching, and caching. See VRAM fit, p95 latency, throughput, and dollars per million tokens update live.',
    controls: 'GPU, model size, FP16/INT8/INT4, batch size, cache hit rate',
    conceptId: 'model-serving-inference',
  },
];

export function getLabMeta(id: string): MlaiLabMeta | undefined {
  return MLAI_LABS.find((lab) => lab.id === id);
}
