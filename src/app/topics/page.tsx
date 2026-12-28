import type { Metadata } from "next";
import { TopicsCatalog } from "./TopicsCatalog";

export const metadata: Metadata = {
    alternates: { canonical: "/topics" },
    title: "All Topics - CSCosmos",
    description:
        "Browse every interactive CSCosmos module across full-stack, algorithms, Web3, security, AI, core CS, DevOps, and advanced systems.",
};

export default function AllTopicsPage() {
    return <TopicsCatalog />;
}
