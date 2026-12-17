import { declareIncident } from "@/app/actions";
import { SERVICES, SEVERITIES } from "@/lib/config";
import { currentUser } from "@/lib/logic";

export default async function NewIncident() {
  const user = await currentUser();
  return (
    <div className="card narrow">
      <h1>Declare an incident</h1>
      <p className="muted">Only the title is required. You ({user.name}) become Incident Commander; hand it off any time.</p>
      <form action={declareIncident} className="stack">
        <label>
          Title *
          <input name="title" required placeholder="e.g. Checkout failing for all users" autoFocus />
        </label>
        <label>
          Severity
          <select name="severity" defaultValue="3">
            {([1, 2, 3, 4] as const).map((s) => (
              <option key={s} value={s}>
                {SEVERITIES[s].label}: {SEVERITIES[s].definition}
              </option>
            ))}
          </select>
        </label>
        <fieldset>
          <legend>Affected services (on-call gets paged)</legend>
          <div className="row wrap">
            {SERVICES.map((s) => (
              <label key={s.id} className="check">
                <input type="checkbox" name="services" value={s.id} /> {s.name} <span className="muted">({s.team})</span>
              </label>
            ))}
          </div>
        </fieldset>
        <label>
          Description
          <textarea name="description" rows={3} placeholder="What are you seeing?" />
        </label>
        <label className="check">
          <input type="checkbox" name="private" /> Private incident (e.g. security): only invited people can see it, no announcements
        </label>
        <button type="submit" className="danger">Declare incident</button>
      </form>
    </div>
  );
}
