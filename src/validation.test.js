import { describe, expect, it } from "vitest";
import { claimSchema, loginSchema, registerSchema, reportSchema } from "./validation";

describe("form validation", () => {
  it("accepts valid login details and rejects malformed email", () => {
    expect(loginSchema.safeParse({ email: "person@example.com", password: "pass" }).success).toBe(true);
    expect(loginSchema.safeParse({ email: "not-an-email", password: "pass" }).success).toBe(false);
  });

  it("requires matching registration passwords", () => {
    const form = { name: "A Person", email: "person@example.com", password: "long-password", confirmPassword: "different" };
    expect(registerSchema.safeParse(form).success).toBe(false);
    expect(registerSchema.safeParse({ ...form, confirmPassword: form.password }).success).toBe(true);
  });

  it("enforces report and ownership-evidence minimums", () => {
    const report = {
      type: "lost", title: "Phone", description: "Black phone with a case",
      category: "Electronics", city: "Delhi", state: "Delhi",
      incidentDate: "2026-01-01", privateDetails: "Small scratch on back",
    };
    expect(reportSchema.safeParse(report).success).toBe(true);
    expect(reportSchema.safeParse({ ...report, privateDetails: "no" }).success).toBe(false);
    expect(claimSchema.safeParse({ evidence: "I own it" }).success).toBe(false);
    expect(claimSchema.safeParse({ evidence: "It has a small mark on the back" }).success).toBe(true);
  });
});
