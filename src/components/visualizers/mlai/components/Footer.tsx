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
          <div className="ml-footer-brand">
            <div className="ml-brand">
              <span className="ml-brand-mark" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none">
                  <path
                    d="M4 5v15h16"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    opacity="0.45"
                  />
                  <path
                    d="M6.5 8.2c3.8-.4 6.8 1 8.8 3.8 1.5 2 2.5 4.2 3 5.6"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                  />
                  <circle cx="19" cy="18.4" r="1.8" fill="currentColor" />
                </svg>
              </span>
              <span className="ml-brand-copy">
                <strong>MLAI Works</strong>
                <span>ML / AI Engineering</span>
              </span>
            </div>
            <p className="ml-body">
              From problem framing and gradient descent to RAG, agents, and production
              monitoring. Every lab runs locally in your browser.
            </p>
          </div>

          <div className="ml-footer-groups">
            {GROUPS.map((group) => (
              <div key={group.title}>
                <div className="ml-footer-heading">{group.title}</div>
                <ul className="ml-footer-links">
                  {group.links.map((link) => (
                    <li key={link.href}>
                      <NextLink href={link.href}>{link.label}</NextLink>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="ml-footer-meta">
          <span>© 2026 MLAI Works · Built on CSCosmos</span>
          <span>30 dossiers · 4 labs · progress stays on this device</span>
        </div>
      </div>
    </footer>
  );
}
