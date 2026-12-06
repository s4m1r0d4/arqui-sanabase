import { Patient } from "../models/patient.js";

const PATIENT_FIELDS = [
  "fullName",
  "age",
  "gender",
  "birthDate",
  "phone",
  "address",
  "email",
  "bloodType",
  "allergies",
  "medicalHistory",
  "consultationReason",
  "notes",
];

function today() {
  return new Date().toISOString().split("T")[0];
}

function pickPatientFields(data) {
  return Object.fromEntries(
    PATIENT_FIELDS.filter((field) => data[field] !== undefined).map((field) => [field, data[field]]),
  );
}

export async function getPatients() {
  const patients = await Patient.find().sort({ registrationDate: -1, fullName: 1 });

  return patients.map((patient) => patient.toJSON());
}

export async function getPatientById(id) {
  const patient = await Patient.findById(id);

  return patient ? patient.toJSON() : null;
}

export async function createPatient(data) {
  const now = today();
  const patient = await Patient.create({
    ...pickPatientFields(data),
    registrationDate: now,
    lastUpdated: now,
  });

  return patient.toJSON();
}

export async function updatePatient(id, data) {
  const patient = await Patient.findByIdAndUpdate(
    id,
    {
      ...pickPatientFields(data),
      lastUpdated: today(),
    },
    {
      new: true,
      runValidators: true,
    },
  );

  return patient ? patient.toJSON() : null;
}

export async function deletePatient(id) {
  const patient = await Patient.findByIdAndDelete(id);

  return Boolean(patient);
}
