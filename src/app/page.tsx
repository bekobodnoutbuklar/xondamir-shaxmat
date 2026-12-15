"use client";

import { useState } from "react";
import HomeView from "@/components/HomeView";
import ChessGame from "@/components/ChessGame";

export default function Page() {
  const [view, setView] = useState<"home" | "game">("home");

  if (view === "game") {
    return <ChessGame onExitHome={() => setView("home")} />;
  }

  return <HomeView onStart={() => setView("game")} />;
}
