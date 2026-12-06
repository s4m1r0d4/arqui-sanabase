import "server-only";

import { cookies } from "next/headers";

import type { AuthSession } from "@/shared/lib/auth-types";

const SESSION_COOKIE_NAME = "medigest_session";
const API_INTERNAL_URL = (process.env.API_INTERNAL_URL ?? "http://localhost:4000").replace(/\/$/, "");

export async function hasUsers(): Promise<boolean> {
  const response = await fetch(`${API_INTERNAL_URL}/api/auth/status`, {
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("No se pudo consultar el estado del sistema");
  }

  const payload = (await response.json()) as { hasUsers?: boolean };

  return Boolean(payload.hasUsers);
}

export async function getSession(): Promise<AuthSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!token) {
    return null;
  }

  try {
    const response = await fetch(`${API_INTERNAL_URL}/api/auth/session`, {
      headers: {
        cookie: `${SESSION_COOKIE_NAME}=${token}`,
      },
      cache: "no-store",
    });

    if (!response.ok) {
      return null;
    }

    return (await response.json()) as AuthSession;
  } catch {
    return null;
  }
}
