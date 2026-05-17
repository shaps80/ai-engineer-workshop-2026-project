import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createMemoryRouter, RouterProvider } from "react-router";
import { describe, it, expect, beforeEach, vi } from "vitest";
import { createTestDb, seedBaseData } from "~/test/setup";
import { setCurrentUserId } from "~/lib/session";
import * as schema from "~/db/schema";

let testDb: ReturnType<typeof createTestDb>;
let base: ReturnType<typeof seedBaseData>;

vi.mock("~/db", () => ({
  get db() {
    return testDb;
  },
}));

import Dashboard, { loader } from "./dashboard";

function addReward(
  userId: number,
  xpAmount: number,
  referenceId: number,
  awardedAt?: string
) {
  return testDb
    .insert(schema.rewardEvents)
    .values({
      userId,
      eventType: schema.RewardEventType.LessonCompleted,
      xpAmount,
      referenceId,
      awardedAt,
    })
    .returning()
    .get();
}

async function createAuthenticatedRequest(userId: number) {
  const cookie = await setCurrentUserId(
    new Request("http://localhost/dashboard"),
    userId
  );

  return new Request("http://localhost/dashboard", {
    headers: { Cookie: cookie },
  });
}

describe("dashboard loader", () => {
  beforeEach(() => {
    testDb = createTestDb();
    base = seedBaseData(testDb);
  });

  it("includes the current student's gamification summary", async () => {
    const otherStudent = testDb
      .insert(schema.users)
      .values({
        name: "Other Student",
        email: "other-dashboard@example.com",
        role: schema.UserRole.Student,
      })
      .returning()
      .get();

    addReward(base.user.id, 100, 1);
    addReward(base.user.id, 25, 2);
    addReward(otherStudent.id, 500, 3);

    const result = await loader({
      request: await createAuthenticatedRequest(base.user.id),
      params: {},
      context: {},
    } as Parameters<typeof loader>[0]);

    expect(result.gamificationSummary).toEqual({
      totalXp: 125,
      level: 2,
      rank: "Builder",
      xpToNextLevel: 75,
      currentLevelXp: 25,
      xpPerLevel: 100,
      levelProgressPercent: 25,
      currentStreak: 1,
      longestStreak: 1,
      currentStreakProtected: false,
    });
  });

  it("renders current streak, longest streak, and protected state", () => {
    const router = createMemoryRouter(
      [
        {
          path: "/dashboard",
          element: React.createElement(Dashboard, {
            loaderData: {
              inProgressCourses: [],
              completedCourses: [],
              gamificationSummary: {
                totalXp: 125,
                level: 2,
                rank: "Builder",
                xpToNextLevel: 75,
                currentLevelXp: 25,
                xpPerLevel: 100,
                levelProgressPercent: 25,
                currentStreak: 3,
                longestStreak: 7,
                currentStreakProtected: true,
              },
            },
          } as unknown as React.ComponentProps<typeof Dashboard>),
        },
      ],
      { initialEntries: ["/dashboard"] }
    );

    const html = renderToStaticMarkup(
      React.createElement(RouterProvider, { router })
    );

    expect(html).toContain("Current streak");
    expect(html).toContain("3 days");
    expect(html).toContain("Longest streak");
    expect(html).toContain("7 days");
    expect(html).toContain("Protected");
  });
});
