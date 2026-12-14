import { describe, expect, it } from "vitest";

import {
  brandForCourseRole,
  courseRoleForBrand,
  courseRoleFromUser,
} from "../courseRoles";

describe("course roles", () => {
  it("maps the GAIA brands to a role", () => {
    expect(courseRoleForBrand("gaia")).toBe("student");
    expect(courseRoleForBrand("gaia-tutor")).toBe("trainer");
    expect(courseRoleForBrand("chat-ai")).toBeNull();
  });

  it("lets the profile outrank the brand", () => {
    expect(courseRoleFromUser({ course_role: "trainer" }, "gaia")).toBe(
      "trainer",
    );
    expect(courseRoleFromUser({ courseRole: "TEACHER" }, "gaia")).toBe(
      "trainer",
    );
    expect(courseRoleFromUser({ course_role: "student" }, "gaia-tutor")).toBe(
      "student",
    );
    expect(courseRoleFromUser({}, "gaia-tutor")).toBe("trainer");
    expect(courseRoleFromUser(null, "chat-ai")).toBeNull();
  });

  it("switches the brand for a course role", () => {
    expect(brandForCourseRole("trainer")).toBe("gaia-tutor");
    expect(brandForCourseRole("student")).toBe("gaia");
  });
});
