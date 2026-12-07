export type Season = "spring" | "summer" | "autumn" | "winter";
export function seasonOf(date: Date): Season { const m = date.getUTCMonth() + 1; return m <= 2 || m === 12 ? "winter" : m <= 5 ? "spring" : m <= 8 ? "summer" : "autumn"; }
/** Dependency-free seasonal hook shaped like SunCalc's day-length/sun-angle output. */
export function solarForDate(date: Date, hour: number, latitude = 52) {
  const day = Math.floor((Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) - Date.UTC(date.getUTCFullYear(), 0, 0)) / 86400000);
  const declination = -23.44 * Math.cos((Math.PI * 2 * (day + 10)) / 365), lat = latitude * Math.PI / 180, dec = declination * Math.PI / 180;
  const daylight = 12 * Math.acos(Math.max(-1, Math.min(1, -Math.tan(lat) * Math.tan(dec)))) / Math.PI;
  const hourAngle = (hour - 12) * Math.PI / 12;
  const elevation = Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(hourAngle)) * 180 / Math.PI;
  return { season: seasonOf(date), daylight, elevation, noon: 12 };
}
