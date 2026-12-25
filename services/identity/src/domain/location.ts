import type { City } from '@twiggy/contracts';

export interface Location {
  label: string;
  latitude: number;
  longitude: number;
}

/**
 * The centre of the dataset's restaurants in each city, used when the user has no address there.
 * The dataset has no user addresses, so this is the documented default for ETA.
 */
const CITY_CENTRES: Record<City, readonly [number, number]> = {
  Bengaluru: [12.968, 77.5871],
  Mumbai: [19.059, 72.8782],
  Delhi: [28.6225, 77.2146],
  Hyderabad: [17.3892, 78.4804],
  Chennai: [13.0689, 80.2747],
  Pune: [18.5116, 73.8745],
};

export function cityCentre(city: City): Location {
  const [latitude, longitude] = CITY_CENTRES[city];
  return { label: `${city} city centre`, latitude, longitude };
}
