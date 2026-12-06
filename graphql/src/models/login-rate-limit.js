import mongoose from "mongoose";

import { baseSchemaOptions } from "./base-schema-options.js";

const loginRateLimitSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
    },
    failedAttempts: {
      type: Number,
      required: true,
      default: 0,
    },
    blockedUntil: {
      type: String,
      default: null,
    },
    createdAt: {
      type: String,
      required: true,
    },
    lastUpdated: {
      type: String,
      required: true,
    },
  },
  {
    ...baseSchemaOptions,
    collection: "login_rate_limits",
  },
);

export const LoginRateLimit = mongoose.model("LoginRateLimit", loginRateLimitSchema);
