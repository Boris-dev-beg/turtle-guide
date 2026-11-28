"use client";
import { useState } from "react";
import { SubSectionHeaders } from "../common/SubSectionHeaders";

export default function ProcessesAndStepsManager() {
  const [notice, setNotice] = useState("");
  return (
    <div className="space-y-5">
      <SubSectionHeaders
        notice={notice}
        onCreate={() => null}
        onDismissNotice={() => setNotice("")}
        label="démarches et étape"
        subLabel="Gérez vos démarches et vos étapes"
      />
    </div>
  );
}
