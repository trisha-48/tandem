import { useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Companion } from "@/components/tandem/Companion";

export const Route = createFileRoute("/widget")({
  component: WidgetPage,
});

function WidgetPage() {
  useEffect(() => {
    document.documentElement.style.background = "transparent";
    document.body.style.background = "transparent";
  }, []);
  return <Companion embedded />;
}