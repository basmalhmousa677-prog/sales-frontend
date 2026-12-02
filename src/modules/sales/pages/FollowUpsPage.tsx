import { FadeIn } from "@/shared/motion";
import { FollowUpsView } from "../components/follow-ups";
import { isOpenStage } from "../config/status";
import { getDeals, getFollowUps, getLeads, getQuotations, getRequestTime, getSettings, getStaleDeals } from "../services";
import type { Ref } from "../types";

export async function FollowUpsPage() {
  const [followUps, leads, deals, quotations, now, stale, { settings }] = await Promise.all([
    getFollowUps(),
    getLeads(),
    getDeals(),
    getQuotations(),
    getRequestTime(),
    getStaleDeals(),
    getSettings(),
  ]);
  const relatedOptions: Ref[] = [
    ...leads.map((l) => ({ kind: "lead" as const, id: l.id, label: `${l.name} — ${l.company}` })),
    ...deals.filter((d) => isOpenStage(d.stage)).map((d) => ({ kind: "deal" as const, id: d.id, label: d.title })),
    ...quotations.map((q) => ({ kind: "quotation" as const, id: q.id, label: `${q.id} — ${q.client}` })),
  ];
  return (
    <FadeIn>
      {/* `now` comes from the server so grouping is identical on server and client. */}
      <FollowUpsView followUps={followUps} relatedOptions={relatedOptions} now={now} stale={stale} staleAfterDays={settings.staleAfterDays} />
    </FadeIn>
  );
}
