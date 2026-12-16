import { z } from "zod";

const EnvSchema = z.object({
  apiBaseUrl: z.url(),
  aegraUrl: z.url(),
});

function readEnv() {
  const parsed = EnvSchema.safeParse({
    apiBaseUrl: process.env.NEXT_PUBLIC_API_BASE_URL,
    aegraUrl:
      process.env.NEXT_PUBLIC_AEGRA_URL?.trim() || "http://localhost:2026",
  });
  if (!parsed.success) {
    throw new Error(
      "Set NEXT_PUBLIC_API_BASE_URL and NEXT_PUBLIC_AEGRA_URL (or rely on the Aegra default).",
    );
  }
  return Object.freeze(parsed.data);
}

export const env = readEnv();
