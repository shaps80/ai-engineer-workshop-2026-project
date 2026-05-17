import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createMemoryRouter, RouterProvider } from "react-router";
import { describe, it, expect, beforeEach, vi } from "vitest";
import { createTestDb, seedBaseData } from "~/test/setup";
import { setCurrentUserId } from "~/lib/session";
import { UserRole, RewardEventType } from "~/db/schema";
import * as schema from "~/db/schema";

let testDb: ReturnType<typeof createTestDb>;
let base: ReturnType<typeof seedBaseData>;

vi.mock("~/db", () => ({
  get db() {
    return testDb;
  },
}));

import { Sidebar } from "~/components/sidebar";
import { loader } from "./layout.app";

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

function createStudent(name: string, email: string) {
  return testDb
    .insert(schema.users)
    .values({
      name,
      email,
      role: UserRole.Student,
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

function renderSidebar(
  props: React.ComponentProps<typeof Sidebar>,
  initialEntry = "/courses"
) {
  const router = createMemoryRouter(
    [
      {
        path: "*",
        element: <Sidebar {...props} />,
      },
    ],
    { initialEntries: [initialEntry] }
  );

  return renderToStaticMarkup(<RouterProvider router={router} />);
}

describe("app layout sidebar gamification", () => {
  beforeEach(() => {
    testDb = createTestDb();
    base = seedBaseData(testDb);
  });

  it("loads compact gamification for only the current student", async () => {
    const otherStudent = createStudent(
      "Other Student",
      "other-layout@example.com"
    );

    addReward(base.user.id, 100, 1);
    addReward(base.user.id, 25, 2);
    addReward(otherStudent.id, 500, 3);

    const result = await loader({
      request: await createAuthenticatedRequest("/courses", base.user.id),
      params: {},
      context: {},
    } as Parameters<typeof loader>[0]);

    expect(result.sidebarGamificationSummary).toEqual({
      level: 2,
      rank: "Builder",
    });
  });

  it("loads a starting summary for a student with no rewards", async () => {
    const result = await loader({
      request: await createAuthenticatedRequest("/courses", base.user.id),
      params: {},
      context: {},
    } as Parameters<typeof loader>[0]);

    expect(result.sidebarGamificationSummary).toEqual({
      level: 1,
      rank: "Starter",
    });
  });

  it("does not load sidebar gamification for non-student users", async () => {
    const admin = testDb
      .insert(schema.users)
      .values({
        name: "Admin User",
        email: "admin-layout@example.com",
        role: UserRole.Admin,
      })
      .returning()
      .get();

    addReward(base.instructor.id, 250, 1);
    addReward(admin.id, 250, 2);

    const instructorResult = await loader({
      request: await createAuthenticatedRequest(
        "/instructor",
        base.instructor.id
      ),
      params: {},
      context: {},
    } as Parameters<typeof loader>[0]);
    const adminResult = await loader({
      request: await createAuthenticatedRequest("/admin/users", admin.id),
      params: {},
      context: {},
    } as Parameters<typeof loader>[0]);

    expect(instructorResult.sidebarGamificationSummary).toBeNull();
    expect(adminResult.sidebarGamificationSummary).toBeNull();
  });

  it("renders student level and rank without disturbing sidebar controls", () => {
    const html = renderSidebar({
      currentUser: {
        id: base.user.id,
        name: base.user.name,
        role: UserRole.Student,
        avatarUrl: null,
      },
      recentCourses: [
        {
          courseId: base.course.id,
          title: base.course.title,
          slug: base.course.slug,
          coverImageUrl: null,
          completedLessons: 1,
          totalLessons: 2,
          progress: 50,
        },
      ],
      isTeamAdmin: true,
      sidebarGamificationSummary: {
        level: 2,
        rank: "Builder",
      },
    });

    expect(html).toContain("Level 2 · Builder");
    expect(html).toContain("Browse Courses");
    expect(html).toContain("Dashboard");
    expect(html).toContain("Team");
    expect(html).toContain("Recent Courses");
    expect(html).toContain(base.course.title);
    expect(html).toContain("50%");
    expect(html).toContain("Dark Mode");
    expect(html).toContain('href="/settings"');
    expect(html).toContain('action="/api/logout"');
  });
});
