import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import UserPicker from "@/components/UserPicker";
import { USERS } from "@/lib/config";
import { currentUser } from "@/lib/logic";

export const metadata: Metadata = {
  title: "IncidentHub",
  description: "Incident management demo",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  return (
    <html lang="en">
      <body>
        <header className="topbar">
          <Link href="/" className="brand">
            IncidentHub <span className="muted">demo</span>
          </Link>
          <UserPicker key={user.id} users={USERS} currentId={user.id} />
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
