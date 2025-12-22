
'use client';

import { useEffect, useState } from 'react';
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

type AbsenceRecord = {
  date: string;
  day: string;
};

type Absences = Record<string, AbsenceRecord[]>;

export default function AnalyticsPage() {
  const [absences, setAbsences] = useState<Absences>({});
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    try {
      const storedAbsences = localStorage.getItem('dutyAbsences');
      if (storedAbsences) {
        setAbsences(JSON.parse(storedAbsences));
      }
    } catch (error) {
      console.error("Failed to load absence data from localStorage", error);
      toast({ title: "ত্রুটি", description: "অনুপস্থিতির ডেটা লোড করা যায়নি।", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  const handleClearHistory = () => {
    try {
      localStorage.removeItem('dutyAbsences');
      setAbsences({});
      toast({ title: "সফল", description: "সমস্ত অনুপস্থিতির রেকর্ড মুছে ফেলা হয়েছে।" });
    } catch (error) {
      console.error("Failed to clear absence history:", error);
      toast({ title: "ত্রুটি", description: "ইতিহাস মুছে ফেলা যায়নি।", variant: "destructive" });
    }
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
              <p className="text-sm text-gray-400 mt-2">(এই ডেটা আপনার ডিভাইস থেকে আসে, ফায়ারবেস থেকে নয়)</p>
            </div>
          ) : (
            <>
            <div className="flex justify-end mb-4">
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive">
                    <Trash2 className="mr-2 h-4 w-4" /> সকল রেকর্ড মুছুন
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>আপনি কি নিশ্চিত?</AlertDialogTitle>
                    <AlertDialogDescription>
                    এই কাজটি ফিরিয়ে আনা যাবে না। এটি আপনার ডিভাইস থেকে সমস্ত অনুপস্থিতির রেকর্ড স্থায়ীভাবে মুছে ফেলবে।
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>বাতিল করুন</AlertDialogCancel>
                    <AlertDialogAction onClick={handleClearHistory}>
                      হ্যাঁ, মুছুন
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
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
                                {new Date(record.date).toLocaleDateString('bn-BD', { day: 'numeric', month: 'long', year: 'numeric' })} ({record.day})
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
