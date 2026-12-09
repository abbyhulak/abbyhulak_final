// Gonzaga campus buildings for the map. Coordinates are approximate starting
// points: if a pin is off, open the Campus map page, click "Move pin" next to the
// building and click the right spot. The fix is saved for everyone.
export const CAMPUS_CENTER = [47.6672, -117.4015];

export const DEFAULT_BUILDINGS = [
  { name: "College Hall",                 lat: 47.6673, lng: -117.4027 },
  { name: "Jepson Center",                lat: 47.6679, lng: -117.4006 },
  { name: "Herak Center",                 lat: 47.6664, lng: -117.4011 },
  { name: "PACCAR Center",                lat: 47.6661, lng: -117.4005 },
  { name: "Hughes Hall",                  lat: 47.6681, lng: -117.3985 },
  { name: "Foley Library",                lat: 47.6662, lng: -117.3996 },
  { name: "Hemmingson Center",            lat: 47.6670, lng: -117.3993 },
  { name: "Tilford Center",               lat: 47.6659, lng: -117.4030 },
  { name: "Rosauer Center",               lat: 47.6654, lng: -117.4019 },
  { name: "Schoenberg Center",            lat: 47.6677, lng: -117.4035 },
  { name: "Jundt Art Center",             lat: 47.6654, lng: -117.4033 },
  { name: "Magnuson Theatre",             lat: 47.6668, lng: -117.4040 },
  { name: "Myrtle Woldson Performing Arts Center", lat: 47.6650, lng: -117.4045 },
  { name: "Barbieri Courthouse (School of Law)",   lat: 47.6647, lng: -117.4005 },
  { name: "McCarthey Athletic Center",    lat: 47.6666, lng: -117.3966 },
  { name: "Martin Centre",                lat: 47.6659, lng: -117.3972 },
  { name: "Rudolf Fitness Center",        lat: 47.6663, lng: -117.3957 },
  { name: "Goller Hall",                  lat: 47.6687, lng: -117.4003 },
];

export const slug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// Merge saved pin fixes (from the "buildings" collection) over the defaults.
export function allBuildings(saved = []) {
  const map = new Map(DEFAULT_BUILDINGS.map((b) => [slug(b.name), { ...b, id: slug(b.name) }]));
  saved.forEach((b) => map.set(b.id, { ...map.get(b.id), ...b }));
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
}

export function findBuilding(name, list) {
  if (!name) return null;
  const s = slug(name);
  return list.find((b) => b.id === s) ||
    list.find((b) => s.includes(b.id) || b.id.includes(s)) || null;
}
