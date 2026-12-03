/**
 * Where a Problem happens. No database imports, so the browser form and the Earth view share it.
 *
 *   everywhere   it happens in every country (shown connected to the whole Earth)
 *   country      it happens across one country
 *   place        it happens in one city or area
 *
 * Places are cities, never exact addresses: a Problem is public, and a precise point could
 * point at someone's home. Positions are approximate centres, good enough for a globe.
 */

export const REACHES = ["everywhere", "country", "place"] as const;
export type Reach = (typeof REACHES)[number];

export const REACH_LABELS: Record<Reach, string> = {
  everywhere: "Everywhere",
  country: "Across one country",
  place: "In one city or area",
};

/** `num` is the ISO 3166-1 numeric code, which is how the world map names country shapes. */
export type Country = { code: string; num: string; name: string; lat: number; lng: number };
export type Place = { id: string; name: string; country: string; lat: number; lng: number };

export const COUNTRIES: Country[] = [
  { code: "AF", num: "004", name: "Afghanistan", lat: 33.9, lng: 67.7 },
  { code: "AR", num: "032", name: "Argentina", lat: -38.4, lng: -63.6 },
  { code: "AU", num: "036", name: "Australia", lat: -25.3, lng: 133.8 },
  { code: "BD", num: "050", name: "Bangladesh", lat: 23.7, lng: 90.4 },
  { code: "BR", num: "076", name: "Brazil", lat: -10.3, lng: -53.1 },
  { code: "BT", num: "064", name: "Bhutan", lat: 27.5, lng: 90.4 },
  { code: "CA", num: "124", name: "Canada", lat: 56.1, lng: -106.3 },
  { code: "CL", num: "152", name: "Chile", lat: -35.7, lng: -71.5 },
  { code: "CN", num: "156", name: "China", lat: 35.9, lng: 104.2 },
  { code: "CO", num: "170", name: "Colombia", lat: 4.6, lng: -74.3 },
  { code: "DE", num: "276", name: "Germany", lat: 51.2, lng: 10.5 },
  { code: "EG", num: "818", name: "Egypt", lat: 26.8, lng: 30.8 },
  { code: "ES", num: "724", name: "Spain", lat: 40.5, lng: -3.7 },
  { code: "ET", num: "231", name: "Ethiopia", lat: 9.1, lng: 40.5 },
  { code: "FR", num: "250", name: "France", lat: 46.6, lng: 2.2 },
  { code: "GB", num: "826", name: "United Kingdom", lat: 54.0, lng: -2.5 },
  { code: "GH", num: "288", name: "Ghana", lat: 7.9, lng: -1.0 },
  { code: "ID", num: "360", name: "Indonesia", lat: -2.5, lng: 118.0 },
  { code: "IN", num: "356", name: "India", lat: 22.0, lng: 79.0 },
  { code: "IR", num: "364", name: "Iran", lat: 32.4, lng: 53.7 },
  { code: "IT", num: "380", name: "Italy", lat: 42.8, lng: 12.6 },
  { code: "JP", num: "392", name: "Japan", lat: 36.2, lng: 138.3 },
  { code: "KE", num: "404", name: "Kenya", lat: 0.0, lng: 37.9 },
  { code: "KR", num: "410", name: "South Korea", lat: 36.5, lng: 127.9 },
  { code: "LK", num: "144", name: "Sri Lanka", lat: 7.9, lng: 80.7 },
  { code: "MM", num: "104", name: "Myanmar", lat: 21.9, lng: 95.9 },
  { code: "MX", num: "484", name: "Mexico", lat: 23.6, lng: -102.6 },
  { code: "MY", num: "458", name: "Malaysia", lat: 4.2, lng: 102.0 },
  { code: "NG", num: "566", name: "Nigeria", lat: 9.1, lng: 8.7 },
  { code: "NP", num: "524", name: "Nepal", lat: 28.4, lng: 84.1 },
  { code: "NL", num: "528", name: "Netherlands", lat: 52.1, lng: 5.3 },
  { code: "NZ", num: "554", name: "New Zealand", lat: -41.0, lng: 174.0 },
  { code: "PE", num: "604", name: "Peru", lat: -9.2, lng: -75.0 },
  { code: "PH", num: "608", name: "Philippines", lat: 12.9, lng: 121.8 },
  { code: "PK", num: "586", name: "Pakistan", lat: 30.4, lng: 69.3 },
  { code: "RU", num: "643", name: "Russia", lat: 61.5, lng: 105.3 },
  { code: "SA", num: "682", name: "Saudi Arabia", lat: 23.9, lng: 45.1 },
  { code: "SE", num: "752", name: "Sweden", lat: 60.1, lng: 18.6 },
  { code: "SG", num: "702", name: "Singapore", lat: 1.35, lng: 103.8 },
  { code: "TH", num: "764", name: "Thailand", lat: 15.9, lng: 100.9 },
  { code: "TR", num: "792", name: "Türkiye", lat: 39.0, lng: 35.2 },
  { code: "TZ", num: "834", name: "Tanzania", lat: -6.4, lng: 34.9 },
  { code: "UA", num: "804", name: "Ukraine", lat: 48.4, lng: 31.2 },
  { code: "AE", num: "784", name: "United Arab Emirates", lat: 23.4, lng: 53.8 },
  { code: "UG", num: "800", name: "Uganda", lat: 1.4, lng: 32.3 },
  { code: "US", num: "840", name: "United States", lat: 39.8, lng: -98.6 },
  { code: "VN", num: "704", name: "Vietnam", lat: 14.1, lng: 108.3 },
  { code: "ZA", num: "710", name: "South Africa", lat: -30.6, lng: 22.9 },
];

