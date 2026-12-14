import locationsData from './cms/pages/locations.json';

export interface LocationData {
  slug: string;
  town: string;
  countyOrRegion: string;
  withinBouquetRadius: boolean;
  postcodes: string;
  localNote: string;
}

export const locations: LocationData[] = locationsData.towns;
