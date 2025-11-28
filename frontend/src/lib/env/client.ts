/**
 * @fileoverview Client-safe environment variable access.
 *
 * This module exports only NEXT_PUBLIC_* environment variables that are
 * safe to expose in client bundles. All values are validated at build time
 * and frozen to prevent mutation.
 */

import type { ClientEnv } from "./schema";
import { clientEnvSchema } from "./schema";

/**
 * Extract and validate client-safe environment variables.
 *
 * @returns Validated client environment object
 * @throws Error if validation fails
 */
function validateClientEnv(): ClientEnv {
  // Extract NEXT_PUBLIC_ variables from process.env
  const rawEnv = {
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    NEXT_PUBLIC_APP_NAME: process.env.NEXT_PUBLIC_APP_NAME,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
    NEXT_PUBLIC_BASE_PATH: process.env.NEXT_PUBLIC_BASE_PATH,
    NEXT_PUBLIC_OTEL_EXPORTER_OTLP_ENDPOINT: process.env.NEXT_PUBLIC_OTEL_EXPORTER_OTLP_ENDPOINT,
    NEXT_PUBLIC_SUPABASE_PROJECT_REF: process.env.NEXT_PUBLIC_SUPABASE_PROJECT_REF,
    NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_API_KEY: process.env.NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_API_KEY,
  };

  console.log('🔍 Raw client env check:', {
    hasSupabaseUrl: !!rawEnv.NEXT_PUBLIC_SUPABASE_URL,
    hasSupabaseKey: !!rawEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    nodeEnv: process.env.NODE_ENV,
  });

  try {
    return clientEnvSchema.parse(rawEnv);
  } catch (error) {
    // Developmentda fallback values bilan ishlash
    if (process.env.NODE_ENV === "development") {
      console.error('❌ Client environment validation failed, using fallback values for development');
      
      if (error instanceof Error && "issues" in error) {
        const zodError = error as { issues: Array<{ path: string[]; message: string }> };
        zodError.issues.forEach(issue => {
          console.error(`  - ${issue.path.join(".")}: ${issue.message}`);
        });
      }

      // Fallback values - development uchun
      return {
        NEXT_PUBLIC_SUPABASE_URL: rawEnv.NEXT_PUBLIC_SUPABASE_URL || "https://qrbdawizmxrxreghpjzh.supabase.co",
        NEXT_PUBLIC_SUPABASE_ANON_KEY: rawEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFyYmRhd2l6bXhyeHJlZ2hwanpoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjQyNTQ1NjEsImV4cCI6MjA3OTgzMDU2MX0.Vyld9F81wlbqXasHnqRNm8gjJmO1JlHWlGaKWKOOB9M",
        NEXT_PUBLIC_APP_NAME: rawEnv.NEXT_PUBLIC_APP_NAME || "TripSage",
        NEXT_PUBLIC_SITE_URL: rawEnv.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
        NEXT_PUBLIC_API_URL: rawEnv.NEXT_PUBLIC_API_URL || "http://localhost:3000",
        NEXT_PUBLIC_BASE_PATH: rawEnv.NEXT_PUBLIC_BASE_PATH || "",
        NEXT_PUBLIC_OTEL_EXPORTER_OTLP_ENDPOINT: rawEnv.NEXT_PUBLIC_OTEL_EXPORTER_OTLP_ENDPOINT || "http://localhost:4318/v1/traces",
        NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_API_KEY: rawEnv.NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_API_KEY,
      };
    }

    // Productionda error throw qilish
    if (error instanceof Error && "issues" in error) {
      const zodError = error as { issues: Array<{ path: string[]; message: string }> };
      const errors = zodError.issues.map(
        (issue) => `${issue.path.join(".")}: ${issue.message}`
      );
      throw new Error(`Client environment validation failed:\n${errors.join("\n")}`);
    }
    
    throw error;
  }
}

// Validate and freeze client environment at module load
const publicEnvValue = Object.freeze(validateClientEnv());

console.log('✅ Client env initialized:', {
  appName: publicEnvValue.NEXT_PUBLIC_APP_NAME,
  hasSupabaseConfig: !!publicEnvValue.NEXT_PUBLIC_SUPABASE_URL && !!publicEnvValue.NEXT_PUBLIC_SUPABASE_ANON_KEY,
});

/**
 * Get validated client environment variables.
 *
 * @returns Frozen client environment object
 */
export function getClientEnv(): ClientEnv {
  return publicEnvValue;
}

/**
 * Get a specific client environment variable by key.
 *
 * @param key - Environment variable key (must be NEXT_PUBLIC_*)
 * @returns Environment variable value
 * @throws Error if key is missing or invalid
 */
export function getClientEnvVar<T extends keyof ClientEnv>(key: T): ClientEnv[T] {
  const value = publicEnvValue[key];
  if (value === undefined || value === "") {
    throw new Error(`Client environment variable ${String(key)} is not defined`);
  }
  return value;
}

/**
 * Get client environment variable with fallback.
 *
 * @param key - Environment variable key
 * @param fallback - Fallback value if key is missing
 * @returns Environment variable value or fallback
 */
export function getClientEnvVarWithFallback<T extends keyof ClientEnv>(
  key: T,
  fallback: ClientEnv[T]
): ClientEnv[T] {
  const value = publicEnvValue[key];
  return value !== undefined && value !== "" ? value : fallback;
}

// Supabase helpers
/**
 * Get Supabase configuration for client-side usage.
 *
 * @returns Supabase URL and anon key
 * @throws Error if configuration is missing
 */
export function getSupabaseConfig(): { url: string; anonKey: string } {
  const url = getClientEnvVar('NEXT_PUBLIC_SUPABASE_URL');
  const anonKey = getClientEnvVar('NEXT_PUBLIC_SUPABASE_ANON_KEY');
  return { url, anonKey };
}

/**
 * Get Supabase configuration with fallback for development.
 *
 * @returns Supabase URL and anon key with development fallbacks
 */
export function getSupabaseConfigWithFallback(): { url: string; anonKey: string } {
  const url = getClientEnvVarWithFallback('NEXT_PUBLIC_SUPABASE_URL', 'https://qrbdawizmxrxreghpjzh.supabase.co');
  const anonKey = getClientEnvVarWithFallback('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFyYmRhd2l6bXhyeHJlZ2hwanpoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjQyNTQ1NjEsImV4cCI6MjA3OTgzMDU2MX0.Vyld9F81wlbqXasHnqRNm8gjJmO1JlHWlGaKWKOOB9M');
  return { url, anonKey };
}

// Google Maps Platform helpers (client-safe)
/**
 * Get Google Maps Platform browser API key.
 *
 * Browser key must be HTTP referrer-restricted to Maps JS only.
 *
 * @returns Browser API key or undefined if not configured
 */
export function getGoogleMapsBrowserKey(): string | undefined {
  return publicEnvValue.NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_API_KEY;
}

// Export frozen public env object for convenience
export const publicEnv = publicEnvValue;