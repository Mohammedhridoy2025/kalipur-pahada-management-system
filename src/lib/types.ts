
import type { Timestamp } from "firebase/firestore";

export type Member = {
  id: string;
  name: string;
  para: string;
  mobile?: string;
  imageUrl?: string;
};

export type DutyDay = {
  members: string[];
  leaders?: string[];
}

export type DutyRoster = {
  [day: string]: DutyDay;
};

export type Log = {
  id:string;
  adminEmail: string;
  action: string;
  details: string;
  timestamp: Timestamp;
};

export type AdminUser = {
    uid: string;
    email: string | null;
    displayName: string | null;
    name?: string; // name can be part of the doc data
    isAdmin: boolean;
}
    
