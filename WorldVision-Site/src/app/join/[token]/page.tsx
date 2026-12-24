"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { api, ROLE_LABELS } from "@/lib/client";
import { useAuth } from "@/components/Providers";
import { Alert, CountryLabel, Spinner, TeamAvatar } from "@/components/ui";

export default function JoinPage() {
  const { token } = useParams<{ token: string }>();
  const { user, loading, refresh } = useAuth();
  const router = useRouter();
  const [info, setInfo] = useState<{ role: string; team: { id: number; name: string; countryCode: string } } | null>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    api<typeof info>(`/api/invites/${token}`).then(setInfo).catch((e) => setErr(e.message));
  }, [token]);

  async function accept() {
    try {
      await api(`/api/invites/${token}`, { body: {} });
      await refresh();
      router.push("/dashboard");
    } catch (e) {
      setErr((e as Error).message);
    }
  }

  if (!info && !err) return <Spinner />;
  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="card p-6 text-center">
        <h1 className="text-2xl font-extrabold">Приглашение в команду</h1>
        {info && (
          <div className="mt-5 space-y-3">
            <div className="flex justify-center"><TeamAvatar name={info.team.name} size={72} /></div>
            <div className="text-xl font-bold">{info.team.name}</div>
            <CountryLabel code={info.team.countryCode} className="text-muted" />
            <p>Роль: <span className="badge">{ROLE_LABELS[info.role]}</span></p>
            {loading ? <Spinner /> : user ? (
              <button className="btn btn-primary w-full" onClick={accept}>Принять приглашение</button>
            ) : (
              <Link href={`/login?next=/join/${token}`} className="btn btn-primary w-full">Войти, чтобы принять</Link>
            )}
          </div>
        )}
        {err && <div className="mt-4"><Alert kind="error">{err}</Alert></div>}
      </div>
    </div>
  );
}
