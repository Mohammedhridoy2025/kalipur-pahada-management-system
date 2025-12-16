
'use client';

import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { Member, DutyRoster } from '@/lib/types';
import Image from 'next/image';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Shield, User, MapPin, Phone, Hash, CalendarCheck } from 'lucide-react';
import { rosterDays } from '@/lib/data';

export default function MemberProfilePage() {
  const params = useParams();
  const id = params.id as string;
  const [member, setMember] = useState<Member | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [dutyDay, setDutyDay] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) {
      try {
        const storedMembers = localStorage.getItem('allMembers');
        const storedImages = localStorage.getItem('memberImages');
        const storedRoster = localStorage.getItem('dutyRoster');
        
        let foundMember: Member | null = null;
        if (storedMembers) {
          const allMembers: Member[] = JSON.parse(storedMembers);
          foundMember = allMembers.find(m => m.id === id) || null;
          setMember(foundMember);
        }

        if (storedImages) {
          const memberImages: { [key: string]: string } = JSON.parse(storedImages);
          setImageUrl(memberImages[id] || null);
        }

        if (storedRoster && foundMember) {
            const dutyRoster: DutyRoster = JSON.parse(storedRoster);
            let dayFound = null;
            for (const day of rosterDays) {
                if (dutyRoster[day]?.includes(foundMember.name)) {
                    dayFound = day;
                    break;
                }
            }
            setDutyDay(dayFound);
        }

      } catch (error) {
        console.error("Failed to load member data from localStorage", error);
      } finally {
        setLoading(false);
      }
    }
  }, [id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-100 font-body">
        <p>তথ্য লোড হচ্ছে...</p>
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
      <Card className="w-full max-w-sm mx-auto shadow-2xl border-2 border-blue-800">
        <CardHeader className="bg-blue-800 text-white text-center p-4 rounded-t-lg">
          <div className="flex flex-col items-center gap-2">
            <Shield className="w-12 h-12" />
            <CardTitle className="text-2xl">সদস্যের প্রোফাইল</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="p-6 space-y-6">
          <div className="flex justify-center">
            <div className="relative w-32 h-32 rounded-full overflow-hidden border-4 border-blue-200">
              <Image
                src={imageUrl || "https://i.postimg.cc/7Ycf2W4q/default-avatar.png"}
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
              <p><span className="font-semibold">সদস্য আইডি:</span> {member.id}</p>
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
