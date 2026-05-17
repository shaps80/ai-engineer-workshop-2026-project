import { describe, it, expect, beforeEach, vi } from "vitest";
import { createTestDb, seedBaseData } from "~/test/setup";
import * as schema from "~/db/schema";

let testDb: ReturnType<typeof createTestDb>;
let base: ReturnType<typeof seedBaseData>;

vi.mock("~/db", () => ({
  get db() {
    return testDb;
  },
}));

import { getGamificationSummaryForUser } from "./gamificationService";

function addReward(userId: number, xpAmount: number, referenceId: number) {
  return testDb
    .insert(schema.rewardEvents)
    .values({
      userId,
      eventType: schema.RewardEventType.LessonCompleted,
      xpAmount,
      referenceId,
    })
    .returning()
    .get();
}

describe("gamificationService", () => {
  beforeEach(() => {
    testDb = createTestDb();
    base = seedBaseData(testDb);
  });

  describe("getGamificationSummaryForUser", () => {
    it("summarizes a student with no rewards at the starting level", () => {
      const summary = getGamificationSummaryForUser(base.user.id);

      expect(summary).toEqual({
        totalXp: 0,
        level: 1,
        rank: "Starter",
        xpToNextLevel: 100,
        currentLevelXp: 0,
        xpPerLevel: 100,
        levelProgressPercent: 0,
      });
    });

    it.each([
      [0, 1, "Starter", 100, 0, 0],
      [99, 1, "Starter", 1, 99, 99],
      [100, 2, "Builder", 100, 0, 0],
      [199, 2, "Builder", 1, 99, 99],
      [200, 3, "Practitioner", 100, 0, 0],
      [300, 4, "Specialist", 100, 0, 0],
      [400, 5, "Expert", 100, 0, 0],
      [500, 6, "Master", 100, 0, 0],
      [950, 10, "Master", 50, 50, 50],
    ])(
      "derives level, rank, and next-level progress from %i lifetime XP",
      (
        totalXp,
        level,
        rank,
        xpToNextLevel,
        currentLevelXp,
        levelProgressPercent
      ) => {
        if (totalXp > 0) {
          addReward(base.user.id, totalXp, totalXp);
        }

        expect(getGamificationSummaryForUser(base.user.id)).toEqual({
          totalXp,
          level,
          rank,
          xpToNextLevel,
          currentLevelXp,
          xpPerLevel: 100,
          levelProgressPercent,
        });
      }
    );

    it("sums only the requested student's lifetime XP", () => {
      const otherStudent = testDb
        .insert(schema.users)
        .values({
          name: "Other Student",
          email: "other@example.com",
          role: schema.UserRole.Student,
        })
        .returning()
        .get();

      addReward(base.user.id, 100, 1);
      addReward(base.user.id, 25, 2);
      addReward(otherStudent.id, 500, 3);

      expect(getGamificationSummaryForUser(base.user.id)).toEqual({
        totalXp: 125,
        level: 2,
        rank: "Builder",
        xpToNextLevel: 75,
        currentLevelXp: 25,
        xpPerLevel: 100,
        levelProgressPercent: 25,
      });
    });
  });
});
