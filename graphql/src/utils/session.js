import { SignJWT, jwtVerify } from "jose";

import { env } from "../config/env.js";

export const SESSION_COOKIE_NAME = "medigest_session";
export const SESSION_DURATION_SECONDS = 60 * 60 * 8;

const secretKey = new TextEncoder().encode(env.jwtSecret);

export function buildSessionToken(session) {
  return new SignJWT({
    userId: session.userId,
    username: session.username,
    displayName: session.displayName,
    role: session.role,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(session.userId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DURATION_SECONDS}s`)
    .sign(secretKey);
}

export async function createSessionCookie(response, session) {
  const token = await buildSessionToken(session);

  response.cookie(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: env.cookieSecure,
    path: "/",
    maxAge: SESSION_DURATION_SECONDS * 1000,
  });

  return token;
}

export function clearSessionCookie(response) {
  response.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    sameSite: "lax",
    secure: env.cookieSecure,
    path: "/",
  });
}

function extractToken(request) {
  const authorization = request.headers?.authorization;

  if (typeof authorization === "string" && authorization.startsWith("Bearer ")) {
    const bearerToken = authorization.slice("Bearer ".length).trim();

    if (bearerToken.length > 0) {
      return bearerToken;
    }
  }

  return request.cookies?.[SESSION_COOKIE_NAME] ?? null;
}

export async function readSessionPayload(request) {
  const token = extractToken(request);

  if (!token) {
    return null;
  }

  try {
    const { payload } = await jwtVerify(token, secretKey);

    if (
      typeof payload.userId !== "string" ||
      typeof payload.username !== "string" ||
      typeof payload.displayName !== "string" ||
      (payload.role !== "admin" && payload.role !== "user")
    ) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}
