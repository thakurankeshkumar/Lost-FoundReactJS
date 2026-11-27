import { z } from "zod";

export const reportCategories = [
  "Electronics",
  "Documents",
  "Accessories",
  "Bags",
  "Clothing",
  "Jewelry",
  "Pets",
  "Other",
];

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address.").max(254),
  password: z.string().min(1, "Enter your password.").max(72),
});

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(60),
  email: z.string().trim().email("Enter a valid email address.").max(254),
  password: z.string().min(8, "Password must contain at least 8 characters.").max(72),
  confirmPassword: z.string(),
}).refine((form) => form.password === form.confirmPassword, {
  message: "Passwords do not match.",
  path: ["confirmPassword"],
});

export const reportSchema = z.object({
  type: z.enum(["lost", "found"]),
  title: z.string().trim().min(3, "Title must be at least 3 characters.").max(100),
  description: z.string().trim().min(10, "Description must be at least 10 characters.").max(1000),
  category: z.enum(reportCategories, { error: "Select a category." }),
  city: z.string().trim().min(2, "City must be at least 2 characters.").max(80),
  state: z.string().trim().min(2, "State must be at least 2 characters.").max(80),
  incidentDate: z.string().min(1, "Choose the incident date.").refine(
    (value) => !Number.isNaN(Date.parse(value)) && new Date(value) <= new Date(),
    "Incident date cannot be in the future."
  ),
  privateDetails: z.string().trim().min(5, "Add at least 5 characters of private ownership details.").max(1000),
});

export const claimSchema = z.object({
  evidence: z.string().trim().min(10, "Explain ownership in at least 10 characters.").max(1500),
});

export function firstValidationMessage(result) {
  return result.success ? "" : result.error.issues[0]?.message || "Check the form details.";
}
