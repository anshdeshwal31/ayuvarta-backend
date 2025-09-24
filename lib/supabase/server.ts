import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextRequest } from "next/server";

/**
 * Especially important if using Fluid compute: Don't put this client in a
 * global variable. Always create a new client within each function when using
 * it.
 */
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_OR_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // The `setAll` method was called from a Server Component.
            // This can be ignored if you have middleware refreshing
            // user sessions.
          }
        },
      },
    },
  );
}

/**
 * Create a Supabase client for API routes that handles both Bearer token and cookie authentication
 */
export async function createClientForAPI(request: NextRequest) {
  // Extract cookies from the request headers
  const cookieHeader = request.headers.get('cookie');
  const authHeader = request.headers.get('authorization');
  
  // Parse cookies into the format Supabase expects
  const cookies: { name: string; value: string }[] = [];
  if (cookieHeader) {
    cookieHeader.split(';').forEach(cookie => {
      const [name, value] = cookie.trim().split('=');
      if (name && value) {
        cookies.push({ name, value });
      }
    });
  }
  
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_OR_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookies;
        },
        setAll() {
          // No-op for API routes
        },
      },
    }
  );
  
  // If Bearer token is provided, try to set it
  if (authHeader?.startsWith('Bearer ')) {
    const token = authHeader.substring(7);
    try {
      // Try to set session with the token
      await supabase.auth.setSession({
        access_token: token,
        refresh_token: '' // We don't have refresh token from Bearer auth
      });
    } catch (error) {
      console.log('Failed to set session with Bearer token:', error);
    }
  }
  
  return supabase;
}
