import type { Metadata } from "next";

import UnderConstruction from "@/components/custom/site/under-construction";

export const metadata: Metadata = {
  title: "Manifesto",
};

export default function Manifesto() {
  return <UnderConstruction title="The manifesto" />;
}
