// src/utils/api.js
// Central API client for ZapGo backend.
// Automatically attaches the Firebase Auth token to every protected request.

import { auth } from "../firebase/firebase";

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

async function getToken() {
  const currentUser = auth.currentUser;
  if (!currentUser) throw new Error("Not authenticated");
  return currentUser.getIdToken();
}

async function authFetch(path, options = {}) {
  const token = await getToken();
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...(options.headers || {}),
    },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

/** Ends the admin session in this tab */
export function clearAdminSession() {
  sessionStorage.removeItem("adminToken");
  sessionStorage.removeItem("isAdminLoggedIn");
}

function expireAdminSession() {
  clearAdminSession();
  window.location.replace("/admin");
  throw new Error("Admin session expired. Please log in again.");
}

// Admin fetch — uses the short-lived token issued by the server at admin login
async function adminFetch(path, options = {}) {
  const token = sessionStorage.getItem("adminToken");
  if (!token) expireAdminSession();
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...(options.headers || {}),
    },
  });
  if (res.status === 401) expireAdminSession();
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

// ── Admin login ────────────────────────────────────────────────────────────

/** Send admin credentials to the server; resolves with { token, expiresAt } */
export async function adminLogin(username, password) {
  const res = await fetch(`${BASE_URL}/admin/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Login failed");
  return data;
}

// ── Users ──────────────────────────────────────────────────────────────────

/** Called on every login to upsert the user in MongoDB */
export async function upsertUser(payload) {
  return authFetch("/users", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

/** Admin: get all users */
export async function getAllUsers() {
  return adminFetch("/users");
}

/** Admin: delete a user by uid */
export async function deleteUser(uid) {
  return adminFetch(`/users/${uid}`, { method: "DELETE" });
}

// ── Bookings ────────────────────────────────────────────────────────────────

/** Create a new booking */
export async function createBooking(payload) {
  return authFetch("/bookings", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

/** Get all bookings for the logged-in user */
export async function getBookingsByUser(uid) {
  return authFetch(`/bookings/user/${uid}`);
}

/** Admin: get all bookings */
export async function getAllBookings() {
  return adminFetch("/bookings");
}

/** Admin: get aggregated stats */
export async function getBookingStats() {
  return adminFetch("/bookings/stats");
}

// ── Stations ────────────────────────────────────────────────────────────────

/** Public: get all stations — no token needed */
export async function getAllStations() {
  const res = await fetch(`${BASE_URL}/stations`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Failed to load stations");
  return data;
}

/** Admin: add a station */
export async function createStation(payload) {
  return adminFetch("/stations", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

/** Admin: update a station by MongoDB _id */
export async function updateStation(id, payload) {
  return adminFetch(`/stations/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

/** Admin: delete a station by MongoDB _id */
export async function deleteStation(id) {
  return adminFetch(`/stations/${id}`, { method: "DELETE" });
}

// ── Ledger ───────────────────────────────────────────────────────────────────

/**
 * Append a new block to the ledger chain.
 * Server handles prevHash lookup and hash computation.
 * @param {{ uid, from, to, distance, duration }} payload
 */
export async function addLedgerBlock(payload) {
  return authFetch("/ledger", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

/** Admin: fetch all blocks sorted by index ascending */
export async function getAllLedgerBlocks() {
  return adminFetch("/ledger");
}

/** Admin: ask the server to verify chain integrity */
export async function verifyLedgerChain() {
  return adminFetch("/ledger/verify");
}
