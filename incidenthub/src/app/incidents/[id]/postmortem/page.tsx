import Link from "next/link";
import { notFound } from "next/navigation";
import { savePostmortem } from "@/app/actions";
import { userName } from "@/lib/config";
import { getIncident } from "@/lib/db";
import { canView, currentUser, fmtTime, isIC } from "@/lib/logic";

const STATUSES = [
  { value: "draft", label: "Save as draft" },
  { value: "in_review", label: "Send for review" },
  { value: "published", label: "Publish (closes incident)" },
] as const;

export default async function PostmortemPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const inc = getIncident(Number(id));
  if (!inc || !inc.postmortem) notFound();
  const user = await currentUser();
  if (!canView(inc, user)) notFound();
  const pm = inc.postmortem;
  const canEdit = user.id === pm.ownerId || isIC(inc, user);

  return (
    <div className="card stack">
      <div className="muted">
        <Link href={`/incidents/${inc.id}`}>← INC-{inc.id} {inc.title}</Link>
      </div>
      <h1>Postmortem</h1>
      <div className="row wrap">
        <span className={`badge pm-${pm.status}`}>{pm.status.replace("_", " ")}</span>
        <span className="muted">Owner {userName(pm.ownerId)} · due {fmtTime(pm.dueAt)}</span>
        {pm.publishedAt && <span className="muted">· published {fmtTime(pm.publishedAt)}</span>}
      </div>
      <p className="muted small">Pre-filled from the incident: summary, impact, timeline, tasks and participants. Blameless format.</p>
      {canEdit && pm.status !== "published" ? (
        <form action={savePostmortem} className="stack">
          <input type="hidden" name="incidentId" value={inc.id} />
          <textarea name="content" rows={28} defaultValue={pm.content} className="mono" />
          <div className="row">
            {STATUSES.map((s) => (
              <button key={s.value} type="submit" name="status" value={s.value} className={s.value === "published" ? "success" : "secondary"}>
                {s.label}
              </button>
            ))}
          </div>
        </form>
      ) : (
        <>
          {!canEdit && <p className="muted">Only the owner or IC can edit.</p>}
          <pre className="mono doc">{pm.content}</pre>
        </>
      )}
    </div>
  );
}
