import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { createTestDb, seedBaseData } from "~/test/setup";
import * as schema from "~/db/schema";

let testDb: ReturnType<typeof createTestDb>;
let base: ReturnType<typeof seedBaseData>;

vi.mock("~/db", () => ({
  get db() {
    return testDb;
  },
}));

import { computeResult, getScore } from "./quizScoringService";
import { getRewardEventsForUser } from "./gamificationService";
import { getAttemptsByUser, getBestAttempt } from "./quizService";

function createQuizFixture({
  passingScore,
  questionCount,
}: {
  passingScore: number;
  questionCount: number;
}) {
  const module = testDb
    .insert(schema.modules)
    .values({
      courseId: base.course.id,
      title: "Quiz Module",
      position: 1,
    })
    .returning()
    .get();

  const lesson = testDb
    .insert(schema.lessons)
    .values({
      moduleId: module.id,
      title: "Quiz Lesson",
      position: 1,
    })
    .returning()
    .get();

  const quiz = testDb
    .insert(schema.quizzes)
    .values({
      lessonId: lesson.id,
      title: "Scored Quiz",
      passingScore,
    })
    .returning()
    .get();

  const questions = [];
  for (let index = 0; index < questionCount; index++) {
    const question = testDb
      .insert(schema.quizQuestions)
      .values({
        quizId: quiz.id,
        questionText: `Question ${index + 1}`,
        questionType: schema.QuestionType.MultipleChoice,
        position: index + 1,
      })
      .returning()
      .get();

    const correctOption = testDb
      .insert(schema.quizOptions)
      .values({
        questionId: question.id,
        optionText: "Correct",
        isCorrect: true,
      })
      .returning()
      .get();

    const incorrectOption = testDb
      .insert(schema.quizOptions)
      .values({
        questionId: question.id,
        optionText: "Incorrect",
        isCorrect: false,
      })
      .returning()
      .get();

    questions.push({ question, correctOption, incorrectOption });
  }

  return { quiz, questions };
}

function answersForCorrectCount(
  questions: ReturnType<typeof createQuizFixture>["questions"],
  correctCount: number
) {
  return Object.fromEntries(
    questions.map(({ question, correctOption, incorrectOption }, index) => [
      question.id,
      index < correctCount ? correctOption.id : incorrectOption.id,
    ])
  );
}

function answerArrayForCorrectCount(
  questions: ReturnType<typeof createQuizFixture>["questions"],
  correctCount: number
) {
  return questions.map(
    ({ question, correctOption, incorrectOption }, index) => ({
      questionId: question.id,
      selectedOptionId:
        index < correctCount ? correctOption.id : incorrectOption.id,
    })
  );
}

