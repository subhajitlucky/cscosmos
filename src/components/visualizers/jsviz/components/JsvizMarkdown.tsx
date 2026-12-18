'use client';

import ReactMarkdown from 'react-markdown';

export function JsvizMarkdown({ children }: { children: string }) {
  return (
    <div className="text-[16px] leading-[1.75] text-foreground">
      <ReactMarkdown
        components={{
          p: ({ children: content }) => <p className="mt-3 first:mt-0">{content}</p>,
          strong: ({ children: content }) => <strong className="font-bold text-foreground">{content}</strong>,
          em: ({ children: content }) => <em className="italic">{content}</em>,
          a: ({ href, children: content }) => (
            <a
              href={href}
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-primary underline decoration-primary/40 underline-offset-4 hover:decoration-primary"
            >
              {content}
            </a>
          ),
          ul: ({ children: content }) => <ul className="mt-3 list-disc space-y-1.5 pl-5 marker:text-primary">{content}</ul>,
          ol: ({ children: content }) => <ol className="mt-3 list-decimal space-y-1.5 pl-5 marker:text-primary">{content}</ol>,
          li: ({ children: content }) => <li className="leading-relaxed">{content}</li>,
          h1: ({ children: content }) => <h3 className="mt-5 text-lg font-bold tracking-tight text-foreground first:mt-0">{content}</h3>,
          h2: ({ children: content }) => <h3 className="mt-5 text-lg font-bold tracking-tight text-foreground first:mt-0">{content}</h3>,
          h3: ({ children: content }) => <h3 className="mt-5 text-base font-bold tracking-tight text-foreground first:mt-0">{content}</h3>,
          h4: ({ children: content }) => <h4 className="mt-4 text-sm font-bold uppercase tracking-wider text-muted-foreground first:mt-0">{content}</h4>,
          code: ({ children: content }) => (
            <code className="rounded-md border border-border bg-muted/60 px-1.5 py-0.5 font-mono text-[0.88em] text-foreground">
              {content}
            </code>
          ),
          pre: ({ children: content }) => (
            <pre
              tabIndex={0}
              className="mt-3 overflow-x-auto rounded-xl border border-border bg-muted/40 p-4 font-mono text-sm leading-relaxed text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              {content}
            </pre>
          ),
          blockquote: ({ children: content }) => (
            <blockquote className="mt-3 border-l-4 border-primary/50 pl-4 text-muted-foreground">{content}</blockquote>
          ),
          hr: () => <hr className="my-5 border-border" />,
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
