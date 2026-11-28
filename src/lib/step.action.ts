"use server"; 

import { stepServices } from "@/services/steps.service"; 
import { getAuthorizedUser } from "./AuthorizedUser";

export async function getAllSteps(processId: string) { 
  return await stepServices.getAllSteps(processId); 
} 

export async function getAllStep() { 
  return await stepServices.getAllStep(); 
} 

export async function getAdminSteps_and_processes() {
  const user = await getAuthorizedUser();
  if (!user) return { authorized: false as const, procedures: [], categories: [] };
  const [processes, steps] = await Promise.all([
    stepServices.getAllForAdmin(),
    stepServices.getAllStep()
  ]);
  return {
    authorized: true as const,
    processes,
    steps,
  };
}