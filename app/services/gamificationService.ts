import { and, eq, desc } from "drizzle-orm";
import { db } from "~/db";
import { rewardEvents, RewardEventType } from "~/db/schema";

export const LESSON_COMPLETION_XP = 10;
export const LESSON_COMPLETION_FEEDBACK = "+10 XP · Lesson complete";

export function getRewardEventsForUser(userId: number) {
  return db
    .select()
    .from(rewardEvents)
    .where(eq(rewardEvents.userId, userId))
    .orderBy(desc(rewardEvents.awardedAt), desc(rewardEvents.id))
    .all();
}

export function awardLessonCompletionReward(
  userId: number,
  lessonId: number
) {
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
