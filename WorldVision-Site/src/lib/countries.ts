export type Continent = "europe" | "asia" | "americas" | "africa" | "oceania";

export const CONTINENTS: Continent[] = ["europe", "asia", "americas", "africa", "oceania"];

const BY_CONTINENT: Record<Continent, string> = {
  europe:
    "AL AD AT BY BE BA BG HR CY CZ DK EE FI FR DE GR HU IS IE IT LV LI LT LU MT MD MC ME NL MK NO PL PT RO RU SM RS SK SI ES SE CH UA GB VA",
  asia: "AF AM AZ BH BD BT BN KH CN GE IN ID IR IQ IL JP JO KZ KW KG LA LB MY MV MN MM NP KP OM PK PS PH QA SA SG KR LK SY TW TJ TH TL TR TM AE UZ VN YE",
  africa:
    "DZ AO BJ BW BF BI CV CM CF TD KM CG CD CI DJ EG GQ ER SZ ET GA GM GH GN GW KE LS LR LY MG MW ML MR MU MA MZ NA NE NG RW ST SN SC SL SO ZA SS SD TZ TG TN UG ZM ZW",
  americas:
    "AG AR BS BB BZ BO BR CA CL CO CR CU DM DO EC SV GD GT GY HT HN JM MX NI PA PY PE KN LC VC SR TT US UY VE",
  oceania: "AU FJ KI MH FM NR NZ PW PG WS SB TO TV VU",
};

export const COUNTRIES: { code: string; continent: Continent }[] = (
  Object.keys(BY_CONTINENT) as Continent[]
).flatMap((c) => BY_CONTINENT[c].split(" ").map((code) => ({ code, continent: c })));

export const CONTINENT_OF: Record<string, Continent> = Object.fromEntries(
  COUNTRIES.map((c) => [c.code, c.continent]),
);

export function isCountry(code: string) {
  return code in CONTINENT_OF;
}

export function flag(code: string) {
  if (!code || code.length !== 2) return "🏳️";
  return code
    .toUpperCase()
    .replace(/./g, (ch) => String.fromCodePoint(127397 + ch.charCodeAt(0)));
}

const dnCache: Record<string, Intl.DisplayNames> = {};
export function countryName(code: string, locale = "en") {
  try {
    const dn = (dnCache[locale] ??= new Intl.DisplayNames([locale], { type: "region" }));
    return dn.of(code) ?? code;
  } catch {
    return code;
  }
}
