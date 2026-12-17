'use client';

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type FormEvent } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  Bot,
  ExternalLink,
  KeyRound,
  Loader2,
  RotateCcw,
  Send,
  Sparkles,
} from 'lucide-react';
import { domains, type DomainKey } from '@/data/domains';
import { topics } from '@/data/topics';
import {
  DEFAULT_TUTOR_SETTINGS,
  getTutorSnapshot,
  parseTutorSettings,
  saveTutorSettings,
  subscribeTutor,
  type TutorSettings,
} from '@/lib/tutor';
import {
  buildTutorChatRequest,
  buildTutorRequestMessages,
  describeTutorFetchError,
  describeTutorHttpError,
  extractTutorReply,
  validateTutorMessage,
} from '@/lib/tutor-chat';
import type { GuidedReply } from '@/lib/guided-tutor';
import { GuidedReplyView } from './GuidedReplyView';

interface ChatEntry {
  id: number;
  role: 'user' | 'assistant';
  content: string;
  reply?: GuidedReply;
}

const QUICK_PROMPTS = [
  'Explain this simply',
  'Give me a hint',
  'Quiz me on this',
  'Real-world example',
  'Common pitfalls',
  'What should I learn next?',
] as const;

function domainName(key: DomainKey | string): string {
  return domains.find((domain) => domain.domainKey === key)?.name ?? key;
}

