import { describe, expect, it } from "vitest";
import {
  MAX_TUTOR_HISTORY_TURNS,
  buildTutorChatRequest,
  buildTutorRequestMessages,
  describeTutorFetchError,
  describeTutorHttpError,
  extractTutorReply,
  resolveTutorChatEndpoint,
  validateTutorMessage,
} from "./tutor-chat";
import { DEFAULT_TUTOR_SETTINGS } from "./tutor";

describe("validateTutorMessage", () => {
  it("trims and normalizes valid messages", () => {
    expect(validateTutorMessage("  hello\r\nworld  ")).toEqual({
      ok: true,
      content: "hello\nworld",
    });
  });

  it("rejects empty messages", () => {
    expect(validateTutorMessage("   \n ")).toEqual({
      ok: false,
      error: "Type a question first.",
    });
    expect(validateTutorMessage(undefined as unknown as string).ok).toBe(false);
  });

  it("rejects oversized messages", () => {
    expect(validateTutorMessage("a".repeat(11), 10)).toEqual({
      ok: false,
      error: "Keep questions under 10 characters.",
    });
  });
});

describe("resolveTutorChatEndpoint", () => {
  it("appends /chat/completions to the base URL", () => {
    expect(resolveTutorChatEndpoint("https://api.openai.com/v1")).toBe(
      "https://api.openai.com/v1/chat/completions",
    );
    expect(resolveTutorChatEndpoint("http://localhost:11434/v1/")).toBe(
      "http://localhost:11434/v1/chat/completions",
    );
  });

  it("does not duplicate an existing /chat/completions suffix", () => {
    expect(
      resolveTutorChatEndpoint("https://example.test/openai/v1/chat/completions/"),
    ).toBe("https://example.test/openai/v1/chat/completions");
  });

  it("rejects invalid, non-http(s), and credential-bearing URLs", () => {
    expect(() => resolveTutorChatEndpoint("")).toThrow(/base URL/i);
    expect(() => resolveTutorChatEndpoint("not a url")).toThrow(/valid http/i);
    expect(() => resolveTutorChatEndpoint("javascript:alert(1)")).toThrow(
      /http:\/\/ or https:\/\//i,
    );
    expect(() => resolveTutorChatEndpoint("https://user:pass@example.test/v1")).toThrow(
      /credentials/i,
    );
  });
});

describe("buildTutorChatRequest", () => {
  it("keeps the API key only in the Authorization header", () => {
    const request = buildTutorChatRequest(
      {
        ...DEFAULT_TUTOR_SETTINGS,
        baseUrl: "https://provider.test/v1/",
        model: "custom-model",
        apiKey: "sk-secret-value",
      },
      [
        { role: "system", content: "system" },
        { role: "user", content: "question" },
      ],
    );

    expect(request.endpoint).toBe("https://provider.test/v1/chat/completions");
    expect(request.headers.Authorization).toBe("Bearer sk-secret-value");
    expect(request.endpoint).not.toContain("sk-secret-value");
    expect(JSON.stringify(request.body)).not.toContain("sk-secret-value");
    expect(request.body.model).toBe("custom-model");
    expect(request.body.temperature).toBe(0.4);
    expect(request.body.messages).toHaveLength(2);
  });

  it("rejects requests without a key or with a bad URL", () => {
    expect(() =>
      buildTutorChatRequest({ ...DEFAULT_TUTOR_SETTINGS, apiKey: " " }, []),
    ).toThrow(/API key/i);
    expect(() =>
      buildTutorChatRequest(
        { ...DEFAULT_TUTOR_SETTINGS, apiKey: "sk-x", baseUrl: "ftp://example.test" },
        [],
      ),
    ).toThrow(/http/i);
  });
});

describe("buildTutorRequestMessages", () => {
  it("includes the system prompt, capped history, and new user message", () => {
    const history = Array.from({ length: 30 }, (_, index) => ({
      role: (index % 2 === 0 ? "user" : "assistant") as "user" | "assistant",
      content: `message-${index}`,
    }));

    const messages = buildTutorRequestMessages({
      systemPrompt: "  system prompt  ",
      history,
      userMessage: "  new question  ",
    });

    expect(messages[0]).toEqual({ role: "system", content: "system prompt" });
    expect(messages[messages.length - 1]).toEqual({
      role: "user",
      content: "new question",
    });
    // System + last 10 turns (20 messages) + new user message.
    expect(messages).toHaveLength(1 + MAX_TUTOR_HISTORY_TURNS * 2 + 1);
    expect(messages[1].content).toBe("message-10");
    expect(messages[messages.length - 2].content).toBe("message-29");
  });

  it("drops empty history entries, leading assistant messages, and truncates long ones", () => {
    const messages = buildTutorRequestMessages({
      systemPrompt: "sys",
      history: [
        { role: "assistant", content: "orphan assistant" },
        { role: "user", content: "   " },
        { role: "user", content: "kept" },
        { role: "assistant", content: "x".repeat(50) },
      ],
      userMessage: "hello",
      maxMessageChars: 10,
    });

    expect(messages).toEqual([
      { role: "system", content: "sys" },
      { role: "user", content: "kept" },
      { role: "assistant", content: "xxxxxxxxxx" },
      { role: "user", content: "hello" },
    ]);
  });

  it("throws on invalid user messages", () => {
    expect(() =>
      buildTutorRequestMessages({
        systemPrompt: "sys",
        history: [],
        userMessage: "   ",
      }),
    ).toThrow("Type a question first.");
  });
});

describe("extractTutorReply", () => {
  it("reads string and array content from chat completions payloads", () => {
    expect(
      extractTutorReply({ choices: [{ message: { content: "  answer  " } }] }),
    ).toBe("answer");
    expect(
      extractTutorReply({
        choices: [
          {
            message: {
              content: [
                { type: "text", text: "part one " },
                { type: "text", text: "part two" },
              ],
            },
          },
        ],
      }),
    ).toBe("part one part two");
    expect(extractTutorReply({ choices: [{ text: "legacy" }] })).toBe("legacy");
  });

  it("returns null for malformed or empty payloads", () => {
    expect(extractTutorReply(null)).toBeNull();
    expect(extractTutorReply({})).toBeNull();
    expect(extractTutorReply({ choices: [] })).toBeNull();
    expect(extractTutorReply({ choices: [{ message: { content: "  " } }] })).toBeNull();
  });
});

describe("error descriptions", () => {
  it("gives friendly HTTP messages for 401, 404, 429, and 5xx", () => {
    expect(describeTutorHttpError(401)).toMatch(/Authentication failed/i);
    expect(describeTutorHttpError(403)).toMatch(/Authentication failed/i);
    expect(describeTutorHttpError(404)).toMatch(/Endpoint not found/i);
    expect(describeTutorHttpError(429)).toMatch(/Rate limit/i);
    expect(describeTutorHttpError(500)).toMatch(/having trouble/i);
  });

  it("maps abort, offline, and unreachable errors without leaking secrets", () => {
    const abort = new Error("aborted");
    abort.name = "AbortError";
    expect(describeTutorFetchError(abort)).toMatch(/cancelled/i);

    const network = new TypeError("Failed to fetch");
    expect(describeTutorFetchError(network)).toMatch(/Could not reach the provider/i);
    expect(describeTutorFetchError(network)).not.toContain("sk-");

    const friendly = new Error(describeTutorHttpError(429));
    expect(describeTutorFetchError(friendly)).toBe(describeTutorHttpError(429));
  });
});