describe("quizScoringService", () => {
  beforeEach(() => {
    testDb = createTestDb();
    base = seedBaseData(testDb);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe("getScore", () => {
    it("uses the quiz's configured passing score", () => {
      const { quiz, questions } = createQuizFixture({
        passingScore: 0.8,
        questionCount: 4,
      });

      expect(
        getScore(quiz.id, answerArrayForCorrectCount(questions, 3))
      ).toMatchObject({
        score: 0.75,
        passed: false,
      });
    });
  });

  describe("computeResult", () => {
    it("uses the quiz's configured passing score when recording pass or fail", () => {
      const { quiz, questions } = createQuizFixture({
        passingScore: 0.8,
        questionCount: 4,
      });

      const result = computeResult(
        base.user.id,
        quiz.id,
        answersForCorrectCount(questions, 3)
      );

      expect(result).toMatchObject({
        score: 0.75,
        passed: false,
        totalCorrect: 3,
        totalQuestions: 4,
      });
      expect(getBestAttempt(base.user.id, quiz.id)).toMatchObject({
        score: 0.75,
        passed: false,
      });
    });

    it("records failed attempts without XP rewards or feedback", () => {
      const { quiz, questions } = createQuizFixture({
        passingScore: 0.8,
        questionCount: 4,
      });

      const result = computeResult(
        base.user.id,
        quiz.id,
        answersForCorrectCount(questions, 3)
      );

      expect(result).toMatchObject({
        score: 0.75,
        passed: false,
        rewardFeedback: null,
      });
      expect(getRewardEventsForUser(base.user.id)).toEqual([]);
    });

    it("awards quiz pass XP and feedback on the first passing attempt", () => {
      const { quiz, questions } = createQuizFixture({
        passingScore: 0.75,
        questionCount: 4,
      });

      const result = computeResult(
        base.user.id,
        quiz.id,
        answersForCorrectCount(questions, 3)
      );

      expect(result).toMatchObject({
        score: 0.75,
        passed: true,
        rewardFeedback: {
          xp: 25,
          message: "+25 XP · Quiz passed",
        },
      });

      const rewards = getRewardEventsForUser(base.user.id);
      expect(rewards).toHaveLength(1);
      expect(rewards[0]).toMatchObject({
        userId: base.user.id,
        eventType: schema.RewardEventType.QuizPassed,
        xpAmount: 25,
        referenceId: quiz.id,
      });
    });

    it("returns current streak status with first-time quiz pass feedback", () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2026-08-04T10:00:00.000Z"));
      testDb
        .insert(schema.rewardEvents)
        .values([
          {
            userId: base.user.id,
            eventType: schema.RewardEventType.LessonCompleted,
            xpAmount: 10,
            referenceId: 9101,
            awardedAt: "2026-08-01T10:00:00.000Z",
          },
          {
            userId: base.user.id,
            eventType: schema.RewardEventType.QuizPassed,
            xpAmount: 25,
            referenceId: 9102,
            awardedAt: "2026-08-02T10:00:00.000Z",
          },
        ])
        .run();
      const { quiz, questions } = createQuizFixture({
        passingScore: 0.75,
        questionCount: 4,
      });

      const result = computeResult(
        base.user.id,
        quiz.id,
        answersForCorrectCount(questions, 3)
      );

      expect(result).toMatchObject({
        passed: true,
        rewardFeedback: {
          xp: 25,
          message: "+25 XP · Quiz passed",
        },
        streakStatus: {
          currentStreak: 3,
          longestStreak: 3,
          protected: true,
          message: "3-day streak · protected",
        },
      });
    });

    it("does not duplicate quiz pass XP or feedback on passing retakes", () => {
      const { quiz, questions } = createQuizFixture({
        passingScore: 0.75,
        questionCount: 4,
      });

      const firstPass = computeResult(
        base.user.id,
        quiz.id,
        answersForCorrectCount(questions, 3)
      );
      const retake = computeResult(
        base.user.id,
        quiz.id,
        answersForCorrectCount(questions, 4)
      );

      expect(firstPass).toMatchObject({
        passed: true,
        rewardFeedback: {
          xp: 25,
          message: "+25 XP · Quiz passed",
        },
      });
      expect(retake).toMatchObject({
        score: 1,
        passed: true,
        rewardFeedback: null,
      });
      expect(getRewardEventsForUser(base.user.id)).toHaveLength(1);
      expect(getAttemptsByUser(base.user.id, quiz.id)).toHaveLength(2);
      expect(getBestAttempt(base.user.id, quiz.id)).toMatchObject({
        score: 1,
        passed: true,
      });
    });

    it("awards quiz pass XP exactly once after earlier failed attempts", () => {
      const { quiz, questions } = createQuizFixture({
        passingScore: 0.75,
        questionCount: 4,
      });

      const failedAttempt = computeResult(
        base.user.id,
        quiz.id,
        answersForCorrectCount(questions, 2)
      );
      const firstPass = computeResult(
        base.user.id,
        quiz.id,
        answersForCorrectCount(questions, 3)
      );

      expect(failedAttempt).toMatchObject({
        score: 0.5,
        passed: false,
        rewardFeedback: null,
      });
      expect(firstPass).toMatchObject({
        score: 0.75,
        passed: true,
        rewardFeedback: {
          xp: 25,
          message: "+25 XP · Quiz passed",
        },
      });

      const rewards = getRewardEventsForUser(base.user.id);
      expect(rewards).toHaveLength(1);
      expect(rewards[0]).toMatchObject({
        eventType: schema.RewardEventType.QuizPassed,
        xpAmount: 25,
        referenceId: quiz.id,
      });
      expect(getAttemptsByUser(base.user.id, quiz.id)).toHaveLength(2);
      expect(getBestAttempt(base.user.id, quiz.id)).toMatchObject({
        score: 0.75,
        passed: true,
      });
    });
  });
});
