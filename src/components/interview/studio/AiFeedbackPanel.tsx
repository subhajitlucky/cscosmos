"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Loader2, Settings, Sparkles, Trash2 } from "lucide-react";
import {
  DEFAULT_VOICE_AI_SETTINGS,
  clearVoiceAiSettings,
  describeVoiceAiError,
  fetchVoiceFeedback,
  loadVoiceAiSettings,
  normalizeVoiceAiSettings,
  saveVoiceAiSettings,
  subscribeVoiceAiSettings,
  type VoiceAiSettings,
  type VoiceMetrics,
} from "@/lib/interview-voice";
import type { StudioRubric } from "@/lib/interview-studio";

interface AiFeedbackPanelProps {
  questionId: string;
  trackName: string;
  roundLabel: string;
  questionTitle: string;
  questionPrompt: string;
  rubric: StudioRubric;
  answer: string;
  metrics?: VoiceMetrics | null;
  feedback?: string;
  onFeedbackChange: (questionId: string, text: string | null) => void;
}

const SMALL_PRIMARY_BUTTON =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-foreground px-3 text-xs font-semibold text-background transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-40";
const SMALL_SECONDARY_BUTTON =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-semibold text-foreground transition-colors hover:bg-secondary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-40";
const FIELD_CLASS =
  "mt-1 h-10 w-full min-w-0 rounded-lg border border-border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground/60 focus:border-foreground/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

