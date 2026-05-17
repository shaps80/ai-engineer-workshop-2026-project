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

import { enrollUser } from "~/services/enrollmentService";
import { markLessonComplete } from "~/services/progressService";
import { action } from "./courses.$slug.lessons.$lessonId";

function createModuleWithLessons(courseId: number, lessonCount: number) {
  const mod = testDb
    .insert(schema.modules)
    .values({
      courseId,
      title: "Module 1",
      position: 1,
    })
    .returning()
    .get();

  return Array.from({ length: lessonCount }, (_, index) =>
    testDb
      .insert(schema.lessons)
      .values({
        moduleId: mod.id,
        title: `Lesson ${index + 1}`,
        position: index + 1,
      })
      .returning()
      .get()
  );
}

async function createMarkCompleteRequest(userId: number, lessonId: number) {
  const url = `http://localhost/courses/test-course/lessons/${lessonId}`;
  const cookie = await setCurrentUserId(new Request(url), userId);
  const formData = new FormData();
  formData.set("intent", "mark-complete");

  return new Request(url, {
    method: "POST",
    headers: { Cookie: cookie },
    body: formData,
  });
}

describe("lesson route action", () => {
  beforeEach(() => {
    testDb = createTestDb();
    base = seedBaseData(testDb);
  });

  it("returns course completion feedback when final lesson completion earns course XP", async () => {
    const lessons = createModuleWithLessons(base.course.id, 2);
    enrollUser(base.user.id, base.course.id, false, false);
    markLessonComplete(base.user.id, lessons[0].id);

    const result = await action({
      request: await createMarkCompleteRequest(base.user.id, lessons[1].id),
      params: { slug: base.course.slug, lessonId: String(lessons[1].id) },
      context: {},
    } as Parameters<typeof action>[0]);

    expect(result).toMatchObject({
      success: true,
      rewardFeedbacks: [
        { xp: 10, message: "+10 XP · Lesson complete" },
        { xp: 50, message: "+50 XP · Course complete" },
      ],
    });
  });
});
