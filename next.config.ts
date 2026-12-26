import type { NextConfig } from 'next';
import { staticContentSecurityPolicyHeaders } from './src/lib/content-security-policy';
import { engineRoutes } from './src/data/engine-routes';
import { topics } from './src/data/topics';
import { K8S_TOPICS } from './src/components/visualizers/k8scosmos/data/topics';

// Canonical URL: /[domain]/[topicSlug]
// Engine URL:    /[enginePath]  (currently the same value as topicSlug)
//
// Requests to the canonical URL are internally rewritten to the engine route.
// Requests to the engine route are 308-redirected to the canonical URL, so the
// canonical URL is the only URL users and crawlers should ever see.
const engineRewrites: { source: string; destination: string }[] = [];
const canonicalRedirects: { source: string; destination: string; permanent: boolean }[] = [];

// Shared module pages live under the AI engine in the component tree but have
// their own canonical topic URLs. Keep the old /aicosmos/... URLs working with a
// direct redirect instead of serving duplicate content through the engine route.
const moduleRedirects = [
  {
    source: '/aicosmos/ai-engineering-foundations',
    destination: '/ai/ai-engineering-foundations',
  },
  {
    source: '/aicosmos/ai-engineering-foundations/:path*',
    destination: '/ai/ai-engineering-foundations/:path*',
  },
  {
    source: '/aicosmos/python-for-ai-engineering',
    destination: '/ai/python-for-ai-engineering',
  },
  {
    source: '/aicosmos/python-for-ai-engineering/:path*',
    destination: '/ai/python-for-ai-engineering/:path*',
  },
  {
    source: '/aicosmos/learn/ai-engineering-foundations',
    destination: '/ai/ai-engineering-foundations/learn',
  },
  {
    source: '/aicosmos/learn/ai-engineering-foundations/:path*',
    destination: '/ai/ai-engineering-foundations/learn/:path*',
  },
  {
    source: '/aicosmos/learn/python-for-ai-engineering',
    destination: '/ai/python-for-ai-engineering/learn',
  },
  {
    source: '/aicosmos/learn/python-for-ai-engineering/:path*',
    destination: '/ai/python-for-ai-engineering/learn/:path*',
  },
].map((redirect) => ({ ...redirect, permanent: true }));

canonicalRedirects.push(...moduleRedirects);

// CoreCS catalog restructure (2026-12-11): coming-soon slugs were shortened and
// four thin topics merged into neighbours. Keep every old URL working.
const corecsLegacyRedirects = [
  // Renames (same topic, shorter slug)
  ['memory-allocators-and-virtual-memory-malloc-paging', 'memory-allocators'],
  ['theory-of-computation-automata-languages-complexity', 'theory-of-computation'],
  ['quantum-computing-internals-qubits-gates-circuits', 'quantum-computing'],
  ['computational-biology-and-bioinformatics-crispr-alphaifold', 'computational-biology'],
  ['gpu-architecture-and-parallelism-cuda-simd-shaders', 'gpu-architecture'],
  ['formal-methods-and-tla-the-math-of-correctness', 'formal-methods'],
  ['compilers-and-runtime-internals-ast-bytecode', 'compilers-runtimes'],
  ['computer-architecture-cpu-caches', 'computer-architecture'],
  // Merges (topic absorbed into another)
  ['linkers-loaders-and-executables-elf-pe', 'compilers-runtimes'],
  ['java-and-jvm-internals-garbage-collection-bytecode', 'compilers-runtimes'],
  ['risc-v-and-custom-silicon-open-hardware', 'computer-architecture'],
  ['dna-storage-and-molecular-computing', 'computational-biology'],
].flatMap(([oldSlug, newSlug]) => [
  { source: `/corecs/${oldSlug}`, destination: `/corecs/${newSlug}`, permanent: true },
  { source: `/corecs/${oldSlug}/:path*`, destination: `/corecs/${newSlug}/:path*`, permanent: true },
]);

canonicalRedirects.push(...corecsLegacyRedirects);

