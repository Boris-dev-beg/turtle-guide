"use server";

import { AdminAuthorizationError, requireAdmin } from "./admin/require-admin";

export async function getAuthorizedUser() {
  try {
    return (await requireAdmin()).session.user;
  } catch (error) {
    if (error instanceof AdminAuthorizationError) return null;
    throw error;
  }
}