export function TutorClient({ initialTopic }: { initialTopic?: string }) {
  const raw = useSyncExternalStore(subscribeTutor, getTutorSnapshot, () => '');
  const settings = useMemo(() => parseTutorSettings(raw), [raw]);
  const hasKey = settings.apiKey.trim().length > 0;

  const activeTopics = useMemo(() => topics.filter((item) => item.status === 'active'), []);
  const [topicSlug, setTopicSlug] = useState(
    topics.find((item) => item.slug === initialTopic)?.slug ?? activeTopics[0]?.slug ?? '',
  );
  const topic = topics.find((item) => item.slug === topicSlug);
  const [mode, setMode] = useState<'guided' | 'provider'>('guided');
  const [messages, setMessages] = useState<ChatEntry[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState('');
  const [showKeyPanel, setShowKeyPanel] = useState(false);
  const [draftBase, setDraftBase] = useState(settings.baseUrl);
  const [draftModel, setDraftModel] = useState(settings.model);
  const [draftKey, setDraftKey] = useState('');
  const [keyError, setKeyError] = useState<string | null>(null);
  const nextIdRef = useRef(1);
  const logRef = useRef<HTMLDivElement | null>(null);
  const requestIdRef = useRef(0);
  const effectiveMode = mode === 'provider' && hasKey ? 'provider' : 'guided';

  useEffect(() => {
    setDraftBase(settings.baseUrl);
    setDraftModel(settings.model);
  }, [settings.baseUrl, settings.model]);

  useEffect(() => {
    const element = logRef.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [messages, loading]);

  useEffect(() => {
    return () => {
      requestIdRef.current += 1;
    };
  }, []);

  const quickPrompts = useMemo(() => {
    const shortName = topic?.name.replace(/\s*\([^)]*\)/g, '').trim();
    return shortName
      ? [
          `Explain ${shortName} simply`,
          'Give me a hint',
          `Quiz me on ${shortName}`,
          'Real-world example',
          'Common pitfalls',
          'What should I learn next?',
        ]
      : [...QUICK_PROMPTS];
  }, [topic]);

  const resetConversation = () => {
    requestIdRef.current += 1;
    setMessages([]);
    setError(null);
    setLoading(false);
    setStatusMessage('Conversation cleared.');
  };

  const send = async (rawText: string) => {
    const validation = validateTutorMessage(rawText);
    if (!validation.ok) {
      if (rawText.trim().length > 0) setError(validation.error);
      return;
    }
    if (loading) return;
    const text = validation.content;
    const userEntry: ChatEntry = { id: nextIdRef.current++, role: 'user', content: text };
    setMessages((previous) => [...previous, userEntry]);
    setInput('');
    setError(null);
    setLoading(true);
    setStatusMessage('Guided Tutor is thinking…');
    const requestId = ++requestIdRef.current;

    try {
      if (effectiveMode === 'provider') {
        const systemPrompt = [
          'You are the CSCosmos AI Tutor, a concise, Socratic computer science tutor.',
          topic ? `Current topic: ${topic.name} (${domainName(topic.domain)}, ${topic.difficulty}).` : '',
          'Give a mental model first, then a concrete example. Stay under 220 words and never invent citations.',
        ]
          .filter(Boolean)
          .join('\n');
        const history = messages
          .slice(-10)
          .map((entry) => ({ role: entry.role, content: entry.content }));
        const apiMessages = buildTutorRequestMessages({
          systemPrompt,
          history,
          userMessage: text,
        });
        const request = buildTutorChatRequest(settings, apiMessages);
        const response = await fetch(request.endpoint, {
          method: 'POST',
          headers: request.headers,
          body: JSON.stringify(request.body),
        });
        if (!response.ok) throw new Error(describeTutorHttpError(response.status));
        const payload: unknown = await response.json();
        const reply = extractTutorReply(payload);
        if (!reply) throw new Error('The provider returned an empty answer.');
        if (requestIdRef.current !== requestId) return;
        setMessages((previous) => [
          ...previous,
          { id: nextIdRef.current++, role: 'assistant', content: reply },
        ]);
        setStatusMessage('Tutor replied.');
      } else {
        const response = await fetch('/api/tutor/guided', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: text, topicSlug, pathname: '/tutor' }),
        });
        const payload = (await response.json()) as GuidedReply | { error?: string };
        if (!response.ok || !('heading' in payload)) {
          throw new Error('error' in payload && payload.error ? payload.error : 'Guided Tutor could not answer that.');
        }
        if (requestIdRef.current !== requestId) return;
        setMessages((previous) => [
          ...previous,
          { id: nextIdRef.current++, role: 'assistant', content: payload.answer, reply: payload },
        ]);
        setStatusMessage('Guided Tutor replied.');
      }
    } catch (requestError) {
      if (requestIdRef.current !== requestId) return;
      setError(describeTutorFetchError(requestError));
      setStatusMessage('');
    } finally {
      if (requestIdRef.current === requestId) setLoading(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void send(input);
  };

  const saveProvider = () => {
    const effectiveKey = (draftKey || settings.apiKey).trim();
    if (!effectiveKey) {
      setKeyError('Enter an API key to connect a provider.');
      return;
    }
    const next: TutorSettings = {
      baseUrl: draftBase.trim() || DEFAULT_TUTOR_SETTINGS.baseUrl,
      model: draftModel.trim() || DEFAULT_TUTOR_SETTINGS.model,
      apiKey: effectiveKey,
    };
    saveTutorSettings(next);
    setKeyError(null);
    setDraftKey('');
    setMode('provider');
    setStatusMessage('Provider key saved for this browser session.');
  };

  const clearProvider = () => {
    saveTutorSettings({ ...DEFAULT_TUTOR_SETTINGS });
    setDraftKey('');
    setMode('guided');
    setKeyError(null);
    setStatusMessage('Provider cleared. Guided mode active.');
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
      <section aria-label="Guided tutor workspace" className="csc-glass-strong overflow-hidden rounded-[28px]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--csc-line)] px-4 py-3.5 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--csc-accent-2)] text-[var(--csc-accent-ink)]">
              <Bot className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-extrabold text-[var(--csc-ink)]">
                {topic ? topic.name : 'CSCosmos Guided Tutor'}
              </p>
              <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--csc-muted)]">
                {effectiveMode === 'guided' ? 'Guided mode · no key needed' : `Provider · ${settings.model}`}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-full border border-[var(--csc-line)] p-0.5" role="group" aria-label="Tutor mode">
              <button
                type="button"
                onClick={() => setMode('guided')}
                aria-pressed={effectiveMode === 'guided'}
                className={`rounded-full px-2.5 py-1 text-[10px] font-bold transition-colors ${
                  effectiveMode === 'guided'
                    ? 'bg-[var(--csc-accent-2)] text-[var(--csc-accent-ink)]'
                    : 'text-[var(--csc-muted)] hover:text-[var(--csc-ink)]'
                }`}
              >
                Guided
              </button>
              <button
                type="button"
                onClick={() => {
                  if (hasKey) setMode('provider');
                  else {
                    setShowKeyPanel(true);
                    setMode('guided');
                  }
                }}
                aria-pressed={effectiveMode === 'provider'}
                className={`rounded-full px-2.5 py-1 text-[10px] font-bold transition-colors ${
                  effectiveMode === 'provider'
                    ? 'bg-[var(--csc-accent-2)] text-[var(--csc-accent-ink)]'
                    : 'text-[var(--csc-muted)] hover:text-[var(--csc-ink)]'
                }`}
              >
                My model
              </button>
            </div>
            <button
              type="button"
              onClick={resetConversation}
              disabled={messages.length === 0 && !loading && !error}
              className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-bold text-[var(--csc-muted)] transition-colors hover:text-[var(--csc-ink)] disabled:opacity-40"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              Reset
            </button>
          </div>
        </div>

        <div
          ref={logRef}
          role="log"
          aria-label="Tutor conversation"
          aria-live="polite"
          className="max-h-[62vh] min-h-[420px] space-y-4 overflow-y-auto px-4 py-5 sm:px-5"
        >
          {messages.length === 0 && !loading && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-[var(--csc-line)] bg-[color-mix(in_srgb,var(--csc-bg)_42%,transparent)] p-4">
                <p className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[var(--csc-ink)]">
                  <Sparkles className="h-3.5 w-3.5 text-[var(--csc-accent-2)]" aria-hidden="true" />
                  Grounded in the CSCosmos catalog
                </p>
                <p className="mt-2 text-xs leading-relaxed text-[var(--csc-muted)]">
                  Guided mode works instantly — no account and no API key. It retrieves from curated
                  revision notes, interview deep dives, and the module catalog, then answers with
                  key points, live links, and a mini check when you ask for a quiz.
                </p>
              </div>
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--csc-muted)]">
                  Try a prompt
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {quickPrompts.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => void send(prompt)}
                      disabled={loading}
                      className="rounded-full border border-[var(--csc-line)] bg-[color-mix(in_srgb,var(--csc-surface-solid)_34%,transparent)] px-3 py-1.5 text-left text-[11px] font-semibold text-[var(--csc-ink)] transition-colors hover:border-[var(--csc-line-strong)] disabled:opacity-40"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {messages.map((entry) => (
            <div
              key={entry.id}
              className={`flex ${entry.role === 'user' ? 'justify-end' : 'justify-start gap-2.5'}`}
            >
              {entry.role === 'assistant' && (
                <span
                  aria-hidden="true"
                  className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[var(--csc-line)] bg-[var(--csc-surface-2)] text-[var(--csc-accent-2)]"
                >
                  <Bot className="h-3.5 w-3.5" />
                </span>
              )}
              <div
                className={`min-w-0 max-w-[90%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  entry.role === 'user'
                    ? 'rounded-br-md bg-[var(--csc-accent-2)] font-semibold text-[var(--csc-accent-ink)]'
                    : 'flex-1 rounded-bl-md border border-[var(--csc-line)] bg-[color-mix(in_srgb,var(--csc-surface-solid)_32%,transparent)] text-[var(--csc-ink)]'
                }`}
              >
                <span className="sr-only">{entry.role === 'user' ? 'You said: ' : 'Tutor said: '}</span>
                {entry.reply ? (
                  <GuidedReplyView
                    reply={entry.reply}
                    onFollowUp={(prompt) => void send(prompt)}
                    disabled={loading}
                  />
                ) : (
                  <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{entry.content}</p>
                )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex items-start gap-2.5" aria-hidden="true">
              <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[var(--csc-line)] bg-[var(--csc-surface-2)] text-[var(--csc-accent-2)]">
                <Bot className="h-3.5 w-3.5" />
              </span>
              <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-md border border-[var(--csc-line)] bg-[var(--csc-surface-2)] px-3.5 py-2.5 text-xs text-[var(--csc-muted)]">
                <Loader2 className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none" />
                Gathering the mental model…
              </div>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-[color-mix(in_srgb,#ef4444_45%,var(--csc-line))] bg-[color-mix(in_srgb,#ef4444_8%,transparent)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--csc-ink)]"
            >
              {error}
            </div>
          )}
        </div>

        <div role="status" aria-live="polite" className="sr-only">
          {statusMessage}
        </div>

        <form onSubmit={handleSubmit} className="border-t border-[var(--csc-line)] px-4 py-3.5 sm:px-5">
          <label htmlFor="tutor-question" className="sr-only">
            Ask the tutor
          </label>
          <div className="flex items-end gap-2">
            <textarea
              id="tutor-question"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  void send(input);
                }
              }}
              rows={2}
              placeholder="Ask for a mental model, a hint, pitfalls, or a quiz…"
              className="block max-h-32 min-h-[48px] min-w-0 flex-1 resize-none rounded-2xl border border-[var(--csc-line-strong)] bg-[color-mix(in_srgb,var(--csc-bg)_55%,transparent)] px-3.5 py-2.5 text-sm leading-relaxed text-[var(--csc-ink)] placeholder:text-[var(--csc-muted)] focus:border-[color-mix(in_srgb,var(--csc-accent-2)_60%,var(--csc-line))] focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send question"
              className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--csc-accent-2)] text-[var(--csc-accent-ink)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <p className="mt-2 text-[10px] text-[var(--csc-muted)]">
            Enter to send · Shift+Enter for a new line · Guided answers stay on this device and are
            grounded in the catalog.
          </p>
        </form>
      </section>

      <aside className="space-y-4">
        <section className="csc-surface rounded-2xl p-4">
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--csc-muted)]">
            Topic context
          </p>
          <label htmlFor="tutor-topic" className="sr-only">
            Topic context
          </label>
          <select
            id="tutor-topic"
            value={topicSlug}
            onChange={(event) => setTopicSlug(event.target.value)}
            className="mt-2 h-10 w-full rounded-xl border border-[var(--csc-line-strong)] bg-[color-mix(in_srgb,var(--csc-bg)_55%,transparent)] px-3 text-xs font-semibold text-[var(--csc-ink)] focus:outline-none"
          >
            {activeTopics.map((item) => (
              <option key={item.slug} value={item.slug}>
                {item.name}
              </option>
            ))}
          </select>
          {topic && (
            <div className="mt-3 space-y-2 text-xs text-[var(--csc-muted)]">
              <p>
                {domainName(topic.domain)} · {topic.difficulty} · {topic.estimatedMinutes} min
              </p>
              <p className="leading-relaxed">{topic.shortDescription}</p>
              <Link
                href={topic.canonicalPath}
                className="inline-flex items-center gap-1.5 font-bold text-[var(--csc-ink)] transition-colors hover:text-[var(--csc-accent-2)]"
              >
                Open live module
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          )}
        </section>

        <section className="csc-surface rounded-2xl p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--csc-muted)]">
              <KeyRound className="h-3 w-3" aria-hidden="true" />
              Own model (optional)
            </p>
            <button
              type="button"
              onClick={() => setShowKeyPanel((value) => !value)}
              className="text-[10px] font-bold text-[var(--csc-accent-2)] hover:underline"
            >
              {showKeyPanel ? 'Close' : hasKey ? 'Edit' : 'Connect'}
            </button>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[var(--csc-muted)]">
            {hasKey
              ? `Provider key saved for this session (${settings.model}). Switch to “My model” above for open-ended answers.`
              : 'Guided mode is always free. Optionally connect any OpenAI-compatible endpoint for open-ended model answers; the key stays in this browser session.'}
          </p>
          {showKeyPanel && (
            <div className="mt-3 space-y-2.5 border-t border-[var(--csc-line)] pt-3">
              <div>
                <label htmlFor="tutor-base" className="font-mono text-[9px] uppercase tracking-[0.12em] text-[var(--csc-muted)]">
                  Base URL
                </label>
                <input
                  id="tutor-base"
                  value={draftBase}
                  onChange={(event) => setDraftBase(event.target.value)}
                  className="mt-1 h-9 w-full rounded-xl border border-[var(--csc-line-strong)] bg-[color-mix(in_srgb,var(--csc-bg)_55%,transparent)] px-2.5 font-mono text-[11px] text-[var(--csc-ink)] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="tutor-model" className="font-mono text-[9px] uppercase tracking-[0.12em] text-[var(--csc-muted)]">
                  Model
                </label>
                <input
                  id="tutor-model"
                  value={draftModel}
                  onChange={(event) => setDraftModel(event.target.value)}
                  className="mt-1 h-9 w-full rounded-xl border border-[var(--csc-line-strong)] bg-[color-mix(in_srgb,var(--csc-bg)_55%,transparent)] px-2.5 font-mono text-[11px] text-[var(--csc-ink)] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="tutor-key" className="font-mono text-[9px] uppercase tracking-[0.12em] text-[var(--csc-muted)]">
                  API key
                </label>
                <input
                  id="tutor-key"
                  type="password"
                  value={draftKey}
                  onChange={(event) => setDraftKey(event.target.value)}
                  placeholder={hasKey ? 'Leave blank to keep current key' : 'sk-...'}
                  autoComplete="off"
                  className="mt-1 h-9 w-full rounded-xl border border-[var(--csc-line-strong)] bg-[color-mix(in_srgb,var(--csc-bg)_55%,transparent)] px-2.5 font-mono text-[11px] text-[var(--csc-ink)] focus:outline-none"
                />
              </div>
              {keyError && <p className="text-[10px] text-red-500">{keyError}</p>}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={saveProvider}
                  className="csc-btn csc-btn-primary h-8 min-h-0 px-3 text-[11px]"
                >
                  Save key
                </button>
                {hasKey && (
                  <button
                    type="button"
                    onClick={clearProvider}
                    className="text-[10px] font-bold text-[var(--csc-muted)] hover:text-[var(--csc-ink)]"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
          )}
        </section>

        <section className="csc-surface rounded-2xl p-4">
          <p className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--csc-muted)]">
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
            More ways to learn
          </p>
          <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-2 text-xs font-bold">
            <Link href="/calibrate" className="text-[var(--csc-accent-2)] hover:underline">
              Calibrate level
            </Link>
            <Link href="/atlas" className="text-[var(--csc-accent-2)] hover:underline">
              Skill Atlas
            </Link>
            <Link href="/arena" className="text-[var(--csc-ink)] hover:text-[var(--csc-accent-2)]">
              Arena
            </Link>
          </div>
        </section>
      </aside>
    </div>
  );
}
