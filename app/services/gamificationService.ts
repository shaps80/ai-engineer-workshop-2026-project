import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "~/db";
import { rewardEvents, RewardEventType } from "~/db/schema";

export const LESSON_COMPLETION_XP = 10;
export const LESSON_COMPLETION_FEEDBACK = "+10 XP · Lesson complete";
export const QUIZ_PASS_XP = 25;
export const QUIZ_PASS_FEEDBACK = "+25 XP · Quiz passed";
export const COURSE_COMPLETION_XP = 50;
export const COURSE_COMPLETION_FEEDBACK = "+50 XP · Course complete";
export const XP_PER_LEVEL = 100;

export type GamificationRank =
  | "Starter"
  | "Builder"
  | "Practitioner"
  | "Specialist"
  | "Expert"
  | "Master";

export type GamificationSummary = {
  totalXp: number;
  level: number;
  rank: GamificationRank;
  xpToNextLevel: number;
  currentLevelXp: number;
  xpPerLevel: number;
  levelProgressPercent: number;
};

function getRankForLevel(level: number): GamificationRank {
  if (level >= 6) return "Master";

  const ranksByLevel: Record<number, GamificationRank> = {
    1: "Starter",
    2: "Builder",
    3: "Practitioner",
    4: "Specialist",
    5: "Expert",
  };

  return ranksByLevel[level] ?? "Starter";
}

function summarizeLifetimeXp(totalXp: number): GamificationSummary {
  const normalizedXp = Math.max(0, totalXp);
  const level = Math.floor(normalizedXp / XP_PER_LEVEL) + 1;
  const currentLevelXp = normalizedXp % XP_PER_LEVEL;

  return {
    totalXp: normalizedXp,
    level,
    rank: getRankForLevel(level),
    xpToNextLevel: XP_PER_LEVEL - currentLevelXp,
    currentLevelXp,
    xpPerLevel: XP_PER_LEVEL,
    levelProgressPercent: Math.round((currentLevelXp / XP_PER_LEVEL) * 100),
  };
}

export function getRewardEventsForUser(userId: number) {
  return db
    .select()
    .from(rewardEvents)
    .where(eq(rewardEvents.userId, userId))
    .orderBy(desc(rewardEvents.awardedAt), desc(rewardEvents.id))
    .all();
}

export function getGamificationSummaryForUser(
  userId: number
): GamificationSummary {
  const result = db
    .select({
      totalXp: sql<number>`coalesce(sum(${rewardEvents.xpAmount}), 0)`,
    })
    .from(rewardEvents)
    .where(eq(rewardEvents.userId, userId))
    .get();

  return summarizeLifetimeXp(Number(result?.totalXp ?? 0));
}

export function awardLessonCompletionReward(userId: number, lessonId: number) {
  const reward = db
    .insert(rewardEvents)
    .values({
      userId,
      eventType: RewardEventType.LessonCompleted,
      xpAmount: LESSON_COMPLETION_XP,
      referenceId: lessonId,
    })
    .onConflictDoNothing({
      target: [
        rewardEvents.userId,
        rewardEvents.eventType,
        rewardEvents.referenceId,
      ],
    })
    .returning()
    .get();

  return {
    reward:
      reward ??
      db
        .select()
        .from(rewardEvents)
        .where(
          and(
            eq(rewardEvents.userId, userId),
            eq(rewardEvents.eventType, RewardEventType.LessonCompleted),
            eq(rewardEvents.referenceId, lessonId)
          )
        )
        .get(),
    newlyAwarded: reward !== undefined,
  };
}

export function awardQuizPassReward(userId: number, quizId: number) {
  const reward = db
    .insert(rewardEvents)
    .values({
      userId,
      eventType: RewardEventType.QuizPassed,
      xpAmount: QUIZ_PASS_XP,
      referenceId: quizId,
    })
    .onConflictDoNothing({
      target: [
        rewardEvents.userId,
        rewardEvents.eventType,
        rewardEvents.referenceId,
      ],
    })
    .returning()
    .get();

  return {
    reward:
      reward ??
      db
        .select()
        .from(rewardEvents)
        .where(
          and(
            eq(rewardEvents.userId, userId),
            eq(rewardEvents.eventType, RewardEventType.QuizPassed),
            eq(rewardEvents.referenceId, quizId)
          )
        )
        .get(),
    newlyAwarded: reward !== undefined,
  };
}

export function awardCourseCompletionReward(userId: number, courseId: number) {
  const reward = db
    .insert(rewardEvents)
    .values({
      userId,
      eventType: RewardEventType.CourseCompleted,
      xpAmount: COURSE_COMPLETION_XP,
      referenceId: courseId,
    })
    .onConflictDoNothing({
      target: [
        rewardEvents.userId,
        rewardEvents.eventType,
        rewardEvents.referenceId,
      ],
    })
    .returning()
    .get();

  return {
    reward:
      reward ??
      db
        .select()
        .from(rewardEvents)
        .where(
          and(
            eq(rewardEvents.userId, userId),
            eq(rewardEvents.eventType, RewardEventType.CourseCompleted),
            eq(rewardEvents.referenceId, courseId)
          )
        )
        .get(),
    newlyAwarded: reward !== undefined,
  };
}
