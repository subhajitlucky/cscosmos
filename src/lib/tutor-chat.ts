import { DEFAULT_TUTOR_SETTINGS, type TutorSettings } from "./tutor";

export type TutorChatRole = "user" | "assistant";

export interface TutorChatMessage {
  role: TutorChatRole;
  content: string;
}

export interface TutorApiMessage {
  role: "system" | TutorChatRole;
  content: string;
}

export const MAX_TUTOR_MESSAGE_CHARS = 4000;
export const MAX_TUTOR_HISTORY_TURNS = 10;

export type TutorMessageValidation =
  | { ok: true; content: string }
  | { ok: false; error: string };

/**
 * Validate and normalize a single learner message before it is sent to a provider
 * or appended to the chat transcript.
 */
export function validateTutorMessage(
  input: string,
  maxChars: number = MAX_TUTOR_MESSAGE_CHARS,
): TutorMessageValidation {
  const content =
    typeof input === "string" ? input.replace(/\r\n/g, "\n").trim() : "";
  if (!content) {
    return { ok: false, error: "Type a question first." };
  }
  if (content.length > maxChars) {
    return {
      ok: false,
      error: `Keep questions under ${maxChars} characters.`,
    };
  }
  return { ok: true, content };
}

/**
 * Turn a user-configured OpenAI-compatible base URL into the chat completions
 * endpoint. Only http(s) URLs are accepted, embedded credentials are rejected,
 * and a URL that already ends in `/chat/completions` is not double-suffixed.
 */
export function resolveTutorChatEndpoint(baseUrl: string): string {
  const raw = typeof baseUrl === "string" ? baseUrl.trim() : "";
  if (!raw) {
    throw new Error("Enter your provider's base URL in tutor settings.");
  }

  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    throw new Error("Enter a valid http(s) base URL in tutor settings.");
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Base URL must start with http:// or https://.");
  }
  if (parsed.username || parsed.password) {
    throw new Error(
      "Remove credentials from the base URL; enter your API key separately.",
    );
  }

  const cleanPath = parsed.pathname.replace(/\/+$/, "");
  parsed.pathname = cleanPath.endsWith("/chat/completions")
    ? cleanPath
    : `${cleanPath}/chat/completions`;
  parsed.hash = "";

  return parsed.toString();
}

/**
 * Build the exact request target, headers, and JSON body for a chat completion.
 * The API key is only placed in the Authorization header and never in the URL
 * or request body.
 */
export function buildTutorChatRequest(
  settings: TutorSettings,
  messages: readonly TutorApiMessage[],
): {
  endpoint: string;
  headers: Record<string, string>;
  body: {
    model: string;
    temperature: number;
    messages: TutorApiMessage[];
  };
} {
  const endpoint = resolveTutorChatEndpoint(settings.baseUrl);
  const apiKey = settings.apiKey.trim();
  if (!apiKey) {
    throw new Error("Add your API key in tutor settings first.");
  }

  return {
    endpoint,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: {
      model: settings.model.trim() || DEFAULT_TUTOR_SETTINGS.model,
      temperature: 0.4,
      messages: messages.map((message) => ({
        role: message.role,
        content: message.content,
      })),
    },
  };
}

/**
 * Assemble the provider payload: system prompt, the last N turns of history,
 * and the validated new user message.
 */
export function buildTutorRequestMessages(options: {
  systemPrompt: string;
  history: readonly TutorChatMessage[];
  userMessage: string;
  maxHistoryTurns?: number;
  maxMessageChars?: number;
}): TutorApiMessage[] {
  const maxTurns = Math.max(
    0,
    Math.floor(options.maxHistoryTurns ?? MAX_TUTOR_HISTORY_TURNS),
  );
  const maxChars = Math.max(
    1,
    Math.floor(options.maxMessageChars ?? MAX_TUTOR_MESSAGE_CHARS),
  );

  const validated = validateTutorMessage(options.userMessage, maxChars);
  if (!validated.ok) {
    throw new Error(validated.error);
  }

  const historyMessages: TutorApiMessage[] = options.history
    .filter(
      (message): message is TutorChatMessage =>
        (message.role === "user" || message.role === "assistant") &&
        typeof message.content === "string" &&
        message.content.trim().length > 0,
    )
    .map((message) => ({
      role: message.role,
      content: message.content.trim().slice(0, maxChars),
    }))
    .slice(-maxTurns * 2);

  while (historyMessages.length > 0 && historyMessages[0].role === "assistant") {
    historyMessages.shift();
  }

  return [
    { role: "system", content: options.systemPrompt.trim() },
    ...historyMessages,
    { role: "user", content: validated.content },
  ];
}

/**
 * Extract plain assistant text from an OpenAI-compatible chat completion payload.
 */
export function extractTutorReply(payload: unknown): string | null {
  if (!payload || typeof payload !== "object") return null;
  const choices = (payload as { choices?: unknown }).choices;
  if (!Array.isArray(choices) || choices.length === 0) return null;

  const first = choices[0] as
    | { message?: { content?: unknown }; text?: unknown }
    | undefined;
  const content = first?.message?.content ?? first?.text;

  if (typeof content === "string") {
    const trimmed = content.trim();
    return trimmed.length > 0 ? trimmed : null;
  }

  if (Array.isArray(content)) {
    const text = content
      .map((part) => {
        if (typeof part === "string") return part;
        if (
          part &&
          typeof part === "object" &&
          typeof (part as { text?: unknown }).text === "string"
        ) {
          return (part as { text: string }).text;
        }
        return "";
      })
      .join("")
      .trim();
    return text.length > 0 ? text : null;
  }

  return null;
}

/**
 * Map an HTTP failure from the provider to a friendly, actionable message.
 */
export function describeTutorHttpError(status: number): string {
  if (status === 401 || status === 403) {
    return `Authentication failed (${status}). Check your API key and provider settings.`;
  }
  if (status === 404) {
    return "Endpoint not found (404). Check the base URL and model name in tutor settings.";
  }
  if (status === 429) {
    return "Rate limit or quota exceeded (429). Wait a moment or check your provider plan and billing.";
  }
  if (status === 400 || status === 422) {
    return `The provider rejected the request (${status}). Check the model name and message length.`;
  }
  if (status >= 500) {
    return `The provider is having trouble (${status}). Try again in a moment.`;
  }
  return `The provider returned an error (${status}). Check your provider settings and try again.`;
}

/**
 * Map a thrown fetch/abort error to a friendly message without leaking request
 * configuration or credentials.
 */
export function describeTutorFetchError(error: unknown): string {
  if (error instanceof Error) {
    if (error.name === "AbortError") {
      return "The request was cancelled.";
    }
    if (error.name === "TimeoutError") {
      return "The provider took too long to respond. Try again.";
    }
    if (
      /^(Authentication failed|Endpoint not found|Rate limit or quota exceeded|The provider |Could not reach|Enter |Base URL|Remove credentials|Add your API key)/.test(
        error.message,
      )
    ) {
      return error.message;
    }
  }

  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return "You appear to be offline. Check your connection and try again.";
  }

  return "Could not reach the provider. Check the base URL, network connection, and CORS settings.";
}
