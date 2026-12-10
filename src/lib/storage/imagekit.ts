import "server-only";

import { createHmac, randomUUID } from "node:crypto";
import type { z } from "zod";
import type { procedureImageUploadRequestSchema } from "@/lib/schemas/procedure-image-upload.schema";
import { procedureImageExtensions } from "@/lib/schemas/procedure-image-upload.schema";

type ProcedureImageUpload = z.infer<typeof procedureImageUploadRequestSchema>;

const IMAGEKIT_UPLOAD_FOLDER = "/turtleguide-images";

function getImageKitConfig() {
  const publicKey = process.env.IMAGEKIT_PUBLIC_KEY;
  const privateKey = process.env.IMAGEKIT_PRIVATE_KEY;

  if (!publicKey || !privateKey) {
    throw new Error("La configuration ImageKit est incomplète.");
  }

  return { publicKey, privateKey };
}

export function createProcedureImageUploadAuth(input: ProcedureImageUpload) {
  const { publicKey, privateKey } = getImageKitConfig();
  const token = randomUUID();
  const expire = Math.floor(Date.now() / 1000) + 5 * 60;
  const signature = createHmac("sha1", privateKey)
    .update(`${token}${expire}`)
    .digest("hex");

  return {
    token,
    expire,
    signature,
    publicKey,
    folder: IMAGEKIT_UPLOAD_FOLDER,
    fileName: `procedure-${randomUUID()}.${procedureImageExtensions[input.contentType]}`,
  };
}

export async function uploadPersonalizedPdf(input: {
  pdf: Buffer;
  fileName: string;
  folder: string;
}) {
  const { privateKey } = getImageKitConfig();
  const form = new FormData();
  form.append(
    "file",
    new Blob([new Uint8Array(input.pdf)], { type: "application/pdf" }),
    input.fileName,
  );
  form.append("fileName", input.fileName);
  form.append("folder", input.folder);
  form.append("useUniqueFileName", "true");
  form.append("isPrivateFile", "true");

  const response = await fetch(
    "https://upload.imagekit.io/api/v1/files/upload",
    {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${privateKey}:`).toString("base64")}`,
      },
      body: form,
    },
  );

  const payload = (await response.json().catch(() => null)) as {
    fileId?: string;
    url?: string;
    message?: string;
  } | null;

  if (!response.ok || !payload?.fileId || !payload.url) {
    throw new Error(payload?.message || "ImageKit n'a pas accepté le PDF.");
  }

  return { fileId: payload.fileId, url: payload.url };
}

/** Signe temporairement une URL ImageKit (notamment les PDF marqués privés). */
export function signImageKitUrl(fileUrl: string, lifetimeSeconds = 300) {
  const { privateKey } = getImageKitConfig();
  const url = new URL(fileUrl);
  if (
    url.protocol !== "https:" ||
    !url.hostname.endsWith(".imagekit.io") ||
    url.username ||
    url.password
  ) {
    return fileUrl;
  }

  const segments = url.pathname.split("/").filter(Boolean);
  const imageKitId = segments.shift();
  if (!imageKitId) {
    throw new Error("URL ImageKit invalide pour la signature.");
  }
  const resourcePath = segments.length ? `${segments.join("/")}` : "";
  const expiry = Math.floor(Date.now() / 1000) + lifetimeSeconds;
  const signature = createHmac("sha1", privateKey)
    .update(`${resourcePath}${expiry}`)
    .digest("hex");
  url.searchParams.delete("ik-t");
  url.searchParams.delete("ik-s");
  url.searchParams.set("ik-t", String(expiry));
  url.searchParams.set("ik-s", signature);
  return url.toString();
}
