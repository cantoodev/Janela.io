export type CareerStop = {
  clubId: string;
  clubName: string;
  lat: number;
  lng: number;
  startYear: number;
  endYear: number | null;
  crest?: string;
};

export type Player = {
  id: string;
  name: string;
  aliases: string[];
  nationality: string;
  position: string;
  fame: number;
  career: CareerStop[];
};