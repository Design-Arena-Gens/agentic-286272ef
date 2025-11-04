export type VideoRecord = {
  id: string;
  name: string;
  size: number;
  duration: number; // seconds
  createdAt: number;
  updatedAt: number;
  tags: string[];
  collections: string[];
  // Data
  blob?: Blob; // not always loaded in listings
  thumbnail?: string; // data URL
};

export type CollectionRecord = {
  name: string;
  createdAt: number;
};

export type SearchOptions = {
  q?: string;
  collection?: string;
};
