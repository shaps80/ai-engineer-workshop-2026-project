import { describe, it, expect, beforeEach, vi } from "vitest";
import { createTestDb, seedBaseData } from "~/test/setup";
import { setCurrentUserId } from "~/lib/session";
import { RewardEventType, TeamMemberRole, UserRole } from "~/db/schema";
import * as schema from "~/db/schema";

let testDb: ReturnType<typeof createTestDb>;
let base: ReturnType<typeof seedBaseData>;

vi.mock("~/db", () => ({
  get db() {
    return testDb;
  },
}));

import { loader as adminUsersLoader } from "./admin.users";
import { loader as instructorCourseLoader } from "./instructor.$courseId";
import { loader as instructorStudentsLoader } from "./instructor.$courseId.students";
import { loader as teamLoader } from "./team";

const GAMIFICATION_KEYS = new Set([
  "gamificationSummary",
  "sidebarGamificationSummary",
  "studentGamificationSummary",
  "totalXp",
  "xp",
  "xpAmount",
  "level",
  "rank",
  "streak",
  "currentStreak",
  "longestStreak",
]);

function expectNoGamificationKeys(value: unknown) {
  const seen = new Set<unknown>();
  const keys: string[] = [];

  function visit(item: unknown) {
    if (!item || typeof item !== "object" || seen.has(item)) return;
    seen.add(item);

    if (Array.isArray(item)) {
      item.forEach(visit);
      return;
    }

    for (const [key, nestedValue] of Object.entries(item)) {
      if (GAMIFICATION_KEYS.has(key)) {
        keys.push(key);
      }
      visit(nestedValue);
    }
  }

  visit(value);
  expect(keys).toEqual([]);
}

function addReward(userId: number, xpAmount: number, referenceId: number) {
  return testDb
    .insert(schema.rewardEvents)
    .values({
      userId,
      eventType: RewardEventType.LessonCompleted,
      xpAmount,
      referenceId,
    })
    .returning()
    .get();
}

function createUser(name: string, email: string, role: UserRole) {
  return testDb
    .insert(schema.users)
    .values({
      name,
      email,
      role,
    })
    .returning()
    .get();
}

async function createAuthenticatedRequest(path: string, userId: number) {
  const url = `http://localhost${path}`;
  const cookie = await setCurrentUserId(new Request(url), userId);

  return new Request(url, {
    headers: { Cookie: cookie },
  });
}

describe("gamification role boundaries", () => {
  beforeEach(() => {
    testDb = createTestDb();
    base = seedBaseData(testDb);
  });

  it("keeps gamification out of instructor course and student-roster data", async () => {
    testDb
      .insert(schema.enrollments)
      .values({
        userId: base.user.id,
        courseId: base.course.id,
      })
      .run();
    addReward(base.user.id, 300, 1);

    const courseResult = await instructorCourseLoader({
      request: await createAuthenticatedRequest(
        `/instructor/${base.course.id}`,
        base.instructor.id
      ),
      params: { courseId: String(base.course.id) },
      context: {},
    } as Parameters<typeof instructorCourseLoader>[0]);

    const rosterResult = await instructorStudentsLoader({
      request: await createAuthenticatedRequest(
        `/instructor/${base.course.id}/students`,
        base.instructor.id
      ),
      params: { courseId: String(base.course.id) },
      context: {},
    } as Parameters<typeof instructorStudentsLoader>[0]);

    expectNoGamificationKeys(courseResult);
    expectNoGamificationKeys(rosterResult);
  });

  it("keeps gamification out of admin user-management data", async () => {
    const admin = createUser(
      "Admin User",
      "admin-boundary@example.com",
      UserRole.Admin
    );
    addReward(base.user.id, 450, 1);

    const result = await adminUsersLoader({
      request: await createAuthenticatedRequest("/admin/users", admin.id),
      params: {},
      context: {},
    } as Parameters<typeof adminUsersLoader>[0]);

    expectNoGamificationKeys(result);
  });

  it("keeps gamification out of team-admin data", async () => {
    const redeemedStudent = createUser(
      "Redeemed Student",
      "redeemed-boundary@example.com",
      UserRole.Student
    );
    const team = testDb.insert(schema.teams).values({}).returning().get();
    const purchase = testDb
      .insert(schema.purchases)
      .values({
        userId: base.user.id,
        courseId: base.course.id,
        pricePaid: 10000,
        country: "US",
      })
      .returning()
      .get();

    testDb
      .insert(schema.teamMembers)
      .values({
        teamId: team.id,
        userId: base.user.id,
        role: TeamMemberRole.Admin,
      })
      .run();
    testDb
      .insert(schema.coupons)
      .values({
        teamId: team.id,
        courseId: base.course.id,
        purchaseId: purchase.id,
        code: "TEAM-BOUNDARY-CODE",
        redeemedByUserId: redeemedStudent.id,
        redeemedAt: new Date().toISOString(),
      })
      .run();
    addReward(redeemedStudent.id, 600, 1);

    const result = await teamLoader({
      request: await createAuthenticatedRequest("/team", base.user.id),
      params: {},
      context: {},
    } as Parameters<typeof teamLoader>[0]);

    expectNoGamificationKeys(result);
  });
});
