"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bot,
  Check,
  ExternalLink,
  Loader2,
  Send,
  Settings2,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import {
  DEFAULT_TUTOR_SETTINGS,
  getTutorSnapshot,
  parseTutorSettings,
  saveTutorSettings,
  subscribeTutor,
  type TutorSettings,
} from "@/lib/tutor";
import {
  buildTutorSystemPrompt,
  getTutorPageContext,
  getTutorQuickPrompts,
} from "@/lib/tutor-context";
import {
  MAX_TUTOR_MESSAGE_CHARS,
  buildTutorChatRequest,
  buildTutorRequestMessages,
  describeTutorFetchError,
  describeTutorHttpError,
  extractTutorReply,
  resolveTutorChatEndpoint,
  validateTutorMessage,
  type TutorChatMessage,
} from "@/lib/tutor-chat";
import { cn } from "@/lib/utils";
import type { GuidedReply } from "@/lib/guided-tutor";
import { GuidedReplyView } from "@/components/learning/GuidedReplyView";

const REQUEST_TIMEOUT_MS = 45000;
const EMPTY_TUTOR_SNAPSHOT = () => "";

interface DockMessage extends TutorChatMessage {
  reply?: GuidedReply;
}

const fieldClass =
  "mt-1.5 h-9 w-full rounded-lg border border-border bg-background px-2.5 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

interface ProviderSettingsFormProps {
  initial: TutorSettings;
  keyRequired: boolean;
  submitLabel: string;
  error: string | null;
  onSubmit: (next: TutorSettings) => void;
  onCancel?: () => void;
}

