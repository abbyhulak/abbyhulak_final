// Gonzaga University, Spring 2027 (from Gonzaga's official Spring 2027 Action Guide).
// Edit these if the university changes anything.

export const SEMESTER = {
  name: "Spring 2027",
  classesStart: "2027-01-11", // Monday-only classes start Jan 11, everything else Jan 12
  classesEnd: "2027-05-07",   // last day of classes
  firstMonth: "2027-01",
  lastMonth: "2027-05",
};

// Break days: shown as darker squares on the calendar. Weekly classes are skipped on these days.
export const BREAKS = [
  { start: "2027-01-01", end: "2027-01-10", label: "Winter break" },
  { start: "2027-01-18", end: "2027-01-18", label: "MLK Jr. Day (no classes)" },
  { start: "2027-02-15", end: "2027-02-15", label: "Presidents' Day (no classes)" },
  { start: "2027-03-06", end: "2027-03-14", label: "Spring vacation" },
  { start: "2027-03-26", end: "2027-03-29", label: "Easter break" },
  { start: "2027-05-10", end: "2027-08-31", label: "Summer break" },
];

// Other dates worth showing (not breaks).
export const MILESTONES = [
  { date: "2027-01-11", label: "Classes begin" },
  { date: "2027-05-01", label: "Reading day" },
  { date: "2027-05-02", label: "Reading day" },
  { date: "2027-05-03", label: "Reading day" },
  { date: "2027-05-07", label: "Last day of classes" },
  { date: "2027-05-08", label: "Commencement Mass" },
  { date: "2027-05-09", label: "Undergrad Commencement" },
];

export function breakFor(dateStr) {
  return BREAKS.find((b) => dateStr >= b.start && dateStr <= b.end) || null;
}

export function milestonesFor(dateStr) {
  return MILESTONES.filter((m) => m.date === dateStr);
}

// True if weekly classes meet on this date (inside the semester and not a break).
export function classesMeet(dateStr) {
  return dateStr >= SEMESTER.classesStart && dateStr <= SEMESTER.classesEnd && !breakFor(dateStr);
}
