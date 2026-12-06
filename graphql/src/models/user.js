import { randomUUID } from "node:crypto";

import mongoose from "mongoose";

import { baseSchemaOptions } from "./base-schema-options.js";

const userSchema = new mongoose.Schema(
  {
    _id: {
      type: String,
      default: () => randomUUID(),
    },
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    displayName: {
      type: String,
      required: true,
      trim: true,
    },
    role: {
      type: String,
      required: true,
      enum: ["admin", "user"],
    },
    passwordHash: {
      type: String,
      required: true,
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
    collection: "users",
  },
);

export const User = mongoose.model("User", userSchema);
