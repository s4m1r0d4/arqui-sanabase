/*
 * Datos de prueba de Sanabase.
 *
 * El entrypoint oficial de MongoDB ejecuta este archivo solo cuando el
 * volumen de datos está vacío. La base de datos activa es la definida por
 * MONGO_INITDB_DATABASE (por defecto: sanabase).
 *
 * Credenciales:
 *   admin / Admin123!@#$
 *   user  / User1234!@#$
 */

const adminPasswordHash = "3158dc5493acf48995bf8dd9c11e5640:50ec53472c36ce7e7e77afb826b22e9aab7ec2b739189a8c3ec8c1d26aee99ce9ad079cadb19c02b3bd41cf1f145e241c79f19404e6679b14fb1488f30494cde";
const userPasswordHash = "53b39584ce931b2584c6a802ce9b76d0:f7ca35a65fcee892ee602cd714a646de1f2a5d8968c3d60f731bcba87315c281b794d5a5f86a84982a86a81b0e007a2923f29032602ad6e3e57256ec1ee4831f";

const now = new Date().toISOString();

db.users.updateOne(
  { username: "admin" },
  {
    $setOnInsert: {
      _id: "b1b2c3d4-0001-4000-8000-000000000001",
      username: "admin",
      displayName: "Dr. Administrador",
      role: "admin",
      passwordHash: adminPasswordHash,
      createdAt: now,
      lastUpdated: now,
    },
  },
  { upsert: true },
);

db.users.updateOne(
  { username: "user" },
  {
    $setOnInsert: {
      _id: "b1b2c3d4-0002-4000-8000-000000000002",
      username: "user",
      displayName: "Secretaria de Consultorio",
      role: "user",
      passwordHash: userPasswordHash,
      createdAt: now,
      lastUpdated: now,
    },
  },
  { upsert: true },
);

const patients = [
  {
    _id: "a1b2c3d4-0001-4000-8000-000000000001",
    fullName: "María González",
    age: 34,
    gender: "Female",
    birthDate: "1991-03-12",
    phone: "555-0101",
    address: "Av. Reforma 123, CDMX",
    email: "maria.gonzalez@example.com",
    bloodType: "O+",
    allergies: "Penicilina",
    medicalHistory: "Hipertensión controlada",
    consultationReason: "Dolor de cabeza recurrente",
    notes: "Paciente de seguimiento mensual",
    registrationDate: "2026-01-10",
    lastUpdated: "2026-01-10",
  },
  {
    _id: "a1b2c3d4-0002-4000-8000-000000000002",
    fullName: "Carlos Ramírez",
    age: 47,
    gender: "Male",
    birthDate: "1978-07-25",
    phone: "555-0202",
    address: "Calle Juárez 45, Guadalajara",
    email: "carlos.ramirez@example.com",
    bloodType: "A+",
    allergies: "Ninguna",
    medicalHistory: "Diabetes tipo 2",
    consultationReason: "Control de glucosa",
    notes: "Requiere revisión trimestral",
    registrationDate: "2026-02-03",
    lastUpdated: "2026-02-03",
  },
  {
    _id: "a1b2c3d4-0003-4000-8000-000000000003",
    fullName: "Ana Torres",
    age: 28,
    gender: "Female",
    birthDate: "1997-11-08",
    phone: "555-0303",
    address: "Blvd. Independencia 890, Monterrey",
    email: "ana.torres@example.com",
    bloodType: "B-",
    allergies: "Polen",
    medicalHistory: "Asma leve",
    consultationReason: "Revisión general",
    notes: "Primera consulta",
    registrationDate: "2026-03-15",
    lastUpdated: "2026-03-15",
  },
];

patients.forEach((patient) => {
  db.patients.updateOne(
    { _id: patient._id },
    { $setOnInsert: patient },
    { upsert: true },
  );
});

print("Sanabase: datos de prueba cargados correctamente");
