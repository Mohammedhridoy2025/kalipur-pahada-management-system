
'use client';

import { ReactNode } from 'react';
import { initializeFirebase } from './config';
import { FirebaseProvider } from './provider';

type FirebaseClientProviderProps = {
  children: ReactNode;
};

const app = initializeFirebase();

export function FirebaseClientProvider({ children }: FirebaseClientProviderProps) {
  return <FirebaseProvider value={app}>{children}</FirebaseProvider>;
}
