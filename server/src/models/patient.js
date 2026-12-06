import { randomUUID } from "node:crypto";

import mongoose from "mongoose";

import { baseSchemaOptions } from "./base-schema-options.js";

const patientSchema = new mongoose.Schema(
  {
    _id: {
      type: String,
      default: () => randomUUID(),
    },
    fullName: {
      type: String,
      required: true,
      trim: true,
    },
    age: {
      type: Number,
      required: true,
      min: 0,
    },
    gender: {
      type: String,
      required: true,
      enum: ["Male", "Female", "Other"],
    },
    birthDate: {
      type: String,
      required: true,
    },
    phone: {
      type: String,
      required: true,
    },
    address: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      required: true,
    },
    bloodType: {
      type: String,
      required: true,
      enum: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"],
    },
    allergies: {
      type: String,
      default: "",
    },
    medicalHistory: {
      type: String,
      default: "",
    },
    consultationReason: {
      type: String,
      default: "",
    },
    notes: {
      type: String,
      default: "",
    },
    registrationDate: {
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
    collection: "patients",
  },
);

export const Patient = mongoose.model("Patient", patientSchema);
