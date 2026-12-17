import type { Metadata } from "next";
import ArenaExperience from "@/components/learning/arena/ArenaExperience";
import { getArenaCatalogMeta } from "@/app/api/arena/_catalog";

export const metadata: Metadata = {
  title: "Adaptive Problem Arena - CSCosmos",
  description:
    "Free adaptive mixed-topic computer science practice with server-validated answers, explanations, weak-area focus, and spaced-repetition review.",
};

export default function ArenaPage() {
  const meta = getArenaCatalogMeta();

  return (
    <div className="py-10 md:py-14">
      <div className="page-container">
        <ArenaExperience meta={meta} />
      </div>
    </div>
  );
}
