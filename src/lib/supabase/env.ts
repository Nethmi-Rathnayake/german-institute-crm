import { z } from "zod";

const schema = z.object({
  url: z.url(),
  publishableKey: z.string().min(1),
});

/** Validated on use, so the app builds and runs before Supabase is configured. */
export function getSupabaseEnv() {
  const result = schema.safeParse({
    // Next.js only inlines NEXT_PUBLIC_ variables that are referenced literally.
    url: process.env.NEXT_PUBLIC_SUPABASE_URL,
    publishableKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  });

  if (!result.success) {
    throw new Error(
      "Supabase is not configured. Copy .env.example to .env.local and set both values.",
    );
  }
  return result.data;
}
