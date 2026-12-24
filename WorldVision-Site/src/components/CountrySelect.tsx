"use client";

import { useMemo, useState } from "react";
import { Combobox, ComboboxInput, ComboboxOption, ComboboxOptions } from "@headlessui/react";
import { COUNTRIES, flag } from "@/lib/countries";
import { useI18n } from "@/components/Providers";

export default function CountrySelect({ value, onChange, placeholder = "Выберите страну…" }: { value: string; onChange: (code: string) => void; placeholder?: string }) {
  const { country } = useI18n();
  const [q, setQ] = useState("");
  const list = useMemo(
    () => COUNTRIES.map((c) => ({ ...c, name: country(c.code) })).sort((a, b) => a.name.localeCompare(b.name)),
    [country],
  );
  const filtered = q ? list.filter((c) => c.name.toLowerCase().includes(q.toLowerCase()) || c.code.toLowerCase() === q.toLowerCase()) : list;
  return (
    <Combobox value={value} onChange={(v: string | null) => v && onChange(v)} onClose={() => setQ("")}>
      <ComboboxInput
        className="input"
        placeholder={placeholder}
        autoComplete="off"
        displayValue={(code: string) => (code ? `${flag(code)} ${country(code)}` : "")}
        onChange={(e) => setQ(e.target.value)}
      />
      <ComboboxOptions anchor="bottom start" className="card z-50 mt-1 max-h-64 w-(--input-width) overflow-auto p-1 shadow-xl empty:invisible">
        {filtered.map((c) => (
          <ComboboxOption key={c.code} value={c.code} className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm data-[focus]:bg-soft data-[selected]:font-bold">
            <span className="text-lg">{flag(c.code)}</span> {c.name}
          </ComboboxOption>
        ))}
      </ComboboxOptions>
    </Combobox>
  );
}
