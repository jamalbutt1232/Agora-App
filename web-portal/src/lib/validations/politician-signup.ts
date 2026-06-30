import { z } from "zod";

export const territoryTypes = [
  "municipality",
  "province",
  "region",
  "national",
] as const;

export const politicianSignupSchema = z.object({
  fullName: z.string().min(2, "Enter your full name"),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Enter a valid email"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128),
  role: z.string().min(2, "Select or enter your role"),
  organization: z.string().min(2, "Enter your organization or institution"),
  territoryType: z.enum(territoryTypes),
  territoryLabel: z.string().min(2, "Enter your territory reference"),
  officialSourceUrl: z
    .string()
    .url("Enter a valid URL")
    .optional()
    .or(z.literal("")),
});

export type PoliticianSignupFormValues = z.infer<typeof politicianSignupSchema>;

export const politicianLoginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1, "Password is required"),
});

export const adminLoginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1, "Password is required"),
});

export type AdminLoginFormValues = z.infer<typeof adminLoginSchema>;
export type PoliticianLoginFormValues = z.infer<typeof politicianLoginSchema>;
