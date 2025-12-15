export type Member = {
  id: string;
  name: string;
  para: string;
  mobile: string;
};

export type DutyRoster = {
  [day: string]: string[];
};
