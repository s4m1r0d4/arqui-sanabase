export const typeDefs = `#graphql
  enum Gender {
    Male
    Female
    Other
  }

  enum UserRole {
    admin
    user
  }

  type HealthStatus {
    status: String!
    database: String!
  }

  type AuthStatus {
    hasUsers: Boolean!
  }

  type SessionUser {
    userId: ID!
    username: String!
    displayName: String!
    role: UserRole!
  }

  type AuthPayload {
    user: SessionUser!
    token: String!
  }

  type OperationResult {
    success: Boolean!
  }

  type Patient {
    id: ID!
    fullName: String!
    age: Int!
    gender: Gender!
    birthDate: String!
    phone: String!
    address: String!
    email: String!
    bloodType: String!
    allergies: String!
    medicalHistory: String!
    consultationReason: String!
    notes: String!
    registrationDate: String!
    lastUpdated: String!
  }

  type User {
    id: ID!
    username: String!
    displayName: String!
    role: UserRole!
    createdAt: String!
    lastUpdated: String!
  }

  input OnboardingInput {
    username: String!
    displayName: String!
    password: String!
  }

  input LoginInput {
    username: String!
    password: String!
  }

  input CreatePatientInput {
    fullName: String!
    age: Int!
    gender: Gender!
    birthDate: String!
    phone: String!
    address: String!
    email: String!
    bloodType: String!
    allergies: String
    medicalHistory: String
    consultationReason: String
    notes: String
  }

  input UpdatePatientInput {
    fullName: String
    age: Int
    gender: Gender
    birthDate: String
    phone: String
    address: String
    email: String
    bloodType: String
    allergies: String
    medicalHistory: String
    consultationReason: String
    notes: String
  }

  input CreateUserInput {
    username: String!
    displayName: String!
    password: String!
    role: UserRole!
  }

  input UpdateUserInput {
    displayName: String!
    role: UserRole!
    password: String
  }

  type Query {
    "Estado de la API GraphQL y de MongoDB."
    health: HealthStatus!

    "Indica si ya existe al menos un usuario en el sistema."
    authStatus: AuthStatus!

    "Devuelve la sesión del usuario autenticado."
    session: SessionUser!

    "Lista todos los pacientes ordenados por fecha de registro."
    patients: [Patient!]!

    "Obtiene un paciente por su identificador."
    patient(id: ID!): Patient!

    "Lista todos los usuarios (solo admin)."
    users: [User!]!

    "Obtiene un usuario por su identificador (solo admin)."
    user(id: ID!): User!
  }

  type Mutation {
    "Crea el administrador inicial cuando la base de datos no tiene usuarios."
    onboarding(input: OnboardingInput!): AuthPayload!

    "Inicia sesión, establece la cookie de sesión y devuelve el token JWT."
    login(input: LoginInput!): AuthPayload!

    "Cierra la sesión y elimina la cookie."
    logout: OperationResult!

    "Crea un nuevo paciente."
    createPatient(input: CreatePatientInput!): Patient!

    "Actualiza los datos de un paciente existente."
    updatePatient(id: ID!, input: UpdatePatientInput!): Patient!

    "Elimina un paciente por su identificador (solo admin)."
    deletePatient(id: ID!): OperationResult!

    "Crea un nuevo usuario (solo admin)."
    createUser(input: CreateUserInput!): User!

    "Actualiza un usuario existente (solo admin)."
    updateUser(id: ID!, input: UpdateUserInput!): User!

    "Elimina un usuario existente (solo admin)."
    deleteUser(id: ID!): OperationResult!
  }
`;
