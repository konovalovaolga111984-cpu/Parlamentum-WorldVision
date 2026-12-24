"use client";

import { useState } from "react";
import Link from "next/link";
import { api } from "@/lib/client";
import { Alert } from "@/components/ui";

export default function ResetPage() {
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    const token = new URLSearchParams(location.search).get("token") || "";
    try {
      await api("/api/auth/reset", { body: { token, password } });
      setDone(true);
    } catch (e) {
      setErr((e as Error).message);
    }
  }
  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="card p-6">
        <h1 className="text-2xl font-extrabold">Новый пароль</h1>
        {done ? (
          <div className="mt-4 space-y-3">
            <Alert kind="success">Пароль обновлён!</Alert>
            <Link href="/login" className="btn btn-primary">Войти</Link>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-4 space-y-4">
            <div>
              <label className="label">Новый пароль</label>
              <input className="input" type="password" minLength={6} required value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            {err && <Alert kind="error">{err}</Alert>}
            <button className="btn btn-primary w-full">Сохранить пароль</button>
          </form>
        )}
      </div>
    </div>
  );
}
