import Link from "next/link";
import { notFound } from "next/navigation";
import {
  addAction, addNote, assignRole, createPostmortem, setActionStatus, setSeverity, setStatus, updateSummary,
} from "@/app/actions";
import AutoRefresh from "@/components/AutoRefresh";
import UpdateComposer from "@/components/UpdateComposer";
import { SEVERITIES, STATUS_LABEL, USERS, service, userName } from "@/lib/config";
import { getIncident } from "@/lib/db";
import {
  canPublish, canView, currentUser, fmtTime, incidentDuration, isIC, updateCountdown, updateTemplates,
} from "@/lib/logic";
import type { Status } from "@/lib/types";

const FLOW: Status[] = ["investigating", "identified", "monitoring", "resolved"];

export default async function IncidentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const inc = getIncident(Number(id));
  if (!inc) notFound();
  const user = await currentUser();
  if (!canView(inc, user)) {
    return (
      <div className="card narrow">
        <h1>Private incident</h1>
        <p>INC-{inc.id} is private. Only invited people can see it. Ask the Incident Commander to add you.</p>
      </div>
    );
  }

  const ic = isIC(inc, user);
  const active = inc.status !== "resolved" && inc.status !== "closed";
  const due = updateCountdown(inc);
  const overdue = due?.overdue;
  const hidden = <input type="hidden" name="incidentId" value={inc.id} />;
  const destinations = inc.isPrivate ? [inc.slackChannel] : [inc.slackChannel, "#incidents", "leadership@company.example"];
  const timeline = [...inc.timeline].reverse();

  return (
    <div className="stack">
      <AutoRefresh />
      <div className="card">
        <div className="row between wrap">
          <div>
            <div className="muted">INC-{inc.id} · {inc.slackChannel} · declared {fmtTime(inc.declaredAt)}</div>
            <h1>{inc.title}</h1>
            <div className="row wrap">
              <span className={`badge sev${inc.severity}`}>{SEVERITIES[inc.severity].label}</span>
              <span className={`badge st-${inc.status}`}>{STATUS_LABEL[inc.status]}</span>
              {inc.isPrivate && <span className="badge private">Private</span>}
              <span className="muted">Duration {incidentDuration(inc)}</span>
            </div>
          </div>
          <div className={`due ${overdue ? "overdue" : ""}`}>
            {due ? (
              <>
                Next update {overdue ? "OVERDUE by " : "due in "}
                <strong>{due.text}</strong>
                <div className="muted small">Reminder sent to {userName(inc.commsId ?? inc.icId)} (simulated)</div>
              </>
            ) : (
              <span className="muted">No update cadence for this severity/status</span>
            )}
          </div>
        </div>
        {inc.description && <p>{inc.description}</p>}
      </div>

      <div className="grid">
        <div className="stack">
          <section className="card">
            <h2>Current summary</h2>
            <form action={updateSummary} className="stack">
              {hidden}
              <textarea name="summary" rows={3} defaultValue={inc.summary} placeholder="What do we know right now? (shown to everyone who joins)" />
              <input name="impact" defaultValue={inc.impact} placeholder="Customer impact, e.g. 100% of checkouts failing" />
              <div className="row between">
                <span className="muted small">Last updated by {userName(inc.summaryUpdatedById)} at {fmtTime(inc.summaryUpdatedAt)}</span>
                <button type="submit">Save summary</button>
              </div>
            </form>
          </section>

          <section className="card">
            <h2>Stakeholder updates ({inc.updates.length})</h2>
            {canPublish(inc, user) && active ? (
              <UpdateComposer key={`${inc.summaryUpdatedAt}-${inc.status}-${inc.severity}-${inc.commsId}`} incidentId={inc.id} templates={updateTemplates(inc)} destinations={destinations} />
            ) : (
              <p className="muted">{active ? "Only the IC or Communications Lead can publish updates." : "Incident is no longer active."}</p>
            )}
            {[...inc.updates].reverse().map((u) => (
              <div key={u.id} className="update">
                <div className="muted small">
                  {fmtTime(u.at)} · {userName(u.byId)} · {u.audience} · to {u.destinations.join(", ")}
                </div>
                <pre>{u.body}</pre>
              </div>
            ))}
          </section>

          <section className="card">
            <h2>Timeline</h2>
            <form action={addNote} className="row">
              {hidden}
              <input name="text" placeholder="Add a note, finding or decision" />
              <select name="source" defaultValue="manual">
                <option value="manual">Note</option>
                <option value="slack">📌 Pinned Slack message</option>
              </select>
              <button type="submit">Add</button>
            </form>
            <ol className="timeline">
              {timeline.map((e) => (
                <li key={e.id} className={`src-${e.source}`}>
                  <span className="muted small">{fmtTime(e.at)}</span>{" "}
                  <span className="tag">{e.source === "slack" ? "📌 Slack" : e.source === "manual" ? "Note" : "System"}</span>{" "}
                  {e.text}
                  {e.actorId && <span className="muted"> · {userName(e.actorId)}</span>}
                </li>
              ))}
            </ol>
          </section>
        </div>

        <div className="stack">
          <section className="card">
            <h2>Status</h2>
            {ic ? (
              <>
                <div className="row wrap">
                  {active
                    ? FLOW.filter((s) => s !== inc.status).map((s) => (
                        <form key={s} action={setStatus}>
                          {hidden}
                          <input type="hidden" name="status" value={s} />
                          <button type="submit" className={s === "resolved" ? "success" : "secondary"}>{STATUS_LABEL[s]}</button>
                        </form>
                      ))
                    : (
                        <form action={setStatus}>
                          {hidden}
                          <input type="hidden" name="status" value="investigating" />
                          <button type="submit" className="secondary">Reopen</button>
                        </form>
                      )}
                </div>
                <form action={setSeverity} className="row">
                  {hidden}
                  <select name="severity" defaultValue={inc.severity}>
                    {([1, 2, 3, 4] as const).map((s) => (
                      <option key={s} value={s}>{SEVERITIES[s].label}</option>
                    ))}
                  </select>
                  <button type="submit" className="secondary">Change severity</button>
                </form>
              </>
            ) : (
              <p className="muted">Only the Incident Commander can change status and severity.</p>
            )}
            {inc.postmortem ? (
              <p>
                <Link href={`/incidents/${inc.id}/postmortem`}>Postmortem ({inc.postmortem.status.replace("_", " ")})</Link>
                <span className="muted small"> · owner {userName(inc.postmortem.ownerId)} · due {fmtTime(inc.postmortem.dueAt)}</span>
              </p>
            ) : (
              !active && (
                <form action={createPostmortem}>
                  {hidden}
                  <button type="submit" className="secondary">Create postmortem (optional)</button>
                </form>
              )
            )}
          </section>

          <section className="card">
            <h2>People</h2>
            <dl>
              <dt>Incident Commander</dt>
              <dd>{userName(inc.icId)}{ic && " (you)"}</dd>
              <dt>Communications Lead</dt>
              <dd>{inc.commsId ? userName(inc.commsId) : <span className="muted">Unassigned (IC gets reminders)</span>}</dd>
              <dt>Participants ({inc.participantIds.length})</dt>
              <dd>{inc.participantIds.map(userName).join(", ")}</dd>
            </dl>
            {ic && active && (
              <form action={assignRole} className="row wrap">
                {hidden}
                <select name="role" defaultValue="responder">
                  <option value="responder">Page as responder</option>
                  <option value="comms">Make Comms Lead</option>
                  <option value="ic">Hand off IC to</option>
                </select>
                <select name="userId">
                  {USERS.map((u) => (
                    <option key={u.id} value={u.id}>{u.name}</option>
                  ))}
                </select>
                <button type="submit" className="secondary">Apply</button>
              </form>
            )}
          </section>

          <section className="card">
            <h2>Affected services</h2>
            {inc.serviceIds.length === 0 && <p className="muted">None set.</p>}
            <ul className="plain">
              {inc.serviceIds.map((sid) => {
                const s = service(sid);
                return (
                  <li key={sid}>
                    <strong>{sid}</strong>
                    {s && (
                      <span className="muted small">
                        {" "}· {s.team} · on-call {userName(s.onCallId)} · <a href={s.runbook}>runbook</a>
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="card">
            <h2>Tasks ({inc.actions.filter((a) => a.status !== "done").length} open)</h2>
            <ul className="plain">
              {inc.actions.map((a) => (
                <li key={`${a.id}-${a.status}`} className={`task ${a.status}`}>
                  <form action={setActionStatus} className="row">
                    {hidden}
                    <input type="hidden" name="actionId" value={a.id} />
                    <select name="status" defaultValue={a.status}>
                      <option value="open">Open</option>
                      <option value="in_progress">In progress</option>
                      <option value="done">Done</option>
                    </select>
                    <button type="submit" className="secondary small">Set</button>
                    <span>
                      {a.title} <span className="muted small">· {userName(a.ownerId)} · {a.type}</span>
                    </span>
                  </form>
                </li>
              ))}
            </ul>
            <form action={addAction} className="stack">
              {hidden}
              <input name="title" placeholder="New task, e.g. Roll back deploy 4512" />
              <div className="row">
                <select name="ownerId" defaultValue={user.id}>
                  {USERS.map((u) => (
                    <option key={u.id} value={u.id}>{u.name}</option>
                  ))}
                </select>
                <select name="type" defaultValue={active ? "mitigation" : "follow-up"}>
                  <option value="mitigation">Mitigation</option>
                  <option value="follow-up">Follow-up</option>
                </select>
                <button type="submit">Add task</button>
              </div>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
