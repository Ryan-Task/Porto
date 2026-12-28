import "server-only";

import { createHmac } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

export type AdminContext = {
  client: ReturnType<typeof createAdminServiceClient>;
  userId: string;
  sessionId: string;
  email: string;
};

export function createAdminServiceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceRoleKey) {
    throw new Error("Admin verification is not configured.");
  }

  return createClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export async function authenticateAdmin(
  request: Request,
): Promise<AdminContext | null> {
  const authorization = request.headers.get("authorization");
  const token = authorization?.startsWith("Bearer ")
    ? authorization.slice("Bearer ".length)
    : "";
  const configuredEmail = process.env.PORTFOLIO_ADMIN_EMAIL
    ?.trim()
    .toLowerCase();
  if (!token) return null;
  if (!configuredEmail) {
    throw new Error("Admin email verification is not configured.");
  }

  const client = createAdminServiceClient();
  const [{ data: userResult, error: userError }, { data: claimsResult, error: claimsError }] =
    await Promise.all([
      client.auth.getUser(token),
      client.auth.getClaims(token),
    ]);
  if (userError || claimsError || !userResult.user || !claimsResult?.claims) {
    return null;
  }

  const user = userResult.user;
  const claims = claimsResult.claims;
  const sessionId = claims.session_id;
  if (
    user.email?.trim().toLowerCase() !== configuredEmail ||
    claims.sub !== user.id ||
    typeof sessionId !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      sessionId,
    )
  ) {
    return null;
  }

  const { data: admin, error: adminError } = await client
    .from("portfolio_admins")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();
  if (adminError) throw adminError;
  if (!admin) return null;

  return { client, userId: user.id, sessionId, email: configuredEmail };
}

export function hashAdminCode(
  code: string,
  challengeId: string,
  userId: string,
  sessionId: string,
) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("Admin verification is not configured.");
  return createHmac("sha256", key)
    .update(`${challengeId}:${userId}:${sessionId}:${code}`)
    .digest("hex");
}

export function isSameOrigin(request: Request) {
  return request.headers.get("origin") === new URL(request.url).origin;
}

