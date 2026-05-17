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

function addReward({
  userId,
  xpAmount,
  referenceId,
  eventType = schema.RewardEventType.LessonCompleted,
  awardedAt,
}: {
  userId: number;
  xpAmount: number;
  referenceId: number;
  eventType?: schema.RewardEventType;
  awardedAt?: string;
}) {
  return testDb
    .insert(schema.rewardEvents)
    .values({
      userId,
      eventType,
      xpAmount,
      referenceId,
      awardedAt,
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
        currentStreak: 0,
        longestStreak: 0,
        currentStreakProtected: false,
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
          addReward({
            userId: base.user.id,
            xpAmount: totalXp,
            referenceId: totalXp,
          });
        }

        expect(getGamificationSummaryForUser(base.user.id)).toEqual({
          totalXp,
          level,
          rank,
          xpToNextLevel,
          currentLevelXp,
          xpPerLevel: 100,
          levelProgressPercent,
          currentStreak: totalXp > 0 ? 1 : 0,
          longestStreak: totalXp > 0 ? 1 : 0,
          currentStreakProtected: false,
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

      addReward({ userId: base.user.id, xpAmount: 100, referenceId: 1 });
      addReward({ userId: base.user.id, xpAmount: 25, referenceId: 2 });
      addReward({ userId: otherStudent.id, xpAmount: 500, referenceId: 3 });

      expect(getGamificationSummaryForUser(base.user.id)).toEqual({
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

    it("groups qualifying reward activity by distinct UTC date", () => {
      addReward({
        userId: base.user.id,
        xpAmount: 10,
        referenceId: 1,
        awardedAt: "2026-01-01T23:30:00-02:00",
      });
      addReward({
        userId: base.user.id,
        xpAmount: 25,
        referenceId: 2,
        eventType: schema.RewardEventType.QuizPassed,
        awardedAt: "2026-01-02T02:00:00.000Z",
      });

      expect(
        getGamificationSummaryForUser(
          base.user.id,
          new Date("2026-01-03T12:00:00.000Z")
        )
      ).toMatchObject({
        currentStreak: 1,
        longestStreak: 1,
        currentStreakProtected: false,
      });
    });

    it("calculates current and longest streaks from qualifying activity dates", () => {
      addReward({
        userId: base.user.id,
        xpAmount: 10,
        referenceId: 1,
        awardedAt: "2026-01-01T10:00:00.000Z",
      });
      addReward({
        userId: base.user.id,
        xpAmount: 25,
        referenceId: 2,
        eventType: schema.RewardEventType.QuizPassed,
        awardedAt: "2026-01-02T10:00:00.000Z",
      });
      addReward({
        userId: base.user.id,
        xpAmount: 10,
        referenceId: 3,
        awardedAt: "2026-01-03T10:00:00.000Z",
      });
      addReward({
        userId: base.user.id,
        xpAmount: 10,
        referenceId: 4,
        awardedAt: "2026-02-01T10:00:00.000Z",
      });
      addReward({
        userId: base.user.id,
        xpAmount: 25,
        referenceId: 5,
        eventType: schema.RewardEventType.QuizPassed,
        awardedAt: "2026-02-02T10:00:00.000Z",
      });

      expect(
        getGamificationSummaryForUser(
          base.user.id,
          new Date("2026-02-03T12:00:00.000Z")
        )
      ).toMatchObject({
        currentStreak: 2,
        longestStreak: 3,
        currentStreakProtected: false,
      });
    });

    it("does not count multiple qualifying rewards on the same UTC date more than once", () => {
      addReward({
        userId: base.user.id,
        xpAmount: 10,
        referenceId: 1,
        awardedAt: "2026-03-10T01:00:00.000Z",
      });
      addReward({
        userId: base.user.id,
        xpAmount: 25,
        referenceId: 2,
        eventType: schema.RewardEventType.QuizPassed,
        awardedAt: "2026-03-10T23:00:00.000Z",
      });
      addReward({
        userId: base.user.id,
        xpAmount: 10,
        referenceId: 3,
        awardedAt: "2026-03-11T12:00:00.000Z",
      });

      expect(
        getGamificationSummaryForUser(
          base.user.id,
          new Date("2026-03-12T12:00:00.000Z")
        )
      ).toMatchObject({
        currentStreak: 2,
        longestStreak: 2,
        currentStreakProtected: false,
      });
    });

    it("does not count course completion rewards as streak activity", () => {
      addReward({
        userId: base.user.id,
        xpAmount: 10,
        referenceId: 1,
        awardedAt: "2026-04-01T12:00:00.000Z",
      });
      addReward({
        userId: base.user.id,
        xpAmount: 50,
        referenceId: 2,
        eventType: schema.RewardEventType.CourseCompleted,
        awardedAt: "2026-04-02T12:00:00.000Z",
      });

      expect(
        getGamificationSummaryForUser(
          base.user.id,
          new Date("2026-04-04T12:00:00.000Z")
        )
      ).toMatchObject({
        totalXp: 60,
        currentStreak: 0,
        longestStreak: 1,
        currentStreakProtected: false,
      });
    });

    it("uses one automatic grace day to protect a streak after exactly one missed day", () => {
      addReward({
        userId: base.user.id,
        xpAmount: 10,
        referenceId: 1,
        awardedAt: "2026-05-01T12:00:00.000Z",
      });
      addReward({
        userId: base.user.id,
        xpAmount: 25,
        referenceId: 2,
        eventType: schema.RewardEventType.QuizPassed,
        awardedAt: "2026-05-02T12:00:00.000Z",
      });
      addReward({
        userId: base.user.id,
        xpAmount: 10,
        referenceId: 3,
        awardedAt: "2026-05-04T12:00:00.000Z",
      });

      expect(
        getGamificationSummaryForUser(
          base.user.id,
          new Date("2026-05-05T12:00:00.000Z")
        )
      ).toMatchObject({
        currentStreak: 3,
        longestStreak: 3,
        currentStreakProtected: true,
      });
    });

    it("breaks the current streak when the rolling grace day has already been used", () => {
      addReward({
        userId: base.user.id,
        xpAmount: 10,
        referenceId: 1,
        awardedAt: "2026-06-01T12:00:00.000Z",
      });
      addReward({
        userId: base.user.id,
        xpAmount: 10,
        referenceId: 2,
        awardedAt: "2026-06-03T12:00:00.000Z",
      });
      addReward({
        userId: base.user.id,
        xpAmount: 10,
        referenceId: 3,
        awardedAt: "2026-06-05T12:00:00.000Z",
      });

      expect(
        getGamificationSummaryForUser(
          base.user.id,
          new Date("2026-06-06T12:00:00.000Z")
        )
      ).toMatchObject({
        currentStreak: 1,
        longestStreak: 2,
        currentStreakProtected: false,
      });
    });

    it("does not invent a current streak when the last activity is stale", () => {
      addReward({
        userId: base.user.id,
        xpAmount: 10,
        referenceId: 1,
        awardedAt: "2026-07-01T12:00:00.000Z",
      });
      addReward({
        userId: base.user.id,
        xpAmount: 10,
        referenceId: 2,
        awardedAt: "2026-07-02T12:00:00.000Z",
      });

      expect(
        getGamificationSummaryForUser(
          base.user.id,
          new Date("2026-07-06T12:00:00.000Z")
        )
      ).toMatchObject({
        currentStreak: 0,
        longestStreak: 2,
        currentStreakProtected: false,
      });
    });
  });
});