function ProviderSettingsForm({
  initial,
  keyRequired,
  submitLabel,
  error,
  onSubmit,
  onCancel,
}: ProviderSettingsFormProps) {
  const fieldId = useId();
  const [baseUrl, setBaseUrl] = useState(
    initial.baseUrl || DEFAULT_TUTOR_SETTINGS.baseUrl,
  );
  const [model, setModel] = useState(
    initial.model || DEFAULT_TUTOR_SETTINGS.model,
  );
  const [apiKey, setApiKey] = useState("");

  const baseId = `${fieldId}-base`;
  const modelId = `${fieldId}-model`;
  const keyId = `${fieldId}-key`;
  const errorId = `${fieldId}-error`;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit({
      baseUrl: baseUrl.trim() || DEFAULT_TUTOR_SETTINGS.baseUrl,
      model: model.trim() || DEFAULT_TUTOR_SETTINGS.model,
      apiKey: apiKey.trim(),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3" noValidate>
      <div>
        <label
          htmlFor={baseId}
          className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground"
        >
          Base URL
        </label>
        <input
          id={baseId}
          type="url"
          inputMode="url"
          value={baseUrl}
          onChange={(event) => setBaseUrl(event.target.value)}
          placeholder={DEFAULT_TUTOR_SETTINGS.baseUrl}
          autoComplete="off"
          spellCheck={false}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={cn(fieldClass, "font-mono text-[11px]")}
        />
      </div>

      <div>
        <label
          htmlFor={modelId}
          className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground"
        >
          Model
        </label>
        <input
          id={modelId}
          type="text"
          value={model}
          onChange={(event) => setModel(event.target.value)}
          placeholder={DEFAULT_TUTOR_SETTINGS.model}
          autoComplete="off"
          spellCheck={false}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={cn(fieldClass, "font-mono text-[11px]")}
        />
      </div>

      <div>
        <label
          htmlFor={keyId}
          className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground"
        >
          API key
        </label>
        <input
          id={keyId}
          type="password"
          value={apiKey}
          onChange={(event) => setApiKey(event.target.value)}
          placeholder={
            keyRequired ? "sk-..." : "Leave blank to keep current key"
          }
          autoComplete="off"
          spellCheck={false}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={cn(fieldClass, "font-mono text-[11px]")}
        />
      </div>

      {error && (
        <p
          id={errorId}
          role="alert"
          className="rounded-lg border border-red-500/40 bg-red-500/10 px-2.5 py-2 text-xs leading-relaxed text-red-700 dark:text-red-300"
        >
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2 pt-0.5">
        <button
          type="submit"
          disabled={keyRequired && !apiKey.trim()}
          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-foreground px-3.5 text-xs font-semibold text-background transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
          {submitLabel}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex h-9 items-center justify-center rounded-lg border border-border bg-background px-3 text-xs font-medium text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Back to chat
          </button>
        )}
      </div>
    </form>
  );
}

export function TutorDock() {
  const pathname = usePathname();
  const rawSettings = useSyncExternalStore(
    subscribeTutor,
    getTutorSnapshot,
    EMPTY_TUTOR_SNAPSHOT,
  );
  const settings = useMemo(() => parseTutorSettings(rawSettings), [rawSettings]);
  const hasKey = settings.apiKey.trim().length > 0;

  const [mounted, setMounted] = useState(false);
  const [queryEmbed, setQueryEmbed] = useState(false);
  const [open, setOpen] = useState(false);
  const [pageHeading, setPageHeading] = useState("");
  const [messages, setMessages] = useState<DockMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const sendingRef = useRef(false);
  const requestIdRef = useRef(0);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);
  const wasOpenRef = useRef(false);

  const dialogTitleId = useId();
  const panelId = useId();
  const inputId = useId();

  const isEmbedPath =
    pathname === "/embed" || (pathname?.startsWith("/embed/") ?? false);
  const isTutorPath =
    pathname === "/tutor" || (pathname?.startsWith("/tutor/") ?? false);

  useEffect(() => {
    setMounted(true);
    try {
      const params = new URLSearchParams(window.location.search);
      setQueryEmbed(
        params.get("embed") === "1" ||
          document.documentElement.dataset.embed === "true",
      );
    } catch {
      setQueryEmbed(false);
    }
  }, []);

  // Read the page's heading after mount as a fallback for unknown routes.
  useEffect(() => {
    if (!mounted) return;
    const readHeading = () => {
      try {
        const element = document.querySelector<HTMLElement>("main h1");
        const text = element?.textContent?.replace(/\s+/g, " ").trim() ?? "";
        setPageHeading(text.length > 120 ? text.slice(0, 120) : text);
      } catch {
        setPageHeading("");
      }
    };
    readHeading();
    const timer = window.setTimeout(readHeading, 350);
    return () => window.clearTimeout(timer);
  }, [pathname, mounted, open]);

  const context = useMemo(
    () => getTutorPageContext(pathname, pageHeading || undefined),
    [pathname, pageHeading],
  );
  const systemPrompt = useMemo(() => buildTutorSystemPrompt(context), [context]);
  const quickPrompts = useMemo(() => getTutorQuickPrompts(context), [context]);

  const closeTutor = useCallback(() => {
    setOpen(false);
  }, []);

  const openTutor = useCallback(() => {
    setShowSettings(false);
    setFormError(null);
    setStatusMessage("");
    setOpen(true);
  }, []);

  // Trap body scroll while open, and restore focus to the trigger on close.
  useEffect(() => {
    if (!open) {
      if (wasOpenRef.current) {
        wasOpenRef.current = false;
        const trigger = triggerRef.current;
        if (trigger) {
          trigger.focus();
        } else {
          const target = previouslyFocusedRef.current;
          if (target && document.contains(target)) target.focus();
        }
      }
      return;
    }

    wasOpenRef.current = true;
    previouslyFocusedRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  // Move focus into the dialog when it opens or its mode changes.
  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => {
      if (showSettings) {
        const field = dialogRef.current?.querySelector<HTMLElement>(
          "input:not([disabled]), textarea:not([disabled])",
        );
        (field ?? dialogRef.current)?.focus();
        return;
      }
      textareaRef.current?.focus();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [open, showSettings]);

  // Close on Escape without interfering with the global search modal or Ctrl+K.
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      if (document.querySelector('[aria-labelledby="global-search-title"]')) {
        return;
      }
      closeTutor();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, closeTutor]);

  useEffect(() => {
    return () => {
      requestIdRef.current += 1;
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const element = scrollRef.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [messages, loading, open, hasKey, showSettings]);

  const resetConversation = useCallback(() => {
    requestIdRef.current += 1;
    sendingRef.current = false;
    abortRef.current?.abort();
    abortRef.current = null;
    setMessages([]);
    setError(null);
    setLoading(false);
    setStatusMessage("Conversation cleared.");
  }, []);

  const sendMessage = useCallback(
    async (rawText: string) => {
      const validation = validateTutorMessage(rawText);
      if (!validation.ok) {
        if (rawText.trim().length > 0) setError(validation.error);
        return;
      }
      if (loading || sendingRef.current) return;

      const text = validation.content;
      setError(null);
      setInput("");
      setStatusMessage(hasKey ? "Tutor is thinking…" : "Guided tutor is thinking…");
      setMessages((previous) => [...previous, { role: "user", content: text }]);
      setLoading(true);
      sendingRef.current = true;
      const requestId = ++requestIdRef.current;

      if (!hasKey) {
        try {
          const response = await fetch("/api/tutor/guided", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              message: text,
              pathname,
              fallbackTitle: pageHeading || undefined,
            }),
          });
          const payload = (await response.json()) as GuidedReply | { error?: string };
          if (!response.ok || !("heading" in payload)) {
            throw new Error(
              "error" in payload && payload.error
                ? payload.error
                : "Guided Tutor could not answer that right now.",
            );
          }
          if (requestIdRef.current !== requestId) return;
          setMessages((previous) => [
            ...previous,
            { role: "assistant", content: payload.answer, reply: payload },
          ]);
          setStatusMessage("Tutor replied.");
        } catch (requestError) {
          if (requestIdRef.current !== requestId) return;
          setError(
            requestError instanceof Error
              ? requestError.message
              : "Guided Tutor could not answer that right now.",
          );
          setStatusMessage("");
        } finally {
          if (requestIdRef.current === requestId) {
            sendingRef.current = false;
            setLoading(false);
          }
        }
        return;
      }

      let request: ReturnType<typeof buildTutorChatRequest>;
      try {
        const apiMessages = buildTutorRequestMessages({
          systemPrompt,
          history: messages.map((message) => ({
            role: message.role,
            content: message.content,
          })),
          userMessage: text,
        });
        request = buildTutorChatRequest(settings, apiMessages);
      } catch (requestError) {
        setError(describeTutorFetchError(requestError));
        setStatusMessage("");
        setLoading(false);
        sendingRef.current = false;
        return;
      }

      const controller = new AbortController();
      abortRef.current = controller;
      let timedOut = false;
      const timeoutId = window.setTimeout(() => {
        timedOut = true;
        controller.abort();
      }, REQUEST_TIMEOUT_MS);

      try {
        const response = await fetch(request.endpoint, {
          method: "POST",
          headers: request.headers,
          body: JSON.stringify(request.body),
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(describeTutorHttpError(response.status));
        }

        let payload: unknown;
        try {
          payload = await response.json();
        } catch {
          throw new Error(
            "The provider returned an unreadable response. Check that the base URL points to an OpenAI-compatible API.",
          );
        }

        const reply = extractTutorReply(payload);
        if (!reply) {
          throw new Error(
            "The provider returned an empty answer. Try rephrasing your question.",
          );
        }

        if (requestIdRef.current !== requestId) return;
        setMessages((previous) => [
          ...previous,
          { role: "assistant", content: reply },
        ]);
        setStatusMessage("Tutor replied.");
      } catch (requestError) {
        if (requestIdRef.current !== requestId) return;
        if (timedOut) {
          setError(
            "The provider took too long to respond. Check your connection and try again.",
          );
          setStatusMessage("Tutor request timed out.");
        } else if (controller.signal.aborted) {
          // Cancelled deliberately (for example, conversation cleared).
        } else {
          setError(describeTutorFetchError(requestError));
          setStatusMessage("");
        }
      } finally {
        window.clearTimeout(timeoutId);
        if (requestIdRef.current === requestId) {
          abortRef.current = null;
          sendingRef.current = false;
          setLoading(false);
        }
      }
    },
    [hasKey, loading, messages, settings, systemPrompt, pathname, pageHeading],
  );

  const handleSaveSettings = useCallback(
    (next: TutorSettings) => {
      const effectiveKey = (next.apiKey || settings.apiKey).trim();
      if (!effectiveKey) {
        setFormError("Enter your API key to enable the tutor.");
        return;
      }
      const nextSettings: TutorSettings = {
        baseUrl: next.baseUrl.trim() || DEFAULT_TUTOR_SETTINGS.baseUrl,
        model: next.model.trim() || DEFAULT_TUTOR_SETTINGS.model,
        apiKey: effectiveKey,
      };
      try {
        resolveTutorChatEndpoint(nextSettings.baseUrl);
      } catch (validationError) {
        setFormError(
          validationError instanceof Error
            ? validationError.message
            : "Enter a valid http(s) base URL.",
        );
        return;
      }
      saveTutorSettings(nextSettings);
      setFormError(null);
      setShowSettings(false);
      setStatusMessage("Tutor settings saved.");
    },
    [settings.apiKey],
  );

  const handleClearSettings = useCallback(() => {
    saveTutorSettings({ ...DEFAULT_TUTOR_SETTINGS });
    resetConversation();
    setShowSettings(false);
    setFormError(null);
    setStatusMessage("Tutor settings cleared.");
  }, [resetConversation]);

  const handleInputKeyDown = (
    event: ReactKeyboardEvent<HTMLTextAreaElement>,
  ) => {
    if (event.key !== "Enter" || event.shiftKey) return;
    if (event.nativeEvent.isComposing) return;
    event.preventDefault();
    void sendMessage(input);
  };

  const handleFormSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void sendMessage(input);
  };

  const handleDialogKeyDown = (
    event: ReactKeyboardEvent<HTMLDivElement>,
  ) => {
    if (event.key !== "Tab") return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    const focusable = Array.from(
      dialog.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ),
    ).filter((element) => element.getClientRects().length > 0);

    if (focusable.length === 0) {
      event.preventDefault();
      dialog.focus();
      return;
    }

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey) {
      if (
        document.activeElement === first ||
        !dialog.contains(document.activeElement)
      ) {
        event.preventDefault();
        last.focus();
      }
    } else if (
      document.activeElement === last ||
      !dialog.contains(document.activeElement)
    ) {
      event.preventDefault();
      first.focus();
    }
  };

  if (!mounted || queryEmbed || isEmbedPath || isTutorPath) return null;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={openTutor}
        aria-label="Ask AI Tutor"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        className={cn(
          "fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-[max(1rem,env(safe-area-inset-right))] z-[90] inline-flex h-10 w-10 items-center justify-center gap-1.5 rounded-full border border-[var(--csc-line)] bg-[color-mix(in_srgb,var(--csc-surface)_88%,transparent)] px-0 text-[11px] font-semibold text-[var(--csc-ink)] shadow-[0_16px_36px_-18px_rgba(2,6,23,0.65)] backdrop-blur-xl transition-all duration-300 hover:-translate-y-0.5 hover:border-[color-mix(in_srgb,var(--csc-accent)_45%,var(--csc-line))] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:w-auto sm:px-3.5 print:hidden",
          open && "hidden",
        )}
      >
        <Sparkles className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
        <span className="hidden sm:inline">AI Tutor</span>
      </button>

      {open &&
        createPortal(
          <>
            <div
              aria-hidden="true"
              onClick={closeTutor}
              className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-sm animate-in fade-in-0 duration-200 motion-reduce:animate-none print:hidden"
            />
            <div
              ref={dialogRef}
              id={panelId}
              role="dialog"
              aria-modal="true"
              aria-labelledby={dialogTitleId}
              tabIndex={-1}
              onKeyDown={handleDialogKeyDown}
              className="fixed inset-x-0 bottom-0 z-[110] flex h-[94dvh] flex-col overflow-hidden rounded-t-2xl border border-border bg-background text-foreground shadow-2xl animate-in fade-in-0 slide-in-from-bottom-4 duration-200 motion-reduce:animate-none sm:inset-y-0 sm:left-auto sm:right-0 sm:h-full sm:w-full sm:max-w-md sm:rounded-none sm:border-y-0 sm:border-r-0 sm:border-l sm:slide-in-from-right-4 print:hidden focus:outline-none"
            >
              <div className="flex shrink-0 items-start justify-between gap-2 border-b border-border px-4 pb-3 pt-4 sm:px-5">
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    Cosmos Tutor
                  </p>
                  <h2
                    id={dialogTitleId}
                    title={context.title}
                    className="mt-1 truncate text-sm font-semibold text-foreground"
                  >
                    {context.title}
                  </h2>
                  <p
                    title={context.domain}
                    className="mt-0.5 truncate text-[11px] text-muted-foreground"
                  >
                    {context.domain}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setFormError(null);
                      setShowSettings((value) => !value);
                    }}
                    aria-label={
                      showSettings ? "Back to chat" : "Tutor settings"
                    }
                    aria-pressed={showSettings}
                    title={showSettings ? "Back to chat" : "Model settings (optional)"}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Settings2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <Link
                    href="/tutor"
                    aria-label="Open full-page AI tutor"
                    title="Open full-page AI tutor"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <button
                    type="button"
                    onClick={closeTutor}
                    aria-label="Close AI tutor"
                    title="Close AI tutor"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div
                role="status"
                aria-live="polite"
                className="sr-only"
              >
                {statusMessage}
              </div>

              {showSettings ? (
                <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 py-4 sm:px-5">
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-foreground">
                      Optional model provider
                    </p>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      Guided mode works with no key. Add any OpenAI-compatible endpoint for
                      open-ended model answers; the key stays in this browser session.
                    </p>
                  </div>
                  <div className="mt-4">
                    <ProviderSettingsForm
                      initial={settings}
                      keyRequired={false}
                      submitLabel="Save key & settings"
                      error={formError}
                      onSubmit={handleSaveSettings}
                      onCancel={() => {
                        setShowSettings(false);
                        setFormError(null);
                      }}
                    />
                  </div>
                  <div className="mt-5 space-y-2.5 border-t border-border pt-3">
                    <button
                      type="button"
                      onClick={handleClearSettings}
                      className="inline-flex items-center gap-1.5 rounded text-[11px] font-semibold text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <Trash2 className="h-3 w-3" aria-hidden="true" />
                      Clear key and settings
                    </button>
                    <p className="text-[11px] leading-relaxed text-muted-foreground">
                      {
                        "Key stays in this browser session and calls go directly to your provider"
                      }
                    </p>
                    <div>
                      <Link
                        href="/tutor"
                        className="inline-flex items-center gap-1 rounded text-[11px] font-semibold text-foreground underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        Open full-page tutor
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex min-h-0 flex-1 flex-col">
                  <div
                    ref={scrollRef}
                    role="log"
                    aria-label="Tutor conversation"
                    className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4 sm:px-5"
                  >
                    {messages.length === 0 && !loading && (
                      <div className="space-y-3">
                        <div className="rounded-2xl border border-border bg-muted/30 p-3.5">
                          <p className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                            Ask about this page
                          </p>
                          <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                            {hasKey
                              ? "Get a simple explanation, a hint, a quiz, or a real-world example grounded in "
                              : "Guided mode is on — no key needed. Ask for a mental model, hint, pitfalls, or a mini quiz about "}
                            <span className="font-medium text-foreground">
                              {context.title}
                            </span>
                            {hasKey ? ". Responses use your provider key." : "."}
                          </p>
                        </div>
                        <div>
                          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                            Try a prompt
                          </p>
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {quickPrompts.map((prompt) => (
                              <button
                                key={prompt}
                                type="button"
                                onClick={() => {
                                  void sendMessage(prompt);
                                }}
                                disabled={loading}
                                className="rounded-full border border-border bg-background px-2.5 py-1 text-left text-[11px] font-medium text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                {prompt}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                    {messages.map((message, index) => (
                      <div
                        key={`${message.role}-${index}`}
                        className={cn(
                          "flex",
                          message.role === "user"
                            ? "justify-end"
                            : "justify-start gap-2",
                        )}
                      >
                        {message.role === "assistant" && (
                          <span
                            aria-hidden="true"
                            className="mt-1 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-border bg-background text-muted-foreground"
                          >
                            <Bot className="h-3.5 w-3.5" />
                          </span>
                        )}
                        <div
                          className={cn(
                            "max-w-[92%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed",
                            message.role === "user"
                              ? "rounded-br-md bg-foreground text-background"
                              : "rounded-bl-md border border-border bg-muted/50 text-foreground",
                          )}
                        >
                          <span className="sr-only">
                            {message.role === "user"
                              ? "You said: "
                              : "Tutor said: "}
                          </span>
                          {message.reply ? (
                            <GuidedReplyView
                              reply={message.reply}
                              compact
                              disabled={loading}
                              onFollowUp={(prompt) => {
                                void sendMessage(prompt);
                              }}
                            />
                          ) : (
                            <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">
                              {message.content}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}

                    {loading && (
                      <div
                        className="flex items-start gap-2"
                        aria-hidden="true"
                      >
                        <span className="mt-1 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-border bg-background text-muted-foreground">
                          <Bot className="h-3.5 w-3.5" />
                        </span>
                        <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-md border border-border bg-muted/50 px-3.5 py-2.5 text-xs text-muted-foreground">
                          <Loader2 className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none" />
                          Thinking…
                        </div>
                      </div>
                    )}

                    {error && (
                      <div
                        role="alert"
                        className="rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2.5 text-xs leading-relaxed text-red-700 dark:text-red-300"
                      >
                        {error}
                      </div>
                    )}
                  </div>

                  <form
                    onSubmit={handleFormSubmit}
                    className="shrink-0 border-t border-border bg-background px-4 pb-[calc(0.75rem_+_env(safe-area-inset-bottom))] pt-3 sm:px-5"
                  >
                    <div className="flex items-end gap-2">
                      <div className="min-w-0 flex-1">
                        <label htmlFor={inputId} className="sr-only">
                          Ask the AI tutor
                        </label>
                        <textarea
                          ref={textareaRef}
                          id={inputId}
                          value={input}
                          onChange={(event) => setInput(event.target.value)}
                          onKeyDown={handleInputKeyDown}
                          rows={2}
                          maxLength={MAX_TUTOR_MESSAGE_CHARS}
                          placeholder="Ask a question about this page…"
                          className="block max-h-32 min-h-[44px] w-full resize-none rounded-xl border border-border bg-background px-3 py-2 text-sm leading-relaxed text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={loading || !input.trim()}
                        aria-label="Send question"
                        title="Send question"
                        className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-foreground text-background transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Send className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-2 text-[10px] text-muted-foreground">
                      <span className="min-w-0 truncate">
                        Enter to send · Shift+Enter for new line
                      </span>
                      <button
                        type="button"
                        onClick={resetConversation}
                        disabled={
                          messages.length === 0 && !loading && !error
                        }
                        className="inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 font-medium transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Trash2 className="h-3 w-3" aria-hidden="true" />
                        Clear chat
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          </>,
          document.body,
        )}
    </>
  );
}
