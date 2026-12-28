import { withLiveTopics } from './live-routes';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const THEMES = ['light', 'dark'] as const;

const ROUTES = [
  { name: 'home', path: '/' },
  { name: 'topics', path: '/topics' },
  { name: 'corecs-hub', path: '/corecs' },
  { name: 'memory-allocators', path: '/corecs/memory-allocators' },
  { name: 'jsviz', path: '/fullstack/jsviz' },
  { name: 'jsviz-learn', path: '/fullstack/jsviz/learn' },
  { name: 'jsviz-topic', path: '/fullstack/jsviz/topic/variables-var-let-const' },
  { name: 'jsviz-closures', path: '/fullstack/jsviz/topic/closures-lexical-environment' },
  { name: 'websecurity', path: '/security/websecurity' },
  { name: 'atlas', path: '/atlas' },
  { name: 'calibration', path: '/calibrate' },
  { name: 'tutor', path: '/tutor' },
  { name: 'blueprint', path: '/dsa/red-black-tree-balancing-rules' },
  { name: 'webprotocols-home', path: '/fullstack/webprotocols' },
  { name: 'webprotocols-lesson', path: '/fullstack/webprotocols/topics/http-semantics' },
  { name: 'webprotocols-playground', path: '/fullstack/webprotocols/playground' },
  { name: 'webprotocols-problems', path: '/fullstack/webprotocols/problems' },
  { name: 'webprotocols-security', path: '/fullstack/webprotocols/topics/security-headers' },
  { name: 'htmlcosmos-home', path: '/fullstack/html-cosmos' },
  { name: 'htmlcosmos-learn', path: '/fullstack/html-cosmos/learn' },
  { name: 'htmlcosmos-lesson', path: '/fullstack/html-cosmos/learn/section' },
  { name: 'htmlcosmos-box-model', path: '/fullstack/html-cosmos/learn/box-model' },
  { name: 'htmlcosmos-playground', path: '/fullstack/html-cosmos/playground' },
  { name: 'htmlcosmos-problems', path: '/fullstack/html-cosmos/problems' },
  { name: 'htmlcosmos-challenge', path: '/fullstack/html-cosmos/problems/15' },
  { name: 'csscosmos-home', path: '/fullstack/css-cosmos' },
  { name: 'csscosmos-concepts', path: '/fullstack/css-cosmos/concepts' },
  { name: 'csscosmos-flexbox', path: '/fullstack/css-cosmos/topics/flexbox' },
  { name: 'csscosmos-selectors', path: '/fullstack/css-cosmos/topics/selectors' },
  { name: 'csscosmos-rendering', path: '/fullstack/css-cosmos/topics/rendering' },
  { name: 'csscosmos-lab', path: '/fullstack/css-cosmos/lab' },
  { name: 'csscosmos-problems', path: '/fullstack/css-cosmos/problems' },
  { name: 'csscosmos-challenge', path: '/fullstack/css-cosmos/problems/1' },
  { name: 'tsviz-learn', path: '/fullstack/tsviz/learn' },
  { name: 'browseruniverse-problems', path: '/fullstack/browseruniverse/problems' },
  { name: 'reactcosmos-problems', path: '/fullstack/reactcosmos/problems' },
  { name: 'nextjscosmos-problems', path: '/fullstack/nextjscosmos/problems' },
  { name: 'nodecosmos-learn', path: '/fullstack/nodecosmos/learn' },
  { name: 'apiviz-concepts', path: '/fullstack/apiviz/concepts' },
  { name: 'sqlcosmos-problem', path: '/fullstack/sqlcosmos/problems/ch-1' },
  { name: 'mongocosmos-learn', path: '/fullstack/mongocosmos/learn' },
  { name: 'redisviz-problem', path: '/fullstack/redisviz/problems/rp-1' },
  { name: 'vuecosmos-problems', path: '/fullstack/vuecosmos/problems' },
  { name: 'sveltecosmos-problems', path: '/fullstack/sveltecosmos/problems' },
  { name: 'tailwindcosmos-problems', path: '/fullstack/tailwindcosmos/problems' },
  { name: 'golangviz-problems', path: '/fullstack/golangviz/problems' },
  { name: 'rustviz-learn', path: '/fullstack/rustviz/learn' },
  { name: 'fastapicosmos-problems', path: '/fullstack/fastapicosmos/problems' },
  { name: 'supplychain-home', path: '/security/supplychain' },
  { name: 'supplychain-learn', path: '/security/supplychain/learn' },
  { name: 'supplychain-concepts', path: '/security/supplychain/concepts' },
  { name: 'supplychain-concept', path: '/security/supplychain/concepts/sigstore-keyless' },
  { name: 'supplychain-lab', path: '/security/supplychain/lab' },
  { name: 'supplychain-problems', path: '/security/supplychain/problems' },
  { name: 'supplychain-problem', path: '/security/supplychain/problems/p-06-pae-bug' },
  { name: 'supplychain-cheatsheet', path: '/security/supplychain/cheatsheet' },
  { name: 'dockercosmos-home', path: '/devops/dockercosmos' },
  { name: 'dockercosmos-learn', path: '/devops/dockercosmos/learn' },
  { name: 'dockercosmos-concepts', path: '/devops/dockercosmos/concepts' },
  { name: 'cloudcosmos-home', path: '/devops/cloudcosmos' },
  { name: 'cloudcosmos-learn', path: '/devops/cloudcosmos/learn' },
  { name: 'cloudcosmos-concepts', path: '/devops/cloudcosmos/concepts' },
  { name: 'cloudcosmos-concept-regions', path: '/devops/cloudcosmos/concepts/regions-azs' },
  { name: 'cloudcosmos-concept-asg', path: '/devops/cloudcosmos/concepts/asg-concept' },
  { name: 'cloudcosmos-concept-caching', path: '/devops/cloudcosmos/concepts/caching-layers' },
  { name: 'cloudcosmos-concept-dr', path: '/devops/cloudcosmos/concepts/disaster-recovery' },
  { name: 'cloudcosmos-concept-event-driven', path: '/devops/cloudcosmos/concepts/event-driven' },
  { name: 'cloudcosmos-concept-queues', path: '/devops/cloudcosmos/concepts/queues-messaging' },
  { name: 'cloudcosmos-concept-read-replicas', path: '/devops/cloudcosmos/concepts/read-replicas' },
  { name: 'cloudcosmos-concept-sharding', path: '/devops/cloudcosmos/concepts/sharding' },
  { name: 'cloudcosmos-concept-architecture', path: '/devops/cloudcosmos/concepts/monolith-microservices' },
  { name: 'cloudcosmos-lab', path: '/devops/cloudcosmos/lab' },
  { name: 'mlai-home', path: '/ai/ml-ai-engineering' },
  { name: 'mlai-learn', path: '/ai/ml-ai-engineering/learn' },
  { name: 'mlai-concepts', path: '/ai/ml-ai-engineering/concepts' },
  { name: 'mlai-concept-framing', path: '/ai/ml-ai-engineering/concepts/ml-problem-framing' },
  { name: 'mlai-concept-bias-variance', path: '/ai/ml-ai-engineering/concepts/bias-variance' },
  { name: 'mlai-concept-cnn', path: '/ai/ml-ai-engineering/concepts/cnns-vision' },
  { name: 'mlai-concept-rag', path: '/ai/ml-ai-engineering/concepts/rag-retrieval' },
  { name: 'mlai-concept-lora', path: '/ai/ml-ai-engineering/concepts/lora-peft' },
  { name: 'mlai-concept-serving', path: '/ai/ml-ai-engineering/concepts/model-serving-inference' },
  { name: 'mlai-concept-system-design', path: '/ai/ml-ai-engineering/concepts/ml-system-design' },
  { name: 'mlai-labs', path: '/ai/ml-ai-engineering/labs' },
  { name: 'mlai-lab-training', path: '/ai/ml-ai-engineering/labs/training' },
  { name: 'mlai-lab-evaluation', path: '/ai/ml-ai-engineering/labs/evaluation' },
  { name: 'mlai-lab-rag', path: '/ai/ml-ai-engineering/labs/rag' },
  { name: 'mlai-lab-serving', path: '/ai/ml-ai-engineering/labs/serving' },
  { name: 'mlai-problems', path: '/ai/ml-ai-engineering/problems' },
  { name: 'mlai-problem', path: '/ai/ml-ai-engineering/problems/mp-01-target-leak' },
  { name: 'mlai-flashcards', path: '/ai/ml-ai-engineering/flashcards' },
  { name: 'mlai-cheatsheet', path: '/ai/ml-ai-engineering/cheatsheet' },
  { name: 'dockercosmos-concept', path: '/devops/dockercosmos/concepts/container-security-hardening' },
  { name: 'dockercosmos-labs', path: '/devops/dockercosmos/labs' },
  { name: 'dockercosmos-build-cache-lab', path: '/devops/dockercosmos/build-cache-lab' },
  { name: 'dockercosmos-problems', path: '/devops/dockercosmos/problems' },
  { name: 'dockercosmos-problem', path: '/devops/dockercosmos/problems/dp-02-exit-137' },
  { name: 'dockercosmos-flashcards', path: '/devops/dockercosmos/flashcards' },
  { name: 'dockercosmos-cheatsheet', path: '/devops/dockercosmos/cheatsheet' },
  { name: 'k8scosmos-home', path: '/devops/k8scosmos' },
  { name: 'k8scosmos-learn', path: '/devops/k8scosmos/learn' },
  { name: 'k8scosmos-concepts', path: '/devops/k8scosmos/concepts' },
  { name: 'k8scosmos-concept', path: '/devops/k8scosmos/concepts/taints-tolerations' },
  { name: 'k8scosmos-concept-preemption', path: '/devops/k8scosmos/concepts/preemption' },
  { name: 'k8scosmos-labs', path: '/devops/k8scosmos/labs' },
  { name: 'k8scosmos-lab', path: '/devops/k8scosmos/lab' },
  { name: 'k8scosmos-playground', path: '/devops/k8scosmos/playground' },
  { name: 'k8scosmos-problems', path: '/devops/k8scosmos/problems' },
  { name: 'k8scosmos-problem', path: '/devops/k8scosmos/problems/kp-09-pvc-topology' },
  { name: 'k8scosmos-flashcards', path: '/devops/k8scosmos/flashcards' },
  { name: 'k8scosmos-cheatsheet', path: '/devops/k8scosmos/cheatsheet' },
] as const;

