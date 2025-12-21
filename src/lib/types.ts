export type Member = {
  id: string;
  name: string;
  para: string;
  mobile?: string;
  imageUrl?: string;
};

export type DutyRoster = {
  [day: string]: string[];
};
