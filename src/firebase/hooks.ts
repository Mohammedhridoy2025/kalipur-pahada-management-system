
import { useState, useEffect, useMemo } from 'react';
import {
  collection,
  onSnapshot,
  query,
  Query,
  DocumentData,
  doc,
  DocumentReference,
  getDocs,
} from 'firebase/firestore';
import { useFirestore } from './provider';

export function useCollection<T>(path: string) {
  const firestore = useFirestore();
  const [data, setData] = useState<T[] | null>(null);
  const [loading, setLoading] = useState(true);

  const q = useMemo(() => query(collection(firestore, path)), [firestore, path]);

  useEffect(() => {
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const items = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })) as T[];
        setData(items);
        setLoading(false);
      },
      (error) => {
        console.error('Error fetching collection:', error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [q]);

  return { data, loading };
}

export function useDoc<T>(path: string) {
  const firestore = useFirestore();
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);

  const docRef = useMemo(() => doc(firestore, path), [firestore, path]);

  useEffect(() => {
    const unsubscribe = onSnapshot(docRef, (doc) => {
      if (doc.exists()) {
        setData({ id: doc.id, ...doc.data() } as T);
      } else {
        setData(null);
      }
      setLoading(false);
    },
    (error) => {
      console.error('Error fetching document:', error);
      setLoading(false);
    }
    );

    return () => unsubscribe();
  }, [docRef]);

  return { data, loading };
}