// Topics that used to be listed under fullstack now live in another domain.
// Keep old /fullstack/<slug> links working, but send them to the canonical URL.
// Cross-listed topics are excluded because those are intentionally served from
// both domains through the rewrite rules below.
const legacyFullstackRedirects = topics
  .filter(
    (topic) =>
      topic.domain !== 'fullstack' && !topic.crossListedDomains?.includes('fullstack'),
  )
  .flatMap((topic) => [
    {
      source: `/fullstack/${topic.slug}`,
      destination: `/${topic.domain}/${topic.slug}`,
      permanent: true,
    },
    {
      source: `/fullstack/${topic.slug}/:path*`,
      destination: `/${topic.domain}/${topic.slug}/:path*`,
      permanent: true,
    },
  ]);

canonicalRedirects.push(...legacyFullstackRedirects);

// The standalone Web Accessibility topic was removed because HTML &
// Accessibility covers the same material. Keep old links working.
canonicalRedirects.push({
  source: '/fullstack/accessibility',
  destination: '/fullstack/html-cosmos',
  permanent: true,
});

// Fullstack catalog cleanup (2026-12-17): retired coming-soon entries redirect
// to the topic/domain that now owns their scope.
const fullstackLegacyRedirects = [
  ['state-management-data-fetching', '/fullstack/reactcosmos'],
  ['forms-validation', '/fullstack/html-cosmos'],
  ['background-jobs', '/advanced/mqviz'],
  ['fullstack-architecture', '/advanced/systemdesignviz'],
  ['ai-integration', '/ai/aicosmos'],
  ['product-integrations', '/fullstack'],
].flatMap(([oldSlug, destination]) => [
  { source: `/fullstack/${oldSlug}`, destination, permanent: true },
  { source: `/fullstack/${oldSlug}/:path*`, destination, permanent: true },
]);

canonicalRedirects.push(...fullstackLegacyRedirects);

// DockerCosmos refocused on Docker/Linux containers (2026-12-21): the
// Kubernetes concepts moved out of the Docker curriculum. Keep old concept
// links working by sending them to the owning K8s dossier or the bridge lab.
const dockerLegacyK8sConceptRedirects = [
  ['k8s-control-plane-architecture', '/devops/k8scosmos/concepts/control-plane'],
  ['k8s-pod-lifecycle-probes', '/devops/k8scosmos/concepts/pod'],
  ['k8s-services-kube-proxy-iptables', '/devops/dockercosmos/k8s-lab'],
  ['k8s-ingress-controllers', '/devops/dockercosmos/k8s-lab'],
].flatMap(([oldSlug, destination]) => [
  { source: `/dockercosmos/concepts/${oldSlug}`, destination, permanent: true },
  { source: `/devops/dockercosmos/concepts/${oldSlug}`, destination, permanent: true },
  { source: `/fullstack/dockercosmos/concepts/${oldSlug}`, destination, permanent: true },
]);

canonicalRedirects.push(...dockerLegacyK8sConceptRedirects);

// K8sCosmos rebuild (2026-12-21): collapse the four legacy duplicate URLs per
// concept, plus old direct engine paths, onto one canonical dossier URL.
const k8sLegacyConceptRedirects = K8S_TOPICS.flatMap((topic) => {
  const destination = `/devops/k8scosmos/concepts/${topic.id}`;
  return [
    `/k8scosmos/${topic.id}`,
    `/devops/k8scosmos/${topic.id}`,
    `/k8scosmos/learn/${topic.id}`,
    `/devops/k8scosmos/learn/${topic.id}`,
    `/k8scosmos/topic/${topic.id}`,
    `/devops/k8scosmos/topic/${topic.id}`,
  ].map((source) => ({ source, destination, permanent: true }));
});
canonicalRedirects.push(...k8sLegacyConceptRedirects);

