import { randomInt, randomUUID, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import {
  authenticateAdmin,
  hashAdminCode,
  isSameOrigin,
} from "../../../../lib/admin-mfa";

const CODE_LIFETIME_MS = 5 * 60 * 1000;
const CODE_SEND_WINDOW_MS = 15 * 60 * 1000;
const MAX_CODES_PER_WINDOW = 3;
const MAX_VERIFY_ATTEMPTS = 5;
const ADMIN_SESSION_MS = 8 * 60 * 60 * 1000;

function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

async function parseBody(request: Request) {
  if (!request.headers.get("content-type")?.includes("application/json")) {
    return null;
  }
  const rawBody = await request.text();
  if (rawBody.length > 1024) return null;
  try {
    return JSON.parse(rawBody) as unknown;
  } catch {
    return null;
  }
}

export async function GET(request: Request) {
  try {
    const admin = await authenticateAdmin(request);
    if (!admin) return jsonError("Authentication required.", 401);

    const { data, error } = await admin.client
      .from("admin_mfa_sessions")
      .select("session_id")
      .eq("user_id", admin.userId)
      .eq("session_id", admin.sessionId)
      .gt("verified_until", new Date().toISOString())
      .maybeSingle();
    if (error) throw error;

    return NextResponse.json({ verified: Boolean(data) });
  } catch (error: unknown) {
    console.error("Could not check admin MFA session:", error);
    return jsonError("Admin verification is temporarily unavailable.", 503);
  }
}

async function sendCode(admin: Awaited<ReturnType<typeof authenticateAdmin>>) {
  if (!admin) return jsonError("Authentication required.", 401);
  const gmailPassword = process.env.GMAIL_APP_PASSWORD;
  if (!gmailPassword) {
    console.error("GMAIL_APP_PASSWORD is not configured.");
    return jsonError(
      "Email verification is not configured. Set GMAIL_APP_PASSWORD on the server.",
      503,
    );
  }

  const since = new Date(Date.now() - CODE_SEND_WINDOW_MS).toISOString();
  const { count, error: countError } = await admin.client
    .from("admin_login_codes")
    .select("id", { count: "exact", head: true })
    .eq("user_id", admin.userId)
    .gte("created_at", since);
  if (countError) throw countError;
  if ((count ?? 0) >= MAX_CODES_PER_WINDOW) {
    return jsonError("Too many codes requested. Try again later.", 429);
  }

  const now = new Date().toISOString();
  const { error: invalidateError } = await admin.client
    .from("admin_login_codes")
    .update({ consumed_at: now })
    .eq("user_id", admin.userId)
    .eq("session_id", admin.sessionId)
    .is("consumed_at", null);
  if (invalidateError) throw invalidateError;

  const challengeId = randomUUID();
  const code = randomInt(0, 1_000_000).toString().padStart(6, "0");
  const { error: insertError } = await admin.client
    .from("admin_login_codes")
    .insert({
      id: challengeId,
      user_id: admin.userId,
      session_id: admin.sessionId,
      code_hash: hashAdminCode(code, challengeId, admin.userId, admin.sessionId),
      created_at: now,
      expires_at: new Date(Date.now() + CODE_LIFETIME_MS).toISOString(),
    });
  if (insertError) throw insertError;

  try {
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: { user: admin.email, pass: gmailPassword },
    });
    await transporter.sendMail({
      from: admin.email,
      to: admin.email,
      subject: "Portfolio admin verification code",
      text: `Your portfolio admin verification code is ${code}. It expires in five minutes. If you did not request this code, secure your account immediately.`,
    });
  } catch (error: unknown) {
    console.error("Could not send admin verification email:", error);
    await admin.client
      .from("admin_login_codes")
      .update({ consumed_at: new Date().toISOString() })
      .eq("id", challengeId);
    return jsonError("Could not send the verification code.", 503);
  }

  return NextResponse.json({ challengeId });
}

