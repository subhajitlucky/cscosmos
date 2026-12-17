import { expect, test, type Page } from "@playwright/test";

async function expectNoHorizontalOverflow(page: Page, label: string) {
  const metrics = await page.evaluate(() => ({
    doc: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
    inner: window.innerWidth,
  }));
  const width = Math.max(metrics.doc, metrics.body);
  expect(width, `${label} should not overflow horizontally`).toBeLessThanOrEqual(
    metrics.inner + 1
  );
}

test.describe("Revision Sheets", () => {
  test("personalizes seeded local progress, rates, adds a topic, exports, and removes", async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    const pageErrors: string[] = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));

    await page.addInitScript(() => {
      const DAY = 24 * 60 * 60 * 1000;
      const now = Date.now();
      window.localStorage.setItem(
        "cscosmos:learning:v1",
        JSON.stringify({
          bookmarks: ["reactcosmos"],
          completed: [],
          visited: { jsviz: now - DAY },
        })
      );
      window.localStorage.setItem(
        "cscosmos:mastery:reviews:v1",
        JSON.stringify({
          reviews: {
            "operating-systems": {
              reps: 4,
              intervalDays: 7,
              dueAt: now - 2 * DAY,
              lastReviewedAt: now - 9 * DAY,
              ease: 2.5,
              lapses: 0,
            },
          },
          daily: {},
        })
      );
      window.localStorage.setItem(
        "cscosmos:notes:v1",
        JSON.stringify({ websecurity: "CSP nonces beat unsafe-inline." })
      );
      const win = window as Window & { __revisionPrinted?: boolean };
      win.__revisionPrinted = false;
      window.print = () => {
        win.__revisionPrinted = true;
      };
    });

    await page.goto("/revision");
    await expect(
      page.getByRole("heading", { level: 1, name: /Revision\s+Sheets/i })
    ).toBeVisible();
    await expect(page.getByText(/local-only/)).toBeVisible();

    const articles = page.locator("article.revision-sheet");
    await expect(articles).toHaveCount(4);
    await expect(articles.nth(0)).toContainText("Operating Systems");
    await expect(articles.nth(0)).toContainText("Due for review");
    await expect(articles.nth(1)).toContainText("JavaScript Visualizer");
    await expect(articles.nth(1)).toContainText("Needs practice");
    await expect(articles.nth(2)).toContainText("React Visualizer");
    await expect(articles.nth(2)).toContainText("Bookmarked");
    await expect(articles.nth(3)).toContainText("Web Security");
    await expect(articles.nth(3)).toContainText("From your notes");
    await expect(articles.nth(3)).toContainText("CSP nonces beat unsafe-inline.");

    // Canonical lesson link and self-check answer toggle.
    await expect(
      articles.nth(0).getByRole("link", { name: /Open full lesson/i })
    ).toHaveAttribute("href", "/corecs/operating-systems");
    const firstQuestion = articles.nth(0).locator("details[data-revision-qa]").first();
    await firstQuestion.locator("summary").click();
    await expect(firstQuestion.locator("p").filter({ hasText: "Answer" })).toBeVisible();

    // Rate confidence: live feedback + persisted spaced-repetition update.
    const osSheet = page.locator("article.revision-sheet").filter({
      hasText: "Operating Systems",
    });
    await osSheet.getByRole("button", { name: /as Good/ }).click();
    await expect(osSheet.getByText(/Rated Good — next review in 14 days/)).toBeVisible();
    const storedReviews = await page.evaluate(() =>
      JSON.parse(
        window.localStorage.getItem("cscosmos:mastery:reviews:v1") ?? "{}"
      )
    );
    expect(storedReviews.reviews["operating-systems"].reps).toBe(5);
    expect(storedReviews.reviews["operating-systems"].intervalDays).toBe(14);
    await expect(page.getByText("Updated", { exact: true })).toBeVisible();

    // Add a topic from the compact server-provided list.
    await page.getByLabel("Filter topics to add").fill("TypeScript");
    await page.getByLabel("Topic to add").selectOption("tsviz");
    await page.getByRole("button", { name: "Add sheet", exact: true }).click();
    await expect(articles).toHaveCount(5);
    const tsSheet = page.locator("article.revision-sheet").filter({
      hasText: "TypeScript Visualizer",
    });
    await expect(tsSheet).toContainText("Added by you");
    await expect(tsSheet).toContainText("TypeScript is structurally typed");
    await expect(page.getByText("5 of 6 sheets")).toBeVisible();

    // Per-sheet copy, download, and print.
    await tsSheet.getByRole("button", { name: /Copy Markdown/i }).click();
    await expect(page.getByText(/Copied Markdown for TypeScript Visualizer/)).toBeVisible();
    const clipboard = await page.evaluate(() => navigator.clipboard.readText());
    expect(clipboard).toContain("# CSCosmos Revision Sheets");
    expect(clipboard).toContain("## 1. TypeScript Visualizer");
    expect(clipboard).toContain("### Self-Check Questions");

    const downloadPromise = page.waitForEvent("download");
    await tsSheet.getByRole("button", { name: /Download Markdown/i }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/^cscosmos-revision-tsviz\.md$/);

    await tsSheet.getByRole("button", { name: /Print \/ Save PDF/i }).click();
    expect(
      await page.evaluate(
        () => (window as Window & { __revisionPrinted?: boolean }).__revisionPrinted
      )
    ).toBe(true);

    // Remove an added sheet.
    await tsSheet.getByRole("button", { name: /Remove .*TypeScript Visualizer/ }).click();
    await expect(articles).toHaveCount(4);
    expect(pageErrors).toEqual([]);
  });

  test("shows starter sheets, print CSS, restore flow, and no 390px overflow", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/revision");

    await expect(page.getByText("Starting from a curated set")).toBeVisible();
    const starterCallout = page.locator("section", { hasText: "Starting from a curated set" });
    await expect(
      starterCallout.getByRole("link", { name: /Browse topics/i })
    ).toHaveAttribute("href", "/topics");
    await expect(
      starterCallout.getByRole("link", { name: /Open mastery/i })
    ).toHaveAttribute("href", "/mastery");

    const articles = page.locator("article.revision-sheet");
    await expect(articles).toHaveCount(4);
    await expect(articles.nth(0)).toContainText("Array Visualizer");
    await expect(articles.nth(0)).toContainText("Starter");
    await expectNoHorizontalOverflow(page, "Revision starter sheets at 390px");

    // Print media hides site chrome/controls and reveals self-check answers.
    await page.emulateMedia({ media: "print" });
    expect(
      await page.locator(".site-navbar").evaluate((el) => getComputedStyle(el).display)
    ).toBe("none");
    expect(
      await page
        .locator('section[aria-label="Revision sheet controls"]')
        .evaluate((el) => getComputedStyle(el).display)
    ).toBe("none");
    const firstAnswer = articles.nth(0).locator("details[data-revision-qa]").first().locator("p", { hasText: "Answer" }).first();
    await expect(firstAnswer).toBeVisible();
    await page.emulateMedia({ media: "screen" });

    // Remove every sheet → empty state → restore.
    for (let index = 0; index < 4; index += 1) {
      await page.getByRole("button", { name: /^Remove / }).first().click();
    }
    await expect(articles).toHaveCount(0);
    await expect(
      page.getByRole("heading", { name: "No revision sheets on display" })
    ).toBeVisible();
    await page.getByRole("button", { name: "Restore suggested sheets" }).click();
    await expect(articles).toHaveCount(4);
    await expect(articles.nth(0)).toContainText("Array Visualizer");
  });
});