// Supply Chain Security (2026-12-21): shortened the long catalog name and
// slug to "Supply Chain Security" / "supplychain". Keep every old link working.
canonicalRedirects.push(
  ...[
    { source: '/security/software-supply-chain-security-sbom-sigstore-slsa', destination: '/security/supplychain' },
    { source: '/security/software-supply-chain-security-sbom-sigstore-slsa/:path*', destination: '/security/supplychain/:path*' },
    { source: '/devops/software-supply-chain-security-sbom-sigstore-slsa', destination: '/security/supplychain' },
    { source: '/devops/software-supply-chain-security-sbom-sigstore-slsa/:path*', destination: '/security/supplychain/:path*' },
  ].map((redirect) => ({ ...redirect, permanent: true })),
);

const seenEnginePaths = new Set<string>();

for (const route of engineRoutes) {
  const { domain, topicSlug } = route;

  // 1. Rewrite the canonical topic URL to the engine route.
  engineRewrites.push({
    source: `/${domain}/${topicSlug}`,
    destination: `/${topicSlug}`,
  });
  engineRewrites.push({
    source: `/${domain}/${topicSlug}/:path*`,
    destination: `/${topicSlug}/:path*`,
  });

  // Support any cross-listed domain aliases (e.g. /devops/dockercosmos -> /dockercosmos).
  for (const alias of route.crossListedDomains ?? []) {
    engineRewrites.push({
      source: `/${alias}/${topicSlug}`,
      destination: `/${topicSlug}`,
    });
    engineRewrites.push({
      source: `/${alias}/${topicSlug}/:path*`,
      destination: `/${topicSlug}/:path*`,
    });
  }

  // 2. Redirect direct engine-route visits to the canonical domain route.
  if (!seenEnginePaths.has(topicSlug)) {
    seenEnginePaths.add(topicSlug);
    canonicalRedirects.push({
      source: `/${topicSlug}`,
      destination: `/${domain}/${topicSlug}`,
      permanent: true,
    });
    canonicalRedirects.push({
      source: `/${topicSlug}/:path*`,
      destination: `/${domain}/${topicSlug}/:path*`,
      permanent: true,
    });
  }
}

const nextConfig: NextConfig = {
  reactStrictMode: false,
  poweredByHeader: false,
  compress: true,
  productionBrowserSourceMaps: false,
  enablePrerenderSourceMaps: false,
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production' ? { exclude: ['error', 'warn'] } : false,
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
      // Routing headers don't invoke Fluid middleware, even on cache hits.
      ...staticContentSecurityPolicyHeaders(),
      {
        source: '/login',
        headers: [{ key: 'X-Frame-Options', value: 'DENY' }],
      },
      {
        source: '/progress',
        headers: [{ key: 'X-Frame-Options', value: 'DENY' }],
      },
      {
        source: '/certificate/:id*',
        headers: [{ key: 'X-Frame-Options', value: 'DENY' }],
      },
    ];
  },
  async redirects() {
    return canonicalRedirects;
  },
  async rewrites() {
    return {
      beforeFiles: engineRewrites,
      afterFiles: [],
      fallback: [],
    };
  },
  experimental: {
    serverSourceMaps: false,
    webpackBuildWorker: true,
    parallelServerCompiles: true,
    parallelServerBuildTraces: true,
    optimizePackageImports: [
      'lucide-react', 
      'framer-motion', 
      '@radix-ui/react-dialog', 
      '@radix-ui/react-tabs', 
      '@radix-ui/react-accordion',
      '@radix-ui/react-dropdown-menu',
      '@radix-ui/react-scroll-area',
      '@radix-ui/react-separator',
      'd3',
      'animejs',
      'zustand',
      'clsx',
      'tailwind-merge'
    ],
  },
  typescript: {
    // Vercel builds run on 2 vCPUs where a full `tsc` pass takes ~90s. Type
    // safety stays enforced locally and in CI via `npm run typecheck`; skipping
    // the duplicate build-time pass keeps deploy builds under a minute.
    ignoreBuildErrors: process.env.VERCEL === '1',
  },
};

export default nextConfig;
