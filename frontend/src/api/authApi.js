import client from "./client";

// TODO: Connect these placeholders to real auth endpoints
export async function login(payload) {
  return client.post("/login", payload);
}

export async function register(payload) {
  return client.post("/register", payload);
}
