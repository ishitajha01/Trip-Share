// Auth service abstraction layer
// Screens import from here — never directly from the mock layer.
// Swap the import below to point at a real API service when ready.

export { login, register, logout } from "../../mock/auth/mockAuthService";