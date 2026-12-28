import type { Metadata } from "next";
import ArenaExperience from "@/components/learning/arena/ArenaExperience";
import { getArenaCatalogMeta } from "@/app/api/arena/_catalog";

export const metadata: Metadata = {
  alternates: { canonical: "/arena" },
  title: "Adaptive Problem Arena - CSCosmos",
  description:
    "Free adaptive mixed-topic computer science practice with server-validated answers, explanations, weak-area focus, and spaced-repetition review.",
};

export default function ArenaPage() {
  const meta = getArenaCatalogMeta();

  return (
    <div className="csc-page">
      <ArenaExperience meta={meta} />
    </div>
  );
}
