export type Member = {
  id: string;
  name: string;
  para: string;
  mobile?: string;
  imageUrl?: string;
};

export type DutyDay = {
  members: string[];
  leaders?: string[]; // Changed from leader to leaders
}

export type DutyRoster = {
  [day: string]: DutyDay;
};
