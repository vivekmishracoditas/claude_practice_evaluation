import Link from "next/link";
import { ACTIVE_STATUSES, SEVERITIES, STATUS_LABEL, userName } from "@/lib/config";
import { readDB } from "@/lib/db";
import { canView, currentUser, fmtTime, incidentDuration } from "@/lib/logic";

export default async function Home() {
  const user = await currentUser();
  const all = readDB().incidents;
  const incidents = all.filter((i) => canView(i, user)).sort((a, b) => b.id - a.id);
  const hiddenPrivate = all.length - incidents.length;
  const open = incidents.filter((i) => ACTIVE_STATUSES.includes(i.status));
  const past = incidents.filter((i) => !ACTIVE_STATUSES.includes(i.status));

  return (
    <div className="stack">
      <div className="row between">
        <h1>Incidents</h1>
        <Link href="/incidents/new" className="button danger">
          Declare incident
        </Link>
      </div>
      <Table title={`Open (${open.length})`} rows={open} empty="No open incidents. All quiet." />
      <Table title={`Resolved and closed (${past.length})`} rows={past} empty="None yet." />
      {hiddenPrivate > 0 && (
        <p className="muted">{hiddenPrivate} private incident(s) hidden: only invited people can see them.</p>
      )}
    </div>
  );
}

function Table({ title, rows, empty }: { title: string; rows: ReturnType<typeof readDB>["incidents"]; empty: string }) {
  return (
    <section className="card">
      <h2>{title}</h2>
      {rows.length === 0 ? (
        <p className="muted">{empty}</p>
      ) : (
        <div className="tablewrap">
        <table>
          <thead>
            <tr>
              <th>ID</th><th>Title</th><th>Severity</th><th>Status</th><th>Services</th><th>IC</th><th>Duration</th><th>Started</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((i) => (
              <tr key={i.id}>
                <td><Link href={`/incidents/${i.id}`}>INC-{i.id}</Link></td>
                <td>
                  <Link href={`/incidents/${i.id}`}>{i.title}</Link>
                  {i.isPrivate && <span className="badge private">Private</span>}
                </td>
                <td><span className={`badge sev${i.severity}`}>{SEVERITIES[i.severity].label}</span></td>
                <td><span className={`badge st-${i.status}`}>{STATUS_LABEL[i.status]}</span></td>
                <td>{i.serviceIds.join(", ") || "-"}</td>
                <td>{userName(i.icId)}</td>
                <td>{incidentDuration(i)}</td>
                <td>{fmtTime(i.declaredAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      )}
    </section>
  );
}
