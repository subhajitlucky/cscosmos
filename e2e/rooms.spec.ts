import { expect, test } from "@playwright/test";

const RECENT_ROOMS_KEY = "cscosmos:study-rooms:recent:v1";

test.describe("Study rooms", () => {
  test("lobby renders, validates join codes when available, and manages recent rooms locally", async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/rooms");

    await expect(page.getByRole("heading", { level: 1, name: "Study Rooms" })).toBeVisible();
    await expect(page.getByText("Share the code, not personal info")).toBeVisible();

    const createHeading = page.getByRole("heading", { name: "Create a study room" });
    const unavailableHeading = page.getByRole("heading", {
      name: "Study rooms are unavailable right now",
    });
    await expect(createHeading.or(unavailableHeading)).toBeVisible();

    if (await createHeading.isVisible().catch(() => false)) {
      await page.locator("#room-join-code").fill("BAD");
      await page.getByRole("button", { name: "Open room" }).click();
      await expect(page.locator("#room-join-error")).toContainText("valid room code");
    }

    await page.evaluate(
      ({ key, room }) => {
        localStorage.setItem(key, JSON.stringify([room]));
      },
      {
        key: RECENT_ROOMS_KEY,
        room: {
          code: "ABCD2345",
          name: "Seeded Study Room",
          topicTitle: "Array Visualizer (Memory, Indexing)",
          topicPath: "/dsa/arrayviz",
          isHost: false,
          lastVisitedAt: new Date("2027-01-10T12:00:00.000Z").toISOString(),
        },
      }
    );
    await page.reload();

    const recent = page.locator('section[aria-labelledby="recent-rooms-heading"]');
    await expect(recent.getByText("Seeded Study Room")).toBeVisible();
    await expect(recent.getByText("ABCD2345")).toBeVisible();
    await expect(recent.getByRole("link", { name: "Rejoin" })).toHaveAttribute(
      "href",
      "/rooms/ABCD2345"
    );

    await recent.getByRole("button", { name: "Copy code" }).click();
    await expect(recent.getByRole("button", { name: "Copied!" })).toBeVisible();

    await recent
      .getByRole("button", { name: "Remove Seeded Study Room from recent rooms" })
      .click();
    await expect(recent.getByText("No recent rooms yet")).toBeVisible();
  });

  test("study room route stays responsive and validates the join gate when available", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/rooms/ABCD2345");

    const joinHeading = page.getByRole("heading", { name: "Join study room" });
    const unavailableHeading = page.getByRole("heading", {
      name: "Study rooms are unavailable right now",
    });
    await expect(joinHeading.or(unavailableHeading)).toBeVisible();

    const metrics = await page.evaluate(() => ({
      doc: document.documentElement.scrollWidth,
      body: document.body.scrollWidth,
      inner: window.innerWidth,
    }));
    expect(Math.max(metrics.doc, metrics.body)).toBeLessThanOrEqual(metrics.inner + 1);

    if (await joinHeading.isVisible().catch(() => false)) {
      const nameInput = page.locator("#room-join-display-name");
      await expect(nameInput).toBeVisible();
      await nameInput.fill("ada@example.com");
      await page.getByRole("button", { name: "Join room" }).click();
      await expect(
        page.locator('[role="alert"]:not(#__next-route-announcer__)')
      ).toContainText("nickname");
    }
  });
});
