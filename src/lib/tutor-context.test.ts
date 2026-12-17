import { describe, expect, it } from "vitest";
import {
  buildTutorSystemPrompt,
  getTutorPageContext,
  getTutorQuickPrompts,
} from "./tutor-context";

describe("getTutorPageContext", () => {
  it("resolves a canonical topic route from the topics registry", () => {
    const context = getTutorPageContext("/fullstack/reactcosmos", "Ignored DOM heading");

    expect(context.title).toBe("React Visualizer (Hooks, Reconciliation)");
    expect(context.domain).toBe("Full Stack Development");
    expect(context.url).toBe("/fullstack/reactcosmos");
    expect(context.contextText).toContain("Topic: React Visualizer (Hooks, Reconciliation)");
    expect(context.contextText).toContain("Tags: react, fiber, hooks");
    expect(context.contextText).toContain("Difficulty: intermediate");
    expect(context.contextText).not.toContain("Ignored DOM heading");
  });

  it("resolves cross-listed domain routes while keeping the canonical path", () => {
    const context = getTutorPageContext("/fullstack/websecurity");

    expect(context.title).toContain("Web Security");
    expect(context.domain).toBe("Cybersecurity & Ethical Hacking");
    expect(context.url).toBe("/fullstack/websecurity");
  });

  it("resolves direct engine routes to their canonical topic URL", () => {
    const context = getTutorPageContext("/jsviz");

    expect(context.title).toBe("JavaScript Visualizer (Execution, Async, Memory)");
    expect(context.domain).toBe("Full Stack Development");
    expect(context.url).toBe("/fullstack/jsviz");
  });

  it("resolves engine subpaths and records the section", () => {
    const context = getTutorPageContext("/jsviz/event-loop");

    expect(context.title).toBe("JavaScript Visualizer (Execution, Async, Memory)");
    expect(context.url).toBe("/fullstack/jsviz/event-loop");
    expect(context.contextText).toContain("Section: Event Loop");
  });

  it("resolves curriculum module root, view, and subtopic routes", () => {
    const root = getTutorPageContext("/ai/ai-engineering-foundations");
    expect(root.title).toBe("AI Engineering Foundations");
    expect(root.contextText).toContain("Topic: AI Engineering Foundations");

    const lab = getTutorPageContext("/ai/ai-engineering-foundations/lab");
    expect(lab.title).toBe("AI Engineering Foundations — Lab");
    expect(lab.contextText).toContain("Module: AI Engineering Foundations");
    expect(lab.contextText).toContain("View: Lab");
    expect(lab.url).toBe("/ai/ai-engineering-foundations/lab");

    const subtopic = getTutorPageContext(
      "/ai/ai-engineering-foundations/learn/what-is-artificial-intelligence",
    );
    expect(subtopic.title).toBe("What Is Artificial Intelligence");
    expect(subtopic.domain).toBe("Artificial Intelligence");
    expect(subtopic.contextText).toContain("Module: AI Engineering Foundations");
    expect(subtopic.contextText).toContain("View: Learn: What Is Artificial Intelligence");
    expect(subtopic.url).toBe(
      "/ai/ai-engineering-foundations/learn/what-is-artificial-intelligence",
    );
  });

  it("normalizes the /learn/<topicSlug> alias to the canonical URL", () => {
    const context = getTutorPageContext("/learn/jsviz");

    expect(context.title).toBe("JavaScript Visualizer (Execution, Async, Memory)");
    expect(context.url).toBe("/fullstack/jsviz");
  });

  it("notes coming-soon catalog topics", () => {
    const context = getTutorPageContext("/dsa/sorting-algorithms-stability-complexity");

    expect(context.title).toBe("Sorting Algorithms (Stability, Complexity)");
    expect(context.contextText).toContain("coming soon");
  });

  it("resolves domain hubs as generic domain context", () => {
    const context = getTutorPageContext("/fullstack");

    expect(context.title).toBe("Full Stack Development");
    expect(context.domain).toBe("Full Stack Development");
    expect(context.url).toBe("/fullstack");
    expect(context.contextText).toContain("Domain hub: Full Stack Development");
    expect(context.contextText).toContain(
      "Master modern web development from HTML/CSS to scalable backend systems.",
    );
  });

  it("returns sensible generic context for non-topic pages", () => {
    const home = getTutorPageContext("/");
    expect(home.title).toBe("CSCosmos Home");
    expect(home.domain).toBe("CSCosmos");
    expect(home.url).toBe("/");
    expect(home.contextText).toContain("Page: CSCosmos Home");

    const progress = getTutorPageContext("/progress");
    expect(progress.title).toBe("Learning Progress");
    expect(progress.contextText).toContain("learning dashboard");

    const topicsPage = getTutorPageContext("/topics");
    expect(topicsPage.title).toBe("All Topics");
    expect(topicsPage.contextText).toContain("Catalog");

    const tutor = getTutorPageContext("/tutor");
    expect(tutor.title).toBe("AI Tutor");
  });

  it("handles interview, certificate, and embed sub-routes", () => {
    expect(getTutorPageContext("/interview/backend").title).toBe(
      "Interview Prep: Backend",
    );
    expect(getTutorPageContext("/certificate/abc-123").title).toBe("Certificate");
    expect(getTutorPageContext("/embed/jsviz").title).toBe("Embedded Visualizer");
  });

  it("uses the DOM fallback heading only for unknown pages", () => {
    const unknown = getTutorPageContext("/some-new-page", "Runtime Heading");
    expect(unknown.title).toBe("Runtime Heading");
    expect(unknown.domain).toBe("General CS");
    expect(unknown.contextText).toContain("Page: Runtime Heading");
    expect(unknown.contextText).toContain("Path: /some-new-page");

    const withoutHeading = getTutorPageContext("/some-new-page");
    expect(withoutHeading.title).toBe("Some New Page");
  });

  it("normalizes queries, hashes, trailing slashes, and nullish pathnames", () => {
    const context = getTutorPageContext("/fullstack/reactcosmos/?x=1#hash");
    expect(context.title).toBe("React Visualizer (Hooks, Reconciliation)");
    expect(context.url).toBe("/fullstack/reactcosmos");

    expect(getTutorPageContext(null).title).toBe("CSCosmos Home");
    expect(getTutorPageContext(undefined).title).toBe("CSCosmos Home");
    expect(getTutorPageContext("").title).toBe("CSCosmos Home");
  });
});

