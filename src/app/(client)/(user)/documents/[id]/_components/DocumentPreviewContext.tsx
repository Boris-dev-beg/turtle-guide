"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

const DocumentPreviewContext = createContext<{
  previewSrc: string;
  setPreviewSrc: (src: string) => void;
} | null>(null);

export function DocumentPreviewProvider({
  initialSrc,
  children,
}: {
  initialSrc: string;
  children: ReactNode;
}) {
  const [previewSrc, setPreviewSrc] = useState(initialSrc);
  return (
    <DocumentPreviewContext.Provider value={{ previewSrc, setPreviewSrc }}>
      {children}
    </DocumentPreviewContext.Provider>
  );
}

export function useDocumentPreview() {
  return useContext(DocumentPreviewContext);
}