test.describe('accessibility (axe-core)', () => {
  for (const route of withLiveTopics(ROUTES)) {
    for (const theme of THEMES) {
      test(`${route.name} (${route.path}) has no serious or critical violations in ${theme} theme`, async ({
        page,
      }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.addInitScript((selectedTheme) => {
          try {
            window.localStorage.setItem('cscosmos-ui-theme', selectedTheme);
          } catch {
            // localStorage may be unavailable; the app falls back to its default theme.
          }
        }, theme);

        const response = await page.goto(route.path, { waitUntil: 'domcontentloaded' });
        expect(response?.status()).toBe(200);
        await page.waitForLoadState('load');
        await expect(page.locator('html')).toHaveClass(new RegExp(`\\b${theme}\\b`));

        // Keep finite entrance animations at their end state without waiting on
        // invisible transitions; axe should scan the settled page.
        await page.addStyleTag({
          content: `
            *, *::before, *::after {
              animation-duration: 0.001ms !important;
              animation-delay: 0ms !important;
              animation-iteration-count: 1 !important;
              transition-duration: 0.001ms !important;
              transition-delay: 0ms !important;
              scroll-behavior: auto !important;
            }
          `,
        });
        // Let the browser recalculate styles and finish the shortened
        // entrance animations before axe samples computed colors/opacity.
        await page.waitForTimeout(300);

        const results = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
          .analyze();

        const seriousOrCritical = results.violations
          .filter((violation) => violation.impact === 'serious' || violation.impact === 'critical')
          .map((violation) => ({
            id: violation.id,
            impact: violation.impact,
            help: violation.help,
            nodes: violation.nodes.slice(0, 5).map((node) => ({
              target: node.target.join(' '),
              summary: node.failureSummary,
            })),
          }));

        expect(
          seriousOrCritical,
          `${route.path} (${theme}) has serious/critical axe violations:\n${JSON.stringify(
            seriousOrCritical,
            null,
            2,
          )}`,
        ).toEqual([]);
      });
    }
  }
});
