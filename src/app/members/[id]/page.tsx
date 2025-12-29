
'use client';

import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { Member } from '@/lib/types';
import Image from 'next/image';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Shield, MapPin, Phone, Hash, CalendarCheck, Loader2 } from 'lucide-react';
import { useFirestore } from '@/firebase/provider';
import { doc, getDoc, collection, onSnapshot, query, where } from 'firebase/firestore';

export default function MemberProfilePage() {
  const firestore = useFirestore();
  const params = useParams();
  const id = params.id as string;
  const [member, setMember] = useState<Member | null>(null);
  const [dutyDay, setDutyDay] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id || !firestore) {
      setLoading(false);
      return;
    }

    let unsubMember: (() => void) | undefined;
    let unsubRoster: (() => void) | undefined;

    const memberRef = doc(firestore, 'members', id);
    
    unsubMember = onSnapshot(memberRef, (docSnap) => {
      if (docSnap.exists()) {
        const memberData = { id: docSnap.id, ...docSnap.data() } as Member;
        setMember(memberData);
        
        // Unsubscribe from previous roster listener if it exists
        if (unsubRoster) unsubRoster();

        const rosterQuery = query(
            collection(firestore, 'roster'),
            where('members', 'array-contains', memberData.name)
        );

        unsubRoster = onSnapshot(rosterQuery, (rosterSnap) => {
            if (!rosterSnap.empty) {
                const rosterDoc = rosterSnap.docs[0];
                setDutyDay(rosterDoc.id);
            } else {
                setDutyDay(null);
            }
            setLoading(false);
        }, (error) => {
            console.error("Error fetching roster for member:", error);
            setLoading(false);
        });

      } else {
        console.log("No such member!");
        setMember(null);
        setLoading(false);
      }
    }, (error) => {
      console.error("Error fetching member:", error);
      setLoading(false);
    });

    return () => {
      if (unsubMember) unsubMember();
      if (unsubRoster) unsubRoster();
    };
  }, [id, firestore]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-100 font-body">
        <Loader2 className="h-8 w-8 animate-spin text-blue-800" />
        <p className='ml-4 text-lg text-blue-900'>তথ্য লোড হচ্ছে...</p>
      </div>
    );
  }

  if (!member) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-100 font-body">
        <p>সদস্যকে খুঁজে পাওয়া যায়নি।</p>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 flex items-center justify-center p-4 font-body">
      <Card className="w-full max-w-sm mx-auto shadow-2xl border-2 border-blue-900">
        <CardHeader className="bg-blue-900 text-white text-center p-4 rounded-t-lg">
          <div className="flex flex-col items-center gap-2">
            <Shield className="w-12 h-12" />
            <CardTitle className="text-2xl">সদস্যের প্রোফাইল</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="p-6 space-y-6">
          <div className="flex justify-center">
            <div className="relative w-32 h-32 rounded-full overflow-hidden border-4 border-blue-200 shadow-md">
              <Image
                src={member.imageUrl || "https://i.postimg.cc/7Ycf2W4q/default-avatar.png"}
                alt={member.name}
                fill
                className="object-cover"
                unoptimized
              />
            </div>
          </div>
          
          <div className="text-center">
            <h2 className="text-3xl font-bold text-blue-900">{member.name}</h2>
          </div>

          <div className="space-y-3 pt-4 border-t">
            <div className="flex items-center gap-4 text-gray-700">
              <Hash className="w-5 h-5 text-blue-700"/>
              <p><span className="font-semibold">সদস্য আইডি:</span> {member.id.substring(0, 10)}</p>
            </div>
            <div className="flex items-center gap-4 text-gray-700">
              <MapPin className="w-5 h-5 text-blue-700"/>
              <p><span className="font-semibold">পাড়া:</span> {member.para}</p>
            </div>
            {member.mobile && (
              <div className="flex items-center gap-4 text-gray-700">
                <Phone className="w-5 h-5 text-blue-700"/>
                <p><span className="font-semibold">মোবাইল:</span> {member.mobile}</p>
              </div>
            )}
            <div className="flex items-center gap-4 text-gray-700">
                <CalendarCheck className="w-5 h-5 text-blue-700"/>
                <p>
                    <span className="font-semibold">ডিউটির দিন:</span> 
                    {dutyDay ? <span className="font-bold text-green-700 ml-1">{dutyDay}</span> : <span className="text-red-600 ml-1">এখনো কোনো ডিউটি নেই</span>}
                </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