export const PLACES: Place[] = [
  // India
  { id: "ahmedabad", name: "Ahmedabad", country: "IN", lat: 23.02, lng: 72.57 },
  { id: "bengaluru", name: "Bengaluru", country: "IN", lat: 12.97, lng: 77.59 },
  { id: "bhopal", name: "Bhopal", country: "IN", lat: 23.26, lng: 77.41 },
  { id: "bhubaneswar", name: "Bhubaneswar", country: "IN", lat: 20.3, lng: 85.82 },
  { id: "chandigarh", name: "Chandigarh", country: "IN", lat: 30.73, lng: 76.78 },
  { id: "chennai", name: "Chennai", country: "IN", lat: 13.08, lng: 80.27 },
  { id: "coimbatore", name: "Coimbatore", country: "IN", lat: 11.02, lng: 76.96 },
  { id: "delhi", name: "Delhi", country: "IN", lat: 28.61, lng: 77.21 },
  { id: "guwahati", name: "Guwahati", country: "IN", lat: 26.14, lng: 91.74 },
  { id: "hyderabad", name: "Hyderabad", country: "IN", lat: 17.39, lng: 78.49 },
  { id: "indore", name: "Indore", country: "IN", lat: 22.72, lng: 75.86 },
  { id: "jaipur", name: "Jaipur", country: "IN", lat: 26.91, lng: 75.79 },
  { id: "kochi", name: "Kochi", country: "IN", lat: 9.93, lng: 76.27 },
  { id: "kolkata", name: "Kolkata", country: "IN", lat: 22.57, lng: 88.36 },
  { id: "lucknow", name: "Lucknow", country: "IN", lat: 26.85, lng: 80.95 },
  { id: "madurai", name: "Madurai", country: "IN", lat: 9.93, lng: 78.12 },
  { id: "mumbai", name: "Mumbai", country: "IN", lat: 19.08, lng: 72.88 },
  { id: "mysuru", name: "Mysuru", country: "IN", lat: 12.3, lng: 76.64 },
  { id: "nagpur", name: "Nagpur", country: "IN", lat: 21.15, lng: 79.09 },
  { id: "patna", name: "Patna", country: "IN", lat: 25.59, lng: 85.14 },
  { id: "pune", name: "Pune", country: "IN", lat: 18.52, lng: 73.86 },
  { id: "ranchi", name: "Ranchi", country: "IN", lat: 23.34, lng: 85.31 },
  { id: "surat", name: "Surat", country: "IN", lat: 21.17, lng: 72.83 },
  { id: "thiruvananthapuram", name: "Thiruvananthapuram", country: "IN", lat: 8.52, lng: 76.94 },
  { id: "tiruchirappalli", name: "Tiruchirappalli", country: "IN", lat: 10.79, lng: 78.7 },
  { id: "varanasi", name: "Varanasi", country: "IN", lat: 25.32, lng: 82.97 },
  { id: "visakhapatnam", name: "Visakhapatnam", country: "IN", lat: 17.69, lng: 83.22 },
  // Rest of the world
  { id: "dhaka", name: "Dhaka", country: "BD", lat: 23.81, lng: 90.41 },
  { id: "kathmandu", name: "Kathmandu", country: "NP", lat: 27.72, lng: 85.32 },
  { id: "colombo", name: "Colombo", country: "LK", lat: 6.93, lng: 79.86 },
  { id: "karachi", name: "Karachi", country: "PK", lat: 24.86, lng: 67.01 },
  { id: "lahore", name: "Lahore", country: "PK", lat: 31.55, lng: 74.34 },
  { id: "dubai", name: "Dubai", country: "AE", lat: 25.2, lng: 55.27 },
  { id: "singapore", name: "Singapore", country: "SG", lat: 1.35, lng: 103.82 },
  { id: "kuala-lumpur", name: "Kuala Lumpur", country: "MY", lat: 3.14, lng: 101.69 },
  { id: "jakarta", name: "Jakarta", country: "ID", lat: -6.2, lng: 106.85 },
  { id: "manila", name: "Manila", country: "PH", lat: 14.6, lng: 120.98 },
  { id: "bangkok", name: "Bangkok", country: "TH", lat: 13.76, lng: 100.5 },
  { id: "hanoi", name: "Hanoi", country: "VN", lat: 21.03, lng: 105.85 },
  { id: "beijing", name: "Beijing", country: "CN", lat: 39.9, lng: 116.41 },
  { id: "shanghai", name: "Shanghai", country: "CN", lat: 31.23, lng: 121.47 },
  { id: "tokyo", name: "Tokyo", country: "JP", lat: 35.68, lng: 139.69 },
  { id: "seoul", name: "Seoul", country: "KR", lat: 37.57, lng: 126.98 },
  { id: "sydney", name: "Sydney", country: "AU", lat: -33.87, lng: 151.21 },
  { id: "nairobi", name: "Nairobi", country: "KE", lat: -1.29, lng: 36.82 },
  { id: "lagos", name: "Lagos", country: "NG", lat: 6.52, lng: 3.38 },
  { id: "accra", name: "Accra", country: "GH", lat: 5.6, lng: -0.19 },
  { id: "cairo", name: "Cairo", country: "EG", lat: 30.04, lng: 31.24 },
  { id: "johannesburg", name: "Johannesburg", country: "ZA", lat: -26.2, lng: 28.05 },
  { id: "london", name: "London", country: "GB", lat: 51.51, lng: -0.13 },
  { id: "paris", name: "Paris", country: "FR", lat: 48.86, lng: 2.35 },
  { id: "berlin", name: "Berlin", country: "DE", lat: 52.52, lng: 13.41 },
  { id: "madrid", name: "Madrid", country: "ES", lat: 40.42, lng: -3.7 },
  { id: "new-york", name: "New York", country: "US", lat: 40.71, lng: -74.01 },
  { id: "san-francisco", name: "San Francisco", country: "US", lat: 37.77, lng: -122.42 },
  { id: "toronto", name: "Toronto", country: "CA", lat: 43.65, lng: -79.38 },
  { id: "mexico-city", name: "Mexico City", country: "MX", lat: 19.43, lng: -99.13 },
  { id: "sao-paulo", name: "São Paulo", country: "BR", lat: -23.55, lng: -46.63 },
  { id: "bogota", name: "Bogotá", country: "CO", lat: 4.71, lng: -74.07 },
  { id: "buenos-aires", name: "Buenos Aires", country: "AR", lat: -34.6, lng: -58.38 },
];

