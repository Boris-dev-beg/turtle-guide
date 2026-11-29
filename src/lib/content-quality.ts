"use server";

import { getAuthorizedUser } from "@/lib/AuthorizedUser";
import { contentQualityService } from "@/services/content-quality.service";

export async function getAdminContentQuality() {
  const user = await getAuthorizedUser();
  if (!user) return { authorized: false as const, issues: [] };
  return { authorized: true as const, issues: await contentQualityService.getIssues() };
}
