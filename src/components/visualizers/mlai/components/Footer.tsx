import NextLink from 'next/link';
import { MLAI_BASE as BASE_PATH } from '../lib/routes';

const GROUPS = [
  {
    title: 'Study',
    links: [
      { href: `${BASE_PATH}/learn`, label: 'Learning path' },
      { href: `${BASE_PATH}/concepts`, label: 'Curriculum library' },
      { href: `${BASE_PATH}/flashcards`, label: 'Recall cards' },
    ],
  },
  {
    title: 'Practice',
    links: [
      { href: `${BASE_PATH}/labs`, label: 'Interactive labs' },
      { href: `${BASE_PATH}/problems`, label: 'Incident desk' },
      { href: `${BASE_PATH}/cheatsheet`, label: 'Recipe book' },
    ],
  },
  {
    title: 'CSCosmos',
    links: [
      { href: '/ai', label: 'AI domain' },
      { href: '/topics', label: 'All topics' },
      { href: '/ai/aicosmos', label: 'AI Application Engineering' },
    ],
  },
] as const;

export function Footer() {
  return (
    <footer className="ml-footer">
      <div className="ml-container">
        <div className="ml-footer-grid">
          <div style={{ maxWidth: '24rem' }}>
            <div className="ml-brand">
              <span className="ml-brand-mark" aria-hidden="true">
                ∇
              </span>
              <span className="ml-brand-copy">
                <strong>MLAI Works</strong>
                <span>ML / AI Engineering</span>
              </span>
            </div>
            <p className="ml-body" style={{ marginTop: '0.75rem' }}>
              From problem framing and gradient descent to RAG, agents, and
              production monitoring. Every lab runs locally in your browser.
            </p>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
              gap: '1.5rem',
            }}
          >
            {GROUPS.map((group) => (
              <div key={group.title}>
                <div className="ml-mono-label" style={{ marginBottom: '0.55rem' }}>
                  {group.title}
                </div>
                <ul
                  style={{
                    listStyle: 'none',
                    margin: 0,
                    padding: 0,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.4rem',
                  }}
                >
                  {group.links.map((link) => (
                    <li key={link.href}>
                      <NextLink
                        href={link.href}
                        className="ml-body"
                        style={{ fontSize: '0.82rem' }}
                      >
                        {link.label}
                      </NextLink>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="ml-footer-meta">
          <span>© 2026 MLAI Works · Built on CSCosmos</span>
          <span>run_id mlai-2026 · 30 dossiers · 4 labs · local progress</span>
        </div>
      </div>
    </footer>
  );
}
