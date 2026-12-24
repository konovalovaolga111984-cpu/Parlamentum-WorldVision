import { feature } from "topojson-client";
import countries from "i18n-iso-countries";
import topo from "world-atlas/countries-110m.json";

export type WorldFeature = { type: "Feature"; id?: string | number; properties: { name: string }; geometry: unknown };

const fc = feature(topo as never, (topo as unknown as { objects: { countries: never } }).objects.countries) as unknown as {
  features: WorldFeature[];
};

export const WORLD: { f: WorldFeature; code: string | null }[] = fc.features.map((f) => ({
  f,
  code: f.id !== undefined ? (countries.numericToAlpha2(String(f.id).padStart(3, "0")) ?? null) : null,
}));
