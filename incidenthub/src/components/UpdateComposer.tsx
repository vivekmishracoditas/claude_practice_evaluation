"use client";

import { useState } from "react";
import { publishUpdate } from "@/app/actions";

export default function UpdateComposer({
  incidentId,
  templates,
  destinations,
}: {
  incidentId: number;
  templates: Record<string, string>;
  destinations: string[];
}) {
  const names = Object.keys(templates);
  const [audience, setAudience] = useState(names[0]);
  const [body, setBody] = useState(templates[names[0]]);
  return (
    <form action={publishUpdate} className="stack">
      <input type="hidden" name="incidentId" value={incidentId} />
      <input type="hidden" name="audience" value={audience} />
      <label>
        Template{" "}
        <select
          value={audience}
          onChange={(e) => {
            setAudience(e.target.value);
            setBody(templates[e.target.value]);
          }}
        >
          {names.map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
      </label>
      <textarea name="body" rows={6} value={body} onChange={(e) => setBody(e.target.value)} />
      <div className="row wrap">
        {destinations.map((d, i) => (
          <label key={d} className="check">
            <input type="checkbox" name="destinations" value={d} defaultChecked={i < 2} /> {d}
          </label>
        ))}
      </div>
      <button type="submit">Publish update</button>
    </form>
  );
}
