import { describe, expect, it } from "vitest";

import {
  advancedModeForBrand,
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

  it("derives advanced mode from the role and switches the brand", () => {
    expect(advancedModeForBrand("gaia")).toBe(false);
    expect(advancedModeForBrand("gaia-tutor")).toBe(true);
    expect(advancedModeForBrand("chat-ai")).toBeNull();
    expect(brandForCourseRole("trainer")).toBe("gaia-tutor");
    expect(brandForCourseRole("student")).toBe("gaia");
  });
});
