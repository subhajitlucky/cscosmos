import type { MlDepthContent } from '../concepts';
import { framingDepth } from './framing';
import { classicalDepth } from './classical';
import { deepDepth } from './deep';
import { llmDepth } from './llm';
import { productionDepth } from './production';

export const MLAI_DEPTH: Record<string, MlDepthContent> = {
  ...framingDepth,
  ...classicalDepth,
  ...deepDepth,
  ...llmDepth,
  ...productionDepth,
};