const COUNTRY_BY_CODE = new Map(COUNTRIES.map((c) => [c.code, c]));
const PLACE_BY_ID = new Map(PLACES.map((p) => [p.id, p]));

export const findCountry = (code: string | null | undefined) => (code ? COUNTRY_BY_CODE.get(code) ?? null : null);
export const findPlace = (id: string | null | undefined) => (id ? PLACE_BY_ID.get(id) ?? null : null);

/** A Problem's location as stored: the reach, plus the country or place it names. */
export type ProblemLocation = { reach: Reach; country: Country | null; place: Place | null };

/** "Everywhere", "India", or "Chennai, India". */
export function locationLabel(loc: ProblemLocation): string {
  if (loc.reach === "place" && loc.place) return `${loc.place.name}, ${findCountry(loc.place.country)?.name ?? loc.place.country}`;
  if (loc.reach === "country" && loc.country) return loc.country.name;
  return "Everywhere";
}

/** Builds a location from stored columns, tolerating codes that are no longer in the lists. */
export function toLocation(reach: Reach, countryCode: string | null, placeId: string | null): ProblemLocation {
  const place = reach === "place" ? findPlace(placeId) : null;
  const country = reach === "country" ? findCountry(countryCode) : place ? findCountry(place.country) : null;
  if (reach === "place" && !place) return { reach: "everywhere", country: null, place: null };
  if (reach === "country" && !country) return { reach: "everywhere", country: null, place: null };
  return { reach, country, place };
}

