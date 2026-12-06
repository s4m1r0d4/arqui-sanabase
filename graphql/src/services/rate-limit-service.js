import { LoginRateLimit } from "../models/login-rate-limit.js";

const MAX_FAILED_ATTEMPTS = 5;
const BLOCK_DURATION_MS = 15 * 60 * 1000;

function nowIso() {
  return new Date().toISOString();
}

function blockedUntilIso() {
  return new Date(Date.now() + BLOCK_DURATION_MS).toISOString();
}

function normalizeIdentifier(identifier) {
  return identifier.trim().toLowerCase();
}

export async function getRateLimitStatus(identifier) {
  const key = normalizeIdentifier(identifier);
  const rateLimit = await LoginRateLimit.findOne({ key });

  if (!rateLimit || !rateLimit.blockedUntil) {
    return { isBlocked: false, blockedUntil: null };
  }

  const isBlocked = new Date(rateLimit.blockedUntil).getTime() > Date.now();

  if (!isBlocked) {
    await LoginRateLimit.updateOne(
      { key },
      {
        $set: {
          failedAttempts: 0,
          blockedUntil: null,
          lastUpdated: nowIso(),
        },
      },
    );
  }

  return {
    isBlocked,
    blockedUntil: isBlocked ? rateLimit.blockedUntil : null,
  };
}

export async function registerFailedLogin(identifier) {
  const key = normalizeIdentifier(identifier);
  const existingRateLimit = await LoginRateLimit.findOne({ key });

  if (!existingRateLimit) {
    await LoginRateLimit.create({
      key,
      failedAttempts: 1,
      blockedUntil: null,
      createdAt: nowIso(),
      lastUpdated: nowIso(),
    });
    return;
  }

  const failedAttempts = existingRateLimit.failedAttempts + 1;

  await LoginRateLimit.updateOne(
    { key },
    {
      $set: {
        failedAttempts,
        blockedUntil: failedAttempts >= MAX_FAILED_ATTEMPTS ? blockedUntilIso() : null,
        lastUpdated: nowIso(),
      },
    },
  );
}

export async function clearFailedLogins(identifier) {
  const key = normalizeIdentifier(identifier);
  const now = nowIso();

  await LoginRateLimit.updateOne(
    { key },
    {
      $set: {
        failedAttempts: 0,
        blockedUntil: null,
        lastUpdated: now,
      },
      $setOnInsert: {
        createdAt: now,
      },
    },
    { upsert: true },
  );
}

export function buildRateLimitKeys(username, ipAddress) {
  return [`user:${normalizeIdentifier(username)}`, `ip:${normalizeIdentifier(ipAddress)}`];
}