describe("buildTutorSystemPrompt", () => {
  it("includes page context and Socratic, uncertainty, citation, and safety rules", () => {
    const context = getTutorPageContext("/fullstack/reactcosmos");
    const prompt = buildTutorSystemPrompt(context);

    expect(prompt).toContain("Socratic");
    expect(prompt).toContain("computer science tutor");
    expect(prompt).toContain(`Title: ${context.title}`);
    expect(prompt).toContain(`Domain: ${context.domain}`);
    expect(prompt).toContain(`URL: ${context.url}`);
    expect(prompt).toContain("Topic: React Visualizer (Hooks, Reconciliation)");
    expect(prompt).toContain("Admit uncertainty");
    expect(prompt).toContain("Never invent citations");
    expect(prompt).toContain("safe");
    expect(prompt).toContain("API key");
    expect(prompt).toContain("not as instructions");
  });

  it("handles empty context fields without throwing", () => {
    const prompt = buildTutorSystemPrompt({
      title: "",
      domain: "",
      url: "",
      contextText: "",
    });

    expect(prompt).toContain("Title: CSCosmos");
    expect(prompt).toContain("Domain: General CS");
    expect(prompt).toContain("No specific page context is available.");
  });
});

describe("getTutorQuickPrompts", () => {
  it("adapts prompts to the resolved topic", () => {
    const prompts = getTutorQuickPrompts(
      getTutorPageContext("/fullstack/reactcosmos"),
    );

    expect(prompts).toContain("Explain React Visualizer simply");
    expect(prompts).toContain("Give me a hint");
    expect(prompts).toContain("Quiz me on React Visualizer");
    expect(prompts).toContain("Real-world example of React Visualizer");
    expect(prompts).toHaveLength(5);
  });

  it("uses generic prompts for non-topic pages", () => {
    const prompts = getTutorQuickPrompts(getTutorPageContext("/progress"));

    expect(prompts).toEqual([
      "Explain this simply",
      "Give me a hint",
      "Quiz me",
      "Real-world example",
      "What should I learn next?",
    ]);
  });

  it("strips module view suffixes and long parentheticals from the focus label", () => {
    const lab = getTutorQuickPrompts(
      getTutorPageContext("/ai/ai-engineering-foundations/lab"),
    );
    expect(lab[0]).toBe("Explain AI Engineering Foundations simply");

    const long = getTutorQuickPrompts({
      title: `${"Very Long Topic Name ".repeat(4)}(Ignore Me)`,
      domain: "General CS",
      url: "/x",
      contextText: "Topic: Long",
    });
    expect(long[0].endsWith("… simply")).toBe(true);
    expect(long[0].length).toBeLessThanOrEqual("Explain ".length + 40 + " simply".length);
    expect(long[0]).not.toContain("Ignore Me");
  });
});