/**
 * Checks what the form sent. Missing reach means everywhere (older clients, tests). Returns the
 * columns to store, or an error for the form's "location" field.
 */
export function checkLocation(input: {
  reach?: string | null;
  country?: string | null;
  place?: string | null;
}): { ok: true; value: { reach: Reach; country: string | null; place: string | null } } | { ok: false; error: string } {
  const reach = (input.reach || "everywhere") as Reach;
  if (!REACHES.includes(reach)) return { ok: false, error: "Choose where the problem happens." };
  if (reach === "everywhere") return { ok: true, value: { reach, country: null, place: null } };
  if (reach === "country") {
    const country = findCountry(input.country);
    return country ? { ok: true, value: { reach, country: country.code, place: null } } : { ok: false, error: "Choose the country." };
  }
  const place = findPlace(input.place);
  return place ? { ok: true, value: { reach, country: place.country, place: place.id } } : { ok: false, error: "Choose the city or area." };
}

/* ---------------------------------------------------------------- filtering feeds by place */

/**
 * A feed filter. "country": every Problem in that country (country-wide and each city's).
 * "place": that city's Problems plus the ones across its whole country, since those affect it too.
 * Problems that happen everywhere are not repeated under a place: "Anywhere" shows them.
 */
export type Area = { kind: "anywhere" } | { kind: "country"; country: Country } | { kind: "place"; place: Place; country: Country };

/** `?in=` value or cookie → an Area. Country codes are 2 capital letters; place ids are lowercase. */
export function parseArea(raw: string | null | undefined): Area {
  const value = (raw ?? "").trim();
  if (/^[A-Z]{2}$/.test(value)) {
    const country = findCountry(value);
    if (country) return { kind: "country", country };
  }
  const place = findPlace(value.toLowerCase());
  const placeCountry = place ? findCountry(place.country) : null;
  if (place && placeCountry) return { kind: "place", place, country: placeCountry };
  return { kind: "anywhere" };
}

/** The value that goes back into `?in=` (empty for anywhere). */
export const areaValue = (a: Area) => (a.kind === "country" ? a.country.code : a.kind === "place" ? a.place.id : "");

export const areaName = (a: Area) => (a.kind === "country" ? a.country.name : a.kind === "place" ? `${a.place.name}, ${a.country.name}` : "Anywhere");

export type AreaOption = { value: string; label: string; count: number };

/** Picker options from pre-aggregated SQL counts (fastest path for AreaBar). */
export function areaOptionsFromCounts(rows: { reach: Reach; countryCode: string | null; placeId: string | null; count: number }[]): {
  countries: AreaOption[];
  places: AreaOption[];
} {
  const countries = new Map<string, number>();
  const places = new Map<string, number>();
  for (const r of rows) {
    if (r.countryCode && r.count > 0) countries.set(r.countryCode, (countries.get(r.countryCode) ?? 0) + r.count);
    if (r.reach === "place" && r.placeId && r.count > 0) places.set(r.placeId, (places.get(r.placeId) ?? 0) + r.count);
  }
  const sort = (a: AreaOption, b: AreaOption) => b.count - a.count || a.label.localeCompare(b.label);
  return {
    countries: [...countries].flatMap(([code, count]) => {
      const c = findCountry(code);
      return c ? [{ value: c.code, label: c.name, count }] : [];
    }).sort(sort),
    places: [...places].flatMap(([id, count]) => {
      const p = findPlace(id);
      return p ? [{ value: p.id, label: `${p.name}, ${findCountry(p.country)?.name ?? p.country}`, count }] : [];
    }).sort(sort),
  };
}

/** Picker options from the located Problems: each country and city that has any, busiest first. */
export function areaOptions(problems: { reach: Reach; countryCode: string | null; placeId: string | null }[]): {
  countries: AreaOption[];
  places: AreaOption[];
} {
  return areaOptionsFromCounts(problems.map((p) => ({ ...p, count: 1 })));
}
