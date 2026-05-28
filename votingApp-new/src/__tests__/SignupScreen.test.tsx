import { describe, expect, it } from "vitest";
import { validateClaimedAge } from "../utils/dobSignup";

const EMAIL_REGEX =
  /^[a-zA-Z0-9.a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9]+\.[a-zA-Z]+$/;

/** Mirrors SignupScreen.runValidation rules (unit-level, no RN render). */
function validateSignupFields(input: {
  name: string;
  email: string;
  age: string;
  password: string;
}) {
  const errors: Record<string, string> = {};
  if (!input.name.trim()) errors.name = "signup.fieldNameRequired";
  const em = input.email.trim();
  if (!em) errors.email = "signup.fieldEmailRequired";
  else if (!EMAIL_REGEX.test(em)) errors.email = "signup.fieldEmailInvalid";
  const ageCode = validateClaimedAge(input.age);
  if (ageCode) errors.age = `signup.age.${ageCode}`;
  if (!input.password) errors.password = "signup.fieldPasswordRequired";
  return errors;
}

describe("SignupScreen validation", () => {
  it("requires name, email, age, password", () => {
    const errors = validateSignupFields({
      name: "",
      email: "",
      age: "",
      password: "",
    });
    expect(errors.name).toBeDefined();
    expect(errors.email).toBeDefined();
    expect(errors.age).toBeDefined();
    expect(errors.password).toBeDefined();
  });

  it("accepts valid signup fields", () => {
    const errors = validateSignupFields({
      name: "Mario",
      email: "mario@example.com",
      age: "25",
      password: "Secret123!",
    });
    expect(Object.keys(errors)).toHaveLength(0);
  });
});
