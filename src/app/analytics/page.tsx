
'use client';

import { useEffect, useState, useTransition } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft, BarChart2, Trash2, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { useFirestore, useAuth } from '@/firebase/provider';
import { collection, onSnapshot, Timestamp, doc, getDoc } from 'firebase/firestore';
import { clearAbsenceHistory } from '../actions';
import { useRouter } from 'next/navigation';
import { onAuthStateChanged, User } from 'firebase/auth';


type AbsenceRecord = {
  date: Date;
  day: string;
};

type Absences = Record<string, AbsenceRecord[]>;

type AbsenceDoc = {
    id: string;
    memberName: string;
    day: string;
    date: Timestamp;
}

export default function AnalyticsPage() {
  const firestore = useFirestore();
  const auth = useAuth();
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [absences, setAbsences] = useState<Absences>({});
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (!auth) return;
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser); // Set user regardless of whether they are an admin
      if (currentUser) {
        // Check for admin role
        if (firestore) {
          const adminDocRef = doc(firestore, 'admins', currentUser.uid);
          const adminDocSnap = await getDoc(adminDocRef);
          if (adminDocSnap.exists() && adminDocSnap.data().isAdmin) {
            setIsAdmin(true);
          } else {
            setIsAdmin(false);
          }
        }
      } else {
        setIsAdmin(false);
      }
    });
    return () => unsubscribe();
  }, [auth, router, firestore]);

  useEffect(() => {
    if (!firestore) return;
    setLoading(true);

    const absencesRef = collection(firestore, 'absences');
    const unsubscribe = onSnapshot(absencesRef, (snapshot) => {
        const absenceDocs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as AbsenceDoc[];
        
        const groupedAbsences: Absences = {};
        absenceDocs.forEach(doc => {
            if (!groupedAbsences[doc.memberName]) {
                groupedAbsences[doc.memberName] = [];
            }
            groupedAbsences[doc.memberName].push({
                date: doc.date.toDate(),
                day: doc.day
            });
        });

        setAbsences(groupedAbsences);
        setLoading(false);
    }, (error) => {
        console.error("Failed to load absence data from Firestore", error);
        toast({ title: "ত্রুটি", description: "অনুপস্থিতির ডেটা লোড করা যায়নি।", variant: "destructive" });
        setLoading(false);
    });

    return () => unsubscribe();
  }, [firestore, toast]);

  const handleClearHistory = () => {
    if (!isAdmin) {
        toast({ title: "অনুমতি নেই", description: "শুধুমাত্র অ্যাডমিনরা এই কাজটি করতে পারবেন।", variant: "destructive" });
        return;
    }
    startTransition(async () => {
      const result = await clearAbsenceHistory();
      if (result.success) {
        toast({ title: "সফল", description: result.message || "সমস্ত অনুপস্থিতির রেকর্ড মুছে ফেলা হয়েছে।" });
      } else {
        toast({ title: "ত্রুটি", description: result.error || "ইতিহাস মুছে ফেলা যায়নি।", variant: "destructive" });
      }
    });
  };

  const sortedMembers = Object.entries(absences).sort(([, a], [, b]) => b.length - a.length);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-100 font-body">
        <Loader2 className="h-8 w-8 animate-spin text-blue-800" />
        <p className='ml-4 text-lg text-blue-900'>রিপোর্ট লোড হচ্ছে...</p>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 p-4 md:p-8 font-body">
      <Card className="w-full max-w-4xl mx-auto shadow-lg border">
        <CardHeader className="bg-blue-900 text-white rounded-t-lg">
          <div className="flex justify-between items-center">
            <CardTitle className="text-2xl flex items-center gap-2">
              <BarChart2 />
              অনুপস্থিতির রিপোর্ট
            </CardTitle>
            <Link href="/" passHref>
              <Button variant="secondary" className="bg-white/10 hover:bg-white/20 text-white">
                <ArrowLeft className="mr-2 h-4 w-4" />
                হোম পেজে ফিরুন
              </Button>
            </Link>
          </div>
        </CardHeader>
        <CardContent className="p-6">
          {sortedMembers.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-lg text-gray-500">এখনো পর্যন্ত কোনো অনুপস্থিতির রেকর্ড নেই।</p>
            </div>
          ) : (
            <>
            {isAdmin && (
              <div className="flex justify-end mb-4">
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="destructive" disabled={isPending}>
                      {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />} 
                      সকল রেকর্ড মুছুন
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>আপনি কি নিশ্চিত?</AlertDialogTitle>
                      <AlertDialogDescription>
                      এই কাজটি ফিরিয়ে আনা যাবে না। এটি আপনার ডাটাবেস থেকে সমস্ত অনুপস্থিতির রেকর্ড স্থায়ীভাবে মুছে ফেলবে।
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>বাতিল করুন</AlertDialogCancel>
                      <AlertDialogAction onClick={handleClearHistory} disabled={isPending}>
                        {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "হ্যাঁ, মুছুন"}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            )}
            <div className="border rounded-md overflow-hidden">
                <Table>
                <TableHeader>
                    <TableRow className="bg-gray-50">
                    <TableHead>সদস্যের নাম</TableHead>
                    <TableHead className="text-center">মোট অনুপস্থিতি</TableHead>
                    <TableHead>অনুপস্থিতির তারিখ ও দিন</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {sortedMembers.map(([memberName, records]) => (
                    <TableRow key={memberName}>
                        <TableCell className="font-medium">{memberName}</TableCell>
                        <TableCell className="text-center font-bold text-lg text-destructive">{records.length}</TableCell>
                        <TableCell>
                        <ul className="list-disc pl-5 space-y-1">
                            {records.map((record, index) => (
                            <li key={index}>
                                {record.date.toLocaleDateString('bn-BD', { day: 'numeric', month: 'long', year: 'numeric' })} ({record.day})
                            </li>
                            ))}
                        </ul>
                        </TableCell>
                    </TableRow>
                    ))}
                </TableBody>
                </Table>
            </div>
            </>
          )}
        </CardContent>
      </Card>
    </main>
  );
}

    