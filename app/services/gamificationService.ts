import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "~/db";
import {
  lessonProgress,
  quizAttempts,
  enrollments,
  rewardEvents,
  users,
  LessonProgressStatus,
  RewardEventType,
  UserRole,
} from "~/db/schema";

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
  currentStreak: number;
  longestStreak: number;
  currentStreakProtected: boolean;
};

export type StreakStatus = {
  currentStreak: number;
  longestStreak: number;
  protected: boolean;
  message: string;
};

export type HistoricalRewardBackfillResult = {
  lessonRewardsCreated: number;
  quizRewardsCreated: number;
  courseRewardsCreated: number;
  totalRewardsCreated: number;
};

const MS_PER_UTC_DAY = 24 * 60 * 60 * 1000;
const QUALIFYING_STREAK_EVENTS = [
  RewardEventType.LessonCompleted,
  RewardEventType.QuizPassed,
];
const UNKNOWN_HISTORICAL_REWARD_TIMESTAMP = "1970-01-01T00:00:00.000Z";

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

function summarizeLifetimeXp(totalXp: number) {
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

function toUtcDayNumber(value: string | Date) {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return null;

  return Math.floor(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) /
      MS_PER_UTC_DAY
  );
}

function canUseGraceDay(protectedDays: number[], missedDay: number) {
  return protectedDays.every((protectedDay) => missedDay - protectedDay >= 7);
}

function calculateStreakSummary(activityDays: number[], asOf: Date) {
  const asOfDay = toUtcDayNumber(asOf);
  if (asOfDay === null) {
    return {
      currentStreak: 0,
      longestStreak: 0,
      currentStreakProtected: false,
    };
  }

  const days = activityDays.filter((day) => day <= asOfDay);
  if (days.length === 0) {
    return {
      currentStreak: 0,
      longestStreak: 0,
      currentStreakProtected: false,
    };
  }

  let longestStreak = 1;
  let currentStreak = 1;
  let currentProtectedDays: number[] = [];
  let currentStreakProtected = false;

  for (let i = 1; i < days.length; i++) {
    const previousDay = days[i - 1];
    const day = days[i];
    const gap = day - previousDay;

    if (gap === 1) {
      currentStreak += 1;
    } else if (gap === 2 && canUseGraceDay(currentProtectedDays, day - 1)) {
      currentStreak += 1;
      currentProtectedDays.push(day - 1);
      currentStreakProtected = true;
    } else {
      currentStreak = 1;
      currentProtectedDays = [];
      currentStreakProtected = false;
    }

    longestStreak = Math.max(longestStreak, currentStreak);
  }

  const lastActivityDay = days[days.length - 1];
  const daysSinceLastActivity = asOfDay - lastActivityDay;

  if (daysSinceLastActivity <= 1) {
    return {
      currentStreak,
      longestStreak,
      currentStreakProtected,
    };
  }

  if (
    daysSinceLastActivity === 2 &&
    canUseGraceDay(currentProtectedDays, lastActivityDay + 1)
  ) {
    return {
      currentStreak,
      longestStreak,
      currentStreakProtected: true,
    };
  }

  return {
    currentStreak: 0,
    longestStreak,
    currentStreakProtected: false,
  };
}

function getQualifyingActivityDaysForUser(userId: number) {
  const rows = db
    .select({ awardedAt: rewardEvents.awardedAt })
    .from(rewardEvents)
    .where(
      and(
        eq(rewardEvents.userId, userId),
        inArray(rewardEvents.eventType, QUALIFYING_STREAK_EVENTS)
      )
    )
    .orderBy(asc(rewardEvents.awardedAt), asc(rewardEvents.id))
    .all();

  const activityDays = new Set<number>();
  for (const row of rows) {
    const day = toUtcDayNumber(row.awardedAt);
    if (day !== null) {
      activityDays.add(day);
    }
  }

  return [...activityDays].sort((a, b) => a - b);
}

export function formatStreakStatus(summary: GamificationSummary): StreakStatus {
  const streakLabel = `${summary.currentStreak}-day streak`;
  const message = summary.currentStreakProtected
    ? `${streakLabel} · protected`
    : streakLabel;

  return {
    currentStreak: summary.currentStreak,
    longestStreak: summary.longestStreak,
    protected: summary.currentStreakProtected,
    message,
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
  userId: number,
  asOf = new Date()
): GamificationSummary {
  const result = db
    .select({
      totalXp: sql<number>`coalesce(sum(${rewardEvents.xpAmount}), 0)`,
    })
    .from(rewardEvents)
    .where(eq(rewardEvents.userId, userId))
    .get();

  return {
    ...summarizeLifetimeXp(Number(result?.totalXp ?? 0)),
    ...calculateStreakSummary(getQualifyingActivityDaysForUser(userId), asOf),
  };
}

export function backfillHistoricalRewardEvents(): HistoricalRewardBackfillResult {
  const lessonResult = db.run(sql`
    insert or ignore into reward_events (
      user_id,
      event_type,
      xp_amount,
      reference_id,
      awarded_at
    )
    select
      ${lessonProgress.userId},
      ${RewardEventType.LessonCompleted},
      ${LESSON_COMPLETION_XP},
      ${lessonProgress.lessonId},
      coalesce(
        min(${lessonProgress.completedAt}),
        ${UNKNOWN_HISTORICAL_REWARD_TIMESTAMP}
      )
    from ${lessonProgress}
    inner join ${users} on ${users.id} = ${lessonProgress.userId}
    where ${users.role} = ${UserRole.Student}
      and ${lessonProgress.status} = ${LessonProgressStatus.Completed}
    group by ${lessonProgress.userId}, ${lessonProgress.lessonId}
  `);

  const quizResult = db.run(sql`
    insert or ignore into reward_events (
      user_id,
      event_type,
      xp_amount,
      reference_id,
      awarded_at
    )
    select
      ${quizAttempts.userId},
      ${RewardEventType.QuizPassed},
      ${QUIZ_PASS_XP},
      ${quizAttempts.quizId},
      min(${quizAttempts.attemptedAt})
    from ${quizAttempts}
    inner join ${users} on ${users.id} = ${quizAttempts.userId}
    where ${users.role} = ${UserRole.Student}
      and ${quizAttempts.passed} = 1
    group by ${quizAttempts.userId}, ${quizAttempts.quizId}
  `);

  const courseResult = db.run(sql`
    insert or ignore into reward_events (
      user_id,
      event_type,
      xp_amount,
      reference_id,
      awarded_at
    )
    select
      ${enrollments.userId},
      ${RewardEventType.CourseCompleted},
      ${COURSE_COMPLETION_XP},
      ${enrollments.courseId},
      min(${enrollments.completedAt})
    from ${enrollments}
    inner join ${users} on ${users.id} = ${enrollments.userId}
    where ${users.role} = ${UserRole.Student}
      and ${enrollments.completedAt} is not null
    group by ${enrollments.userId}, ${enrollments.courseId}
  `);

  const lessonRewardsCreated = lessonResult.changes;
  const quizRewardsCreated = quizResult.changes;
  const courseRewardsCreated = courseResult.changes;

  return {
    lessonRewardsCreated,
    quizRewardsCreated,
    courseRewardsCreated,
    totalRewardsCreated:
      lessonRewardsCreated + quizRewardsCreated + courseRewardsCreated,
  };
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