async function verifyCode(
  admin: Awaited<ReturnType<typeof authenticateAdmin>>,
  body: Record<string, unknown>,
) {
  if (!admin) return jsonError("Authentication required.", 401);
  const challengeId = body.challengeId;
  const code = body.code;
  if (
    typeof challengeId !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      challengeId,
    ) ||
    typeof code !== "string" ||
    !/^\d{6}$/.test(code)
  ) {
    return jsonError("Enter the six-digit verification code.", 400);
  }

  const { data: claims, error: claimError } = await admin.client.rpc(
    "claim_admin_login_code",
    {
      p_challenge_id: challengeId,
      p_user_id: admin.userId,
      p_session_id: admin.sessionId,
    },
  );
  if (claimError) throw claimError;
  const challenge = claims?.[0] as
    | { code_hash: string; attempts: number; expires_at: string }
    | undefined;
  if (!challenge || challenge.attempts > MAX_VERIFY_ATTEMPTS) {
    return jsonError("The code is invalid or expired. Request a new code.", 400);
  }

  const expected = Buffer.from(challenge.code_hash, "hex");
  const actual = Buffer.from(
    hashAdminCode(code, challengeId, admin.userId, admin.sessionId),
    "hex",
  );
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
    return jsonError("The code is invalid or expired. Request a new code.", 400);
  }

  const verifiedAt = new Date();
  const { data: consumed, error: consumeError } = await admin.client
    .from("admin_login_codes")
    .update({ consumed_at: verifiedAt.toISOString() })
    .eq("id", challengeId)
    .eq("user_id", admin.userId)
    .eq("session_id", admin.sessionId)
    .is("consumed_at", null)
    .select("id")
    .maybeSingle();
  if (consumeError) throw consumeError;
  if (!consumed) {
    return jsonError("The code is invalid or expired. Request a new code.", 400);
  }

  const { error: sessionError } = await admin.client
    .from("admin_mfa_sessions")
    .upsert({
      session_id: admin.sessionId,
      user_id: admin.userId,
      verified_until: new Date(
        verifiedAt.getTime() + ADMIN_SESSION_MS,
      ).toISOString(),
      created_at: verifiedAt.toISOString(),
    });
  if (sessionError) throw sessionError;

  return NextResponse.json({ verified: true });
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonError("Invalid request origin.", 403);

  try {
    const body = await parseBody(request);
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return jsonError("Invalid request body.", 400);
    }

    const admin = await authenticateAdmin(request);
    if (!admin) return jsonError("Authentication required.", 401);

    if ((body as Record<string, unknown>).action === "send") {
      return await sendCode(admin);
    }
    if ((body as Record<string, unknown>).action === "verify") {
      return await verifyCode(admin, body as Record<string, unknown>);
    }
    return jsonError("Invalid verification action.", 400);
  } catch (error: unknown) {
    console.error("Admin MFA request failed:", error);
    return jsonError("Admin verification is temporarily unavailable.", 503);
  }
}

export async function DELETE(request: Request) {
  if (!isSameOrigin(request)) return jsonError("Invalid request origin.", 403);
  try {
    const admin = await authenticateAdmin(request);
    if (!admin) return jsonError("Authentication required.", 401);
    const revokedAt = new Date().toISOString();
    const [sessionResult, codeResult] = await Promise.all([
      admin.client
        .from("admin_mfa_sessions")
        .delete()
        .eq("user_id", admin.userId)
        .eq("session_id", admin.sessionId),
      admin.client
        .from("admin_login_codes")
        .update({ consumed_at: revokedAt })
        .eq("user_id", admin.userId)
        .eq("session_id", admin.sessionId)
        .is("consumed_at", null),
    ]);
    if (sessionResult.error) throw sessionResult.error;
    if (codeResult.error) throw codeResult.error;
    return NextResponse.json({ signedOut: true });
  } catch (error: unknown) {
    console.error("Could not revoke admin MFA session:", error);
    return jsonError("Could not sign out securely.", 503);
  }
}

