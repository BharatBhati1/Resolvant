import { describe, expect, it } from "vitest";

import { signInSchema, signUpSchema } from "@/lib/validations/auth";

describe("signUpSchema", () => {
  const validSignUpData = {
    name: "John Doe",
    email: "john@example.com",
    password: "SecurePass123",
    confirmPassword: "SecurePass123",
  };

  it("accepts valid registration data", () => {
    const result = signUpSchema.safeParse(validSignUpData);

    expect(result.success).toBe(true);
  });

  it("rejects names shorter than 3 characters", () => {
    const result = signUpSchema.safeParse({
      ...validSignUpData,
      name: "J",
    });

    expect(result.success).toBe(false);
  });

  it("rejects invalid email addresses", () => {
    const result = signUpSchema.safeParse({
      ...validSignUpData,
      email: "invalid-email",
    });

    expect(result.success).toBe(false);
  });

  it("rejects passwords shorter than 8 characters", () => {
    const result = signUpSchema.safeParse({
      ...validSignUpData,
      password: "short",
      confirmPassword: "short",
    });

    expect(result.success).toBe(false);
  });

  it("rejects mismatched passwords", () => {
    const result = signUpSchema.safeParse({
      ...validSignUpData,
      confirmPassword: "DifferentPass123",
    });

    expect(result.success).toBe(false);
  });

  it("rejects missing password confirmation", () => {
    const data = {
      name: validSignUpData.name,
      email: validSignUpData.email,
      password: validSignUpData.password,
    };

    const result = signUpSchema.safeParse(data);

    expect(result.success).toBe(false);
  });

  it("trims whitespace from names and emails", () => {
    const result = signUpSchema.safeParse({
      ...validSignUpData,
      name: "  John Doe  ",
      email: "  john@example.com  ",
    });

    expect(result.success).toBe(true);

    if (result.success) {
      expect(result.data.name).toBe("John Doe");
      expect(result.data.email).toBe("john@example.com");
    }
  });
});

describe("signInSchema", () => {
  it("accepts valid login data", () => {
    const result = signInSchema.safeParse({
      email: "john@example.com",
      password: "SecurePass123",
    });

    expect(result.success).toBe(true);
  });

  it("rejects missing passwords", () => {
    const result = signInSchema.safeParse({
      email: "john@example.com",
      password: "",
    });

    expect(result.success).toBe(false);
  });

  it("rejects invalid email addresses", () => {
    const result = signInSchema.safeParse({
      email: "invalid-email",
      password: "SecurePass123",
    });

    expect(result.success).toBe(false);
  });

  it("rejects passwords longer than 128 characters", () => {
    const result = signInSchema.safeParse({
      email: "john@example.com",
      password: "a".repeat(129),
    });

    expect(result.success).toBe(false);
  });
});
