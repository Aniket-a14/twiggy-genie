export interface Point {
  latitude: number;
  longitude: number;
}

const EARTH_DIAMETER_KM = 12_742;
export const TRAVEL_SPEED_KMH = 20;

/** Straight-line (haversine) distance. */
export function distanceKm(from: Point, to: Point): number {
  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  const dLat = radians(to.latitude - from.latitude);
  const dLon = radians(to.longitude - from.longitude);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(radians(from.latitude)) * Math.cos(radians(to.latitude)) * Math.sin(dLon / 2) ** 2;
  return EARTH_DIAMETER_KM * Math.asin(Math.sqrt(a));
}

/** ETA = preparation time + this. */
export const travelMinutes = (km: number): number => Math.ceil((km / TRAVEL_SPEED_KMH) * 60);
