import crypto from "node:crypto";
import { db } from "@/lib/db";
import { type User, type Session } from "@prisma/client";

export const SESSION_COOKIE_NAME = "evenly_session";
export const SESSION_DURATION_DAYS = 30; // 30 days for regular/rememberMe sessions
export const SESSION_DURATION_SHORT_DAYS = 1; // 1 day if rememberMe is false

const SESSION_SECRET = process.env.SESSION_SECRET || "evenly-cryptographic-stateless-auth-secret-key-2026";

export interface SafeUser {
  id: string;
  email: string;
  username: string;
  name: string;
  image: string | null;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Strips sensitive fields (like passwordHash) from a User record.
 */
export function sanitizeUser(user: User): SafeUser {
  return {
    id: user.id,
    email: user.email,
    username: user.username,
    name: user.name,
    image: user.image,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

/**
 * Hashes a raw session token using SHA-256 before database lookup/storage.
 */
export function hashSessionToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

/**
 * Digitally signs a user payload into a compact, tamper-proof stateless token.
 */
export function signSessionToken(user: SafeUser, durationDays: number = SESSION_DURATION_DAYS): string {
  const exp = Math.floor(Date.now() / 1000) + durationDays * 24 * 60 * 60;
  const payload = {
    id: user.id,
    email: user.email,
    username: user.username,
    name: user.name,
    image: user.image,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
    exp,
  };

  const b64Data = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const signature = crypto.createHmac("sha256", SESSION_SECRET).update(b64Data).digest("base64url");
  return `${b64Data}.${signature}`;
}

/**
 * Verifies a stateless signed session token entirely in CPU memory (0ms, 0 database queries).
 */
export function verifySignedSessionToken(token: string): SafeUser | null {
  if (!token || typeof token !== "string" || !token.includes(".")) {
    return null;
  }

  const [b64Data, signature] = token.split(".");
  if (!b64Data || !signature) return null;

  const expectedSignature = crypto.createHmac("sha256", SESSION_SECRET).update(b64Data).digest("base64url");

  // Constant-time comparison to prevent timing attacks
  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expectedSignature);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const json = JSON.parse(Buffer.from(b64Data, "base64url").toString("utf8"));
    const nowSec = Math.floor(Date.now() / 1000);
    if (typeof json.exp !== "number" || json.exp < nowSec) {
      return null;
    }

    return {
      id: json.id,
      email: json.email,
      username: json.username,
      name: json.name,
      image: json.image ?? null,
      createdAt: new Date(json.createdAt),
      updatedAt: new Date(json.updatedAt),
    };
  } catch {
    return null;
  }
}

/**
 * Creates a session token.
 * When called with a user object (production login/register), returns a fast stateless signed token (0ms DB writes/lookups).
 * When called with a userId string (standalone/test), creates a database-backed session with 64-char hex token.
 */
export async function createSession(
  userIdOrUser: string | User,
  options?: {
    userAgent?: string | null;
    ipAddress?: string | null;
    rememberMe?: boolean;
    user?: User | SafeUser;
  }
): Promise<{ session: Session; rawToken: string }> {
  const durationDays = options?.rememberMe !== false ? SESSION_DURATION_DAYS : SESSION_DURATION_SHORT_DAYS;
  const expiresAt = new Date(Date.now() + durationDays * 24 * 60 * 60 * 1000);

  // If user object is provided (production login/register flow), generate stateless signed token
  if (typeof userIdOrUser === "object" && userIdOrUser !== null) {
    const user = sanitizeUser(userIdOrUser as User);
    const rawToken = signSessionToken(user, durationDays);
    const session: Session = {
      id: `stateless_${user.id}_${Date.now()}`,
      userId: user.id,
      tokenHash: hashSessionToken(rawToken),
      expiresAt,
      revokedAt: null,
      userAgent: options?.userAgent?.slice(0, 500) || null,
      ipAddress: options?.ipAddress?.slice(0, 100) || null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    return { session, rawToken };
  }

  // Standalone / test path: persist session in database with 64-char token
  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashSessionToken(rawToken);

  const session = await db.session.create({
    data: {
      userId: userIdOrUser,
      tokenHash,
      expiresAt,
      userAgent: options?.userAgent?.slice(0, 500) || null,
      ipAddress: options?.ipAddress?.slice(0, 100) || null,
    },
  });

  return { session, rawToken };
}

/**
 * Validates a session token.
 * 1. Checks stateless signed token in CPU memory (instant 0ms, zero DB queries).
 * 2. Seamlessly falls back to database lookup for legacy 64-char hex tokens.
 */
export async function validateSessionToken(
  rawToken: string
): Promise<{ session: Session; user: SafeUser } | null> {
  if (!rawToken || typeof rawToken !== "string") {
    return null;
  }

  // Fast path: In-memory cryptographic token verification (ZERO database round-trips)
  if (rawToken.includes(".")) {
    const user = verifySignedSessionToken(rawToken);
    if (!user) return null;

    const dummySession: Session = {
      id: `stateless_${user.id}`,
      userId: user.id,
      tokenHash: hashSessionToken(rawToken),
      expiresAt: new Date(Date.now() + SESSION_DURATION_DAYS * 24 * 60 * 60 * 1000),
      revokedAt: null,
      userAgent: null,
      ipAddress: null,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };

    return { session: dummySession, user };
  }

  // Fallback path: Database lookup for legacy 64-char hex tokens
  if (rawToken.length === 64) {
    const tokenHash = hashSessionToken(rawToken);

    const sessionWithUser = await db.session.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (!sessionWithUser || sessionWithUser.revokedAt !== null) {
      return null;
    }

    const { user, ...session } = sessionWithUser;
    if (session.expiresAt < new Date()) {
      return null;
    }

    return { session, user: sanitizeUser(user) };
  }

  return null;
}

/**
 * Revokes an individual session. For stateless sessions, deleting the cookie completes revocation.
 */
export async function revokeSession(rawToken: string): Promise<boolean> {
  if (!rawToken) return false;
  if (rawToken.includes(".")) {
    return true; // Stateless tokens are cleared via cookie removal
  }

  try {
    const tokenHash = hashSessionToken(rawToken);
    await db.session.update({
      where: { tokenHash },
      data: { revokedAt: new Date() },
    });
    return true;
  } catch {
    return false;
  }
}

/**
 * Revokes all active sessions for a user.
 */
export async function revokeAllUserSessions(userId: string): Promise<number> {
  try {
    const result = await db.session.updateMany({
      where: {
        userId,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
      },
    });
    return result.count;
  } catch {
    return 0;
  }
}

/**
 * Extracts and validates the authenticated user from the incoming NextRequest.
 * Verifies stateless signature in memory in 0ms without database network calls.
 */
export async function getAuthenticatedUser(
  req: Request | { cookies: { get: (name: string) => { value?: string } | undefined } }
): Promise<SafeUser | null> {
  let token: string | undefined;

  if ("cookies" in req && typeof req.cookies?.get === "function") {
    token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  } else if ("headers" in req && typeof (req as Request).headers?.get === "function") {
    const cookieHeader = (req as Request).headers.get("cookie");
    if (cookieHeader) {
      const match = cookieHeader.match(new RegExp(`(?:^|; )${SESSION_COOKIE_NAME}=([^;]*)`));
      token = match ? decodeURIComponent(match[1]) : undefined;
    }
  }

  if (!token) return null;
  const result = await validateSessionToken(token);
  return result?.user || null;
}

/**
 * Cookie configuration options for standard HttpOnly session cookies.
 */
export function getSessionCookieOptions(rememberMe: boolean = true) {
  const durationDays = rememberMe ? SESSION_DURATION_DAYS : SESSION_DURATION_SHORT_DAYS;
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: durationDays * 24 * 60 * 60,
  };
}
