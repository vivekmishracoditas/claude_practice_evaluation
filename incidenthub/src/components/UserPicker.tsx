"use client";

import { switchUser } from "@/app/actions";
import type { User } from "@/lib/types";

export default function UserPicker({ users, currentId }: { users: User[]; currentId: string }) {
  return (
    <form action={switchUser} className="userpicker">
      <label>
        Signed in as (SSO simulated){" "}
        <select name="uid" defaultValue={currentId} onChange={(e) => e.currentTarget.form?.requestSubmit()}>
          {users.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name} - {u.title}
            </option>
          ))}
        </select>
      </label>
    </form>
  );
}
