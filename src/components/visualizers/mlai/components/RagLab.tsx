'use client';

import { useMemo, useState } from 'react';
import { FileSearch } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  RAG_DOCS,
  RAG_SAMPLE_QUERIES,
  buildExtractiveAnswer,
  chunkDocuments,
  retrieveChunks,
} from '../lib/ragEngine';

type Mode = 'dense' | 'hybrid' | 'rerank';

export function RagLab() {
  const [query, setQuery] = useState(RAG_SAMPLE_QUERIES[0]);
  const [chunkSize, setChunkSize] = useState(42);
  const [topK, setTopK] = useState(4);
  const [mode, setMode] = useState<Mode>('rerank');

  const chunks = useMemo(
    () => chunkDocuments(RAG_DOCS, chunkSize, Math.round(chunkSize / 4)),
    [chunkSize],
  );
  const results = useMemo(
    () =>
      retrieveChunks(query, chunks, {
        topK,
        hybrid: mode !== 'dense',
        rerank: mode === 'rerank',
      }),
    [query, chunks, topK, mode],
  );
  const answer = useMemo(() => buildExtractiveAnswer(query, results), [query, results]);

  return (
    <div className="ml-lab-shell">
      <div className="ml-lab-head">
        <div>
          <div className="ml-kicker">Lab 03 · Retrieval-augmented generation</div>
          <h2 className="ml-h3" style={{ marginTop: '0.25rem' }}>
            RAG Workbench
          </h2>
        </div>
        <span className="ml-chip ml-chip-teal">
          {RAG_DOCS.length} docs → {chunks.length} chunks
        </span>
      </div>

      <div className="ml-lab-body">
        <div className="ml-lab-controls">
          <div className="ml-control-group">
            <label htmlFor="rag-query-input" className="ml-control-head">
              <span>Query</span>
              <FileSearch className="h-3.5 w-3.5" aria-hidden="true" />
            </label>
            <input
              id="rag-query-input"
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="ml-input"
            />
            <div className="ml-stack ml-gap-xs" style={{ marginTop: '0.5rem' }}>
              {RAG_SAMPLE_QUERIES.map((sample) => (
                <button
                  key={sample}
                  type="button"
                  className={cn('ml-tab', query === sample && 'is-active')}
                  style={{ textAlign: 'left', whiteSpace: 'normal' }}
                  onClick={() => setQuery(sample)}
                >
                  {sample}
                </button>
              ))}
            </div>
          </div>

          <div className="ml-control-group">
            <div className="ml-control-head">
              <span>Retrieval mode</span>
              <strong>{mode}</strong>
            </div>
            <div className="ml-stack ml-gap-xs" role="group" aria-label="Retrieval mode">
              {(
                [
                  ['dense', 'Dense vectors only'],
                  ['hybrid', 'Hybrid · dense + keyword'],
                  ['rerank', 'Hybrid + rerank boost'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={cn('ml-tab', mode === id && 'is-active')}
                  style={{ textAlign: 'left' }}
                  aria-pressed={mode === id}
                  onClick={() => setMode(id)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="ml-control-group">
            <div className="ml-control-head">
              <span>Chunk size</span>
              <strong>{chunkSize} words</strong>
            </div>
            <div className="ml-tab-row" role="group" aria-label="Chunk size">
              {[24, 42, 64].map((size) => (
                <button
                  key={size}
                  type="button"
                  className={cn('ml-tab', chunkSize === size && 'is-active')}
                  aria-pressed={chunkSize === size}
                  onClick={() => setChunkSize(size)}
                >
                  {size}
                </button>
              ))}
            </div>
            <label htmlFor="rag-topk" className="ml-control-head" style={{ marginTop: '0.65rem' }}>
              <span>Top-k chunks</span>
              <strong>{topK}</strong>
            </label>
            <input
              id="rag-topk"
              type="range"
              min={1}
              max={6}
              step={1}
              value={topK}
              onChange={(event) => setTopK(Number(event.target.value))}
              className="ml-range"
            />
          </div>

          <p className="ml-feedback">
            Tokens in context: <strong>{answer.tokensEstimate}</strong>. Chunking and top-k
            control the trade-off between recall and context cost. All retrieval runs
            locally with deterministic hashed embeddings and keyword overlap — no network
            calls.
          </p>
        </div>

        <div className="ml-lab-stage ml-stack ml-gap-md">
          <div
            className={cn('ml-feedback', answer.grounded ? 'is-ok' : 'is-bad')}
            aria-live="polite"
            data-testid="rag-answer"
          >
            <div className="ml-row ml-between ml-gap-sm" style={{ marginBottom: '0.4rem' }}>
              <strong>Extractive grounded draft</strong>
              <span className="ml-chip">{answer.tokensEstimate} context tokens</span>
            </div>
            {answer.grounded && answer.snippets.length > 0 ? (
              <>
                {answer.snippets.map((snippet) => (
                  <p key={snippet.chunkId} style={{ marginTop: '0.35rem' }}>
                    “{snippet.text}”{' '}
                    <span className="ml-font-mono" style={{ fontSize: '0.72rem' }}>
                      [{snippet.sourceTitle} · {snippet.chunkId}]
                    </span>
                  </p>
                ))}
                <p className="ml-body" style={{ fontSize: '0.72rem', marginTop: '0.45rem' }}>
                  Preview only: a production generator would compose prose from these cited
                  chunks and be evaluated for faithfulness. Inspect the passages below to
                  verify the citation actually supports the claim.
                </p>
              </>
            ) : (
              <p>
                No sufficiently relevant passage found. A grounded assistant should abstain
                or ask a clarifying question instead of answering from parametric memory.
              </p>
            )}
          </div>

          <div className="ml-stack ml-gap-sm">
            <div className="ml-row ml-between">
              <span className="ml-mono-label">Ranked chunks</span>
              <span className="ml-mono-label">score = semantic + keyword + rerank</span>
            </div>
            {results.map((result, index) => (
              <div
                key={result.id}
                className="ml-card-flat"
                style={{ padding: '0.75rem 0.85rem' }}
                data-testid={`rag-result-${index}`}
              >
                <div className="ml-row ml-between ml-wrap ml-gap-sm">
                  <span className="ml-row ml-gap-sm">
                    <span className="ml-chip">#{index + 1}</span>
                    <strong style={{ fontSize: '0.86rem' }}>{result.title}</strong>
                  </span>
                  <span className="ml-row ml-gap-xs">
                    <span className="ml-chip ml-chip-teal">semantic {result.semantic.toFixed(2)}</span>
                    <span className="ml-chip ml-chip-violet">keyword {result.keyword.toFixed(2)}</span>
                    <span className="ml-chip ml-chip-accent">score {result.score.toFixed(2)}</span>
                  </span>
                </div>
                <div className="ml-meter" style={{ marginTop: '0.5rem', height: '6px' }} aria-hidden="true">
                  <span style={{ width: `${Math.min(100, result.score * 100)}%` }} />
                </div>
                <p className="ml-body" style={{ fontSize: '0.78rem', marginTop: '0.5rem' }}>
                  <span className="ml-font-mono ml-muted">[{result.id}]</span> {result.text}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
