export type Member = {
  id: string;
  name: string;
  para: string;
  mobile?: string;
  imageUrl?: string;
};

export type DutyDay = {
  members: string[];
  leader?: string;
}

export type DutyRoster = {
  [day: string]: DutyDay;
};
