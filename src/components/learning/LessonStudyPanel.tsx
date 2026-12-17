'use client';

import { TopicNotes } from '@/components/learning/TopicNotes';
import { RelatedTopics } from '@/components/learning/RelatedTopics';
import { TopicComments } from '@/components/learning/TopicComments';

export function LessonStudyPanel({
  slug,
  name,
  domain,
}: {
  slug: string;
  name: string;
  domain: string;
}) {
  return (
    <section aria-labelledby="keep-exploring-heading" className="overflow-hidden rounded-3xl border border-border bg-card">
      <div className="border-b border-border px-5 py-4 sm:px-6">
        <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-primary">Keep exploring</p>
        <h2 id="keep-exploring-heading" className="mt-1.5 text-xl font-bold tracking-tight text-foreground">
          Notes, related modules &amp; discussion
        </h2>
        <p className="mt-1.5 max-w-[60ch] text-sm leading-relaxed text-muted-foreground">
          Capture a takeaway while it is fresh, jump to a neighbouring concept, or leave a question for other learners.
        </p>
      </div>

      <div className="divide-y divide-border">
        <div className="px-5 py-5 sm:px-6">
          <TopicNotes slug={slug} name={name} domain={domain} bare />
        </div>
        <div className="px-5 py-5 sm:px-6">
          <RelatedTopics slug={slug} domain={domain} bare />
        </div>
        <div className="px-5 py-5 sm:px-6">
          <TopicComments slug={slug} bare />
        </div>
      </div>
    </section>
  );
}