export function AiFeedbackPanel({
  questionId,
  trackName,
  roundLabel,
  questionTitle,
  questionPrompt,
  rubric,
  answer,
  metrics = null,
  feedback,
  onFeedbackChange,
}: AiFeedbackPanelProps) {
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [settings, setSettings] = useState<VoiceAiSettings | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [baseUrl, setBaseUrl] = useState(DEFAULT_VOICE_AI_SETTINGS.baseUrl);
  const [model, setModel] = useState(DEFAULT_VOICE_AI_SETTINGS.model);
  const [apiKey, setApiKey] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mountedRef = useRef(true);
  const requestSeqRef = useRef(0);

  useEffect(() => {
    mountedRef.current = true;
    const sync = () => {
      const loaded = loadVoiceAiSettings();
      setSettings(loaded);
      if (loaded) {
        setBaseUrl(loaded.baseUrl);
        setModel(loaded.model);
        setApiKey(loaded.apiKey);
      }
      setSettingsLoaded(true);
    };
    sync();
    const unsubscribe = subscribeVoiceAiSettings(sync);
    return () => {
      mountedRef.current = false;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    requestSeqRef.current += 1;
    setLoading(false);
    setError(null);
    setNotice(null);
  }, [questionId]);

  const handleSaveSettings = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    setNotice(null);
    const normalized = normalizeVoiceAiSettings({ baseUrl, model, apiKey });
    if (!normalized.ok) {
      setFormError(normalized.error);
      return;
    }
    if (!saveVoiceAiSettings(normalized.settings)) {
      setFormError(
        "Browser session storage is unavailable, so settings could not be saved in this tab. You can still type answers and use the local report.",
      );
      return;
    }
    setSettings(normalized.settings);
    setBaseUrl(normalized.settings.baseUrl);
    setModel(normalized.settings.model);
    setApiKey(normalized.settings.apiKey);
    setShowForm(false);
    setNotice("AI settings saved in this browser tab session.");
  };

  const handleClearSettings = () => {
    clearVoiceAiSettings();
    setSettings(null);
    setBaseUrl(DEFAULT_VOICE_AI_SETTINGS.baseUrl);
    setModel(DEFAULT_VOICE_AI_SETTINGS.model);
    setApiKey("");
    setShowForm(false);
    setFormError(null);
    setError(null);
    setNotice("AI settings cleared from this browser tab session.");
  };

  const openSettingsForm = () => {
    if (settings) {
      setBaseUrl(settings.baseUrl);
      setModel(settings.model);
      setApiKey(settings.apiKey);
    } else {
      setBaseUrl(DEFAULT_VOICE_AI_SETTINGS.baseUrl);
      setModel(DEFAULT_VOICE_AI_SETTINGS.model);
      setApiKey("");
    }
    setFormError(null);
    setShowForm(true);
  };

  const handleGetFeedback = async () => {
    if (!settings) {
      setShowForm(true);
      return;
    }
    if (!answer.trim()) {
      setError("Add notes or dictate an answer for this question first.");
      return;
    }
    const targetQuestionId = questionId;
    const currentSettings = settings;
    const seq = requestSeqRef.current + 1;
    requestSeqRef.current = seq;
    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      const text = await fetchVoiceFeedback(currentSettings, {
        trackName,
        roundLabel,
        questionTitle,
        questionPrompt,
        rubric,
        answer,
        metrics,
      });
      if (!mountedRef.current) return;
      onFeedbackChange(targetQuestionId, text);
      if (seq === requestSeqRef.current) {
        setLoading(false);
        setNotice("AI feedback added to this answer.");
      }
    } catch (err) {
      if (!mountedRef.current) return;
      if (seq === requestSeqRef.current) {
        setLoading(false);
        setError(describeVoiceAiError(err));
      }
    }
  };

  const baseId = `voice-ai-${questionId}`;
  const canRequest = !loading && answer.trim().length > 0;

  return (
    <section
      aria-labelledby={`${baseId}-title`}
      className="mt-5 rounded-2xl border border-border/80 bg-card/70 p-4 sm:p-5"
      aria-busy={loading}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 items-start gap-2.5">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-violet-500/25 bg-violet-500/10 text-violet-700 dark:text-violet-300">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h3
              id={`${baseId}-title`}
              className="font-display text-base font-bold tracking-tight text-foreground"
            >
              AI feedback (BYO key)
            </h3>
            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
              Optional. Bring your own OpenAI-compatible key; requests go directly from your
              browser to your provider. Local scoring and reports work without a key.
            </p>
          </div>
        </div>
        {settingsLoaded && settings ? (
          <button
            type="button"
            onClick={handleClearSettings}
            className={SMALL_SECONDARY_BUTTON}
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Clear settings
          </button>
        ) : null}
      </div>

      {!settingsLoaded ? (
        <p className="mt-3 text-xs text-muted-foreground">Loading AI settings…</p>
      ) : null}

      {settingsLoaded && settings && !showForm ? (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
          <span className="max-w-full truncate rounded-full border border-border bg-background px-2.5 py-1 font-mono text-[11px] text-muted-foreground">
            Provider: {settings.baseUrl}
          </span>
          <span className="max-w-full truncate rounded-full border border-border bg-background px-2.5 py-1 font-mono text-[11px] text-muted-foreground">
            Model: {settings.model}
          </span>
          <button type="button" onClick={openSettingsForm} className={SMALL_SECONDARY_BUTTON}>
            <Settings className="h-3.5 w-3.5" aria-hidden="true" />
            Change settings
          </button>
        </div>
      ) : null}

      {settingsLoaded && (!settings || showForm) ? (
        <form
          onSubmit={handleSaveSettings}
          aria-label="AI feedback provider settings"
          className="mt-3 space-y-3 rounded-xl border border-border/80 bg-background/60 p-4"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="min-w-0">
              <label
                htmlFor={`${baseId}-base-url`}
                className="text-xs font-semibold text-foreground"
              >
                Base URL
              </label>
              <input
                id={`${baseId}-base-url`}
                type="text"
                inputMode="url"
                value={baseUrl}
                onChange={(event) => setBaseUrl(event.target.value)}
                placeholder="https://api.openai.com/v1"
                autoComplete="off"
                spellCheck={false}
                className={FIELD_CLASS}
              />
            </div>
            <div className="min-w-0">
              <label
                htmlFor={`${baseId}-model`}
                className="text-xs font-semibold text-foreground"
              >
                Model
              </label>
              <input
                id={`${baseId}-model`}
                type="text"
                value={model}
                onChange={(event) => setModel(event.target.value)}
                placeholder="gpt-4o-mini"
                autoComplete="off"
                spellCheck={false}
                className={FIELD_CLASS}
              />
            </div>
          </div>
          <div className="min-w-0">
            <label
              htmlFor={`${baseId}-api-key`}
              className="text-xs font-semibold text-foreground"
            >
              API key
            </label>
            <input
              id={`${baseId}-api-key`}
              type="password"
              value={apiKey}
              onChange={(event) => setApiKey(event.target.value)}
              placeholder="sk-…"
              autoComplete="off"
              spellCheck={false}
              className={FIELD_CLASS}
            />
          </div>
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            Key stays in this browser tab&apos;s sessionStorage only and is cleared when the tab
            closes. It is never placed in URLs, history, or shared reports, and requests go
            directly from your browser to your provider. Use{" "}
            <code className="rounded bg-background/70 px-1 py-0.5 font-mono text-[10px]">
              http://localhost
            </code>{" "}
            or{" "}
            <code className="rounded bg-background/70 px-1 py-0.5 font-mono text-[10px]">
              http://127.0.0.1
            </code>{" "}
            for local providers; otherwise https is required.
          </p>
          {formError ? (
            <p
              role="alert"
              className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-rose-700 dark:text-rose-200"
            >
              {formError}
            </p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <button type="submit" className={SMALL_PRIMARY_BUTTON}>
              Save in this browser session
            </button>
            {settings ? (
              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  setFormError(null);
                }}
                className={SMALL_SECONDARY_BUTTON}
              >
                Cancel
              </button>
            ) : null}
            {settings ? (
              <button
                type="button"
                onClick={handleClearSettings}
                className={SMALL_SECONDARY_BUTTON}
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Clear settings
              </button>
            ) : null}
          </div>
        </form>
      ) : null}

      {settingsLoaded && settings && !showForm ? (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleGetFeedback}
            disabled={!canRequest}
            className={SMALL_PRIMARY_BUTTON}
          >
            {loading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none" aria-hidden="true" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {loading ? "Requesting AI feedback…" : "Get AI feedback"}
          </button>
          {feedback ? (
            <button
              type="button"
              onClick={() => {
                onFeedbackChange(questionId, null);
                setError(null);
                setNotice("AI feedback removed from this answer.");
              }}
              disabled={loading}
              className={SMALL_SECONDARY_BUTTON}
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Remove AI feedback
            </button>
          ) : null}
          {!answer.trim() ? (
            <span className="text-[11px] leading-relaxed text-muted-foreground">
              Add notes or dictate an answer first.
            </span>
          ) : null}
        </div>
      ) : null}

      {loading ? (
        <p role="status" aria-live="polite" className="mt-2 text-xs text-muted-foreground">
          Contacting {settings?.model ?? "your provider"} directly from your browser…
        </p>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="mt-3 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-rose-700 dark:text-rose-200"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>{error}</span>
            {settings ? (
              <button
                type="button"
                onClick={handleGetFeedback}
                disabled={loading}
                className={SMALL_SECONDARY_BUTTON}
              >
                Retry
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {feedback ? (
        <div className="mt-3 rounded-xl border border-border/80 bg-background/60 p-4">
          <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground">
            Feedback
          </p>
          <p className="mt-1.5 whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground">
            {feedback}
          </p>
          <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
            AI-generated feedback is optional and can be inaccurate; use your own judgment. It is
            saved with this report only when you save the report — remove it if you do not want it
            in history or a shared link.
          </p>
        </div>
      ) : null}

      {notice ? (
        <p
          role="status"
          aria-live="polite"
          className="mt-2 text-[11px] leading-relaxed text-emerald-700 dark:text-emerald-300"
        >
          {notice}
        </p>
      ) : null}
    </section>
  );
}
