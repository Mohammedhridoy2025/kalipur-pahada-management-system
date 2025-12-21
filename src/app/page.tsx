
"use client";
import { useState, useEffect, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import type { Member, DutyRoster } from "@/lib/types";
import { rosterDays } from "@/lib/data";
import { useToast } from "@/hooks/use-toast";
import { MembersManagementTab } from "@/components/kalipur/MembersManagementTab";
import { DutyRosterTab } from "@/components/kalipur/DutyRosterTab";
import { EditMemberDialog } from "@/components/kalipur/EditMemberDialog";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Shield, Moon, AreaChart, Loader2, CalendarCheck, Users } from "lucide-react";
import { useFirestore } from "@/firebase/provider";
import { collection, doc, writeBatch, getDocs, onSnapshot } from "firebase/firestore";
import { initialFileData } from "@/lib/data";
import { runOptimizeRoster } from "@/app/actions";

export default function Home() {
  const firestore = useFirestore();
  const [allMembers, setAllMembers] = useState<Member[]>([]);
  const [dutyRoster, setDutyRoster] = useState<DutyRoster>({});
  const [isDataLoaded, setIsDataLoaded] = useState(false);
  
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | null>(null);

  const [isPending, startTransition] = useTransition();
  const { toast } = useToast();

  useEffect(() => {
    const membersCollectionRef = collection(firestore, "members");
    const rosterCollectionRef = collection(firestore, "roster");
  
    const unsubMembers = onSnapshot(membersCollectionRef, (snapshot) => {
      if (snapshot.empty && !isDataLoaded) {
        initializeData();
        return;
      }
      const members = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id })) as Member[];
      setAllMembers(members.sort((a, b) => a.name.localeCompare(b.name, 'bn')));
      if(!isDataLoaded) {
          setIsDataLoaded(true);
      }
    });
  
    const unsubRoster = onSnapshot(rosterCollectionRef, (snapshot) => {
        const roster: DutyRoster = {};
        snapshot.docs.forEach(doc => {
            roster[doc.id] = doc.data().members;
        });
        setDutyRoster(roster);
        if(!isDataLoaded) {
            setIsDataLoaded(true);
        }
    });

    const initializeData = async () => {
        console.log("Initializing Firestore data...");
        const batch = writeBatch(firestore);

        const membersRef = collection(firestore, "members");
        const membersSnapshot = await getDocs(membersRef);
        if (!membersSnapshot.empty) {
            console.log("Data already exists. Skipping initialization.");
            setIsDataLoaded(true);
            return;
        }

        let initialMembers: Member[] = [];
        let initialRoster: DutyRoster = {};
        let memberNameMap = new Map<string, Member>();

        initialFileData.forEach(dayRoster => {
            initialRoster[dayRoster.day] = [];
            dayRoster.data.forEach(memberData => {
                const cleanedName = memberData.name.replace(/\s+/g, ' ').trim();
                if (!memberNameMap.has(cleanedName) && cleanedName) {
                    const newMember: Member = { ...memberData, name: cleanedName, id: "" };
                    initialMembers.push(newMember);
                    memberNameMap.set(cleanedName, newMember);
                }
                if(cleanedName) {
                    initialRoster[dayRoster.day].push(cleanedName);
                }
            });
        });
        
        initialMembers.forEach(member => {
            const memberRef = doc(collection(firestore, "members"));
            batch.set(memberRef, {name: member.name, para: member.para, mobile: member.mobile, imageUrl: ""});
        });
        
        rosterDays.forEach(day => {
            const rosterRef = doc(firestore, "roster", day);
            batch.set(rosterRef, { members: initialRoster[day] || [] });
        });

        try {
            await batch.commit();
            toast({ title: "সফল", description: "ডাটাবেস সফলভাবে ইনিশিয়ালাইজ করা হয়েছে।" });
        } catch (e) {
            console.error("Error initializing data: ", e);
            toast({ title: "ত্রুটি", description: "ডাটাবেস ইনিশিয়ালাইজ করা যায়নি।", variant: "destructive"});
        }
        setIsDataLoaded(true);
    };
  
    return () => {
      unsubMembers();
      unsubRoster();
    };
  }, [firestore, toast, isDataLoaded]);

  const handleOptimizeRoster = () => {
    startTransition(async () => {
      const result = await runOptimizeRoster(allMembers, dutyRoster);
      if (result.success && result.data) {
        const batch = writeBatch(firestore);
        for (const day of rosterDays) {
          const rosterRef = doc(firestore, "roster", day);
          batch.set(rosterRef, { members: result.data[day] || [] });
        }
        try {
          await batch.commit();
          toast({
            title: "সফল",
            description: "ডিউটি তালিকা AI দ্বারা অপ্টিমাইজ করা হয়েছে।",
          });
        } catch (error) {
          console.error("Error updating optimized roster:", error);
          toast({
            title: "ত্রুটি",
            description: "অপ্টিমাইজ করা তালিকা সংরক্ষণ করা যায়নি।",
            variant: "destructive",
          });
        }
      } else {
        toast({
          title: "অপ্টিমাইজেশন ব্যর্থ হয়েছে",
          description: result.error || "একটি অজানা ত্রুটি ঘটেছে।",
          variant: "destructive",
        });
      }
    });
  };
  
  const handleImageChange = async (memberId: string, imageUrl: string | null) => {
    const memberRef = doc(firestore, "members", memberId);
    const batch = writeBatch(firestore);
    batch.update(memberRef, { imageUrl: imageUrl || "" });
    try {
        await batch.commit();
        toast({ title: "সফল", description: "ছবি আপডেট করা হয়েছে।" });
    } catch(e) {
        console.error(e);
        toast({ title: "ত্রুটি", description: "ছবি আপডেট করা যায়নি।", variant: "destructive" });
    }
  };

  const handleAddMember = async (data: { name: string; para: string; mobile?: string; assignDay?: string; }) => {
    if (allMembers.some(member => member.name === data.name)) {
        toast({ title: "সদস্য যোগ করা যায়নি", description: `"${data.name}" নামে একজন সদস্য ইতিমধ্যেই তালিকায় আছেন।`, variant: "destructive" });
        return;
    }

    const { assignDay, ...memberData } = data;
    
    const batch = writeBatch(firestore);

    const newMemberRef = doc(collection(firestore, "members"));
    batch.set(newMemberRef, { ...memberData, mobile: data.mobile || "", imageUrl: "" });

    if (assignDay && assignDay !== "none") {
        const rosterRef = doc(firestore, "roster", assignDay);
        const updatedMembers = [...(dutyRoster[assignDay] || []), data.name].sort((a, b) => a.localeCompare(b, 'bn'));
        batch.update(rosterRef, { members: updatedMembers });
    }
    
    try {
        await batch.commit();
        toast({ title: "সফল", description: `"${data.name}" কে যোগ করা হয়েছে।` });
    } catch(e) {
        console.error(e);
        toast({ title: "ত্রুটি", description: "সদস্য যোগ করা যায়নি।", variant: "destructive" });
    }
  };
  
  const handleOpenEditDialog = (memberId: string) => {
    const memberToEdit = allMembers.find(m => m.id === memberId);
    if (memberToEdit) {
      setEditingMember(memberToEdit);
      setIsEditDialogOpen(true);
    }
  };

  const handleUpdateMember = async (updatedMemberData: Member) => {
    const memberToUpdate = allMembers.find(m => m.id === updatedMemberData.id);
    if (!memberToUpdate) return;

    const oldName = memberToUpdate.name;
    const newName = updatedMemberData.name;
    const { id, ...dataToUpdate } = updatedMemberData;

    const batch = writeBatch(firestore);
    const memberRef = doc(firestore, "members", id);
    batch.update(memberRef, dataToUpdate as any);

    if (oldName !== newName) {
        rosterDays.forEach(day => {
            const membersOnDay = dutyRoster[day] || [];
            if (membersOnDay.includes(oldName)) {
                const updatedMembers = membersOnDay.map(name => name === oldName ? newName : name).sort((a, b) => a.localeCompare(b, 'bn'));
                const rosterRef = doc(firestore, "roster", day);
                batch.update(rosterRef, { members: updatedMembers });
            }
        });
    }

    try {
        await batch.commit();
        toast({ title: "সফল", description: `সদস্যের তথ্য আপডেট করা হয়েছে।` });
    } catch(e) {
        console.error(e);
        toast({ title: "ত্রুটি", description: "সদস্যের তথ্য আপডেট করা যায়নি।", variant: "destructive" });
    }
  };

  const handleDeleteMember = async (memberId: string, memberName: string) => {
    const batch = writeBatch(firestore);

    const memberRef = doc(firestore, "members", memberId);
    batch.delete(memberRef);

    rosterDays.forEach(day => {
        const membersOnDay = dutyRoster[day] || [];
        if (membersOnDay.includes(memberName)) {
            const updatedMembers = membersOnDay.filter(name => name !== memberName);
            const rosterRef = doc(firestore, "roster", day);
            batch.update(rosterRef, { members: updatedMembers });
        }
    });
    
    try {
        await batch.commit();
        toast({ title: "সফল", description: `সদস্য "${memberName}" কে মুছে ফেলা হয়েছে।` });
    } catch(e) {
        console.error("Error deleting member: ", e);
        toast({ title: "ত্রুটি", description: "সদস্যকে মোছা যায়নি।", variant: "destructive" });
    }
  };

  const handleChangeDuty = async (memberName: string, oldDay: string | null, newDay: string) => {
    const batch = writeBatch(firestore);

    if (oldDay) {
        const oldRosterRef = doc(firestore, "roster", oldDay);
        const oldMembers = dutyRoster[oldDay].filter(name => name !== memberName);
        batch.update(oldRosterRef, { members: oldMembers });
    }

    if (newDay !== "remove") {
        const newRosterRef = doc(firestore, "roster", newDay);
        const newMembers = [...(dutyRoster[newDay] || []), memberName].sort((a, b) => a.localeCompare(b, 'bn'));
        batch.update(newRosterRef, { members: newMembers });
    }
    
    try {
        await batch.commit();
        toast({ title: "সফল", description: `ডিউটি পরিবর্তন করা হয়েছে।` });
    } catch(e) {
        console.error(e);
        toast({ title: "ত্রুটি", description: "ডিউটি পরিবর্তন করা যায়নি।", variant: "destructive" });
    }
  };

  const handleMarkAbsent = (memberName: string, day: string) => {
    try {
        const storedAbsences = localStorage.getItem('dutyAbsences') || '{}';
        const absences: Record<string, { date: string; day: string }[]> = JSON.parse(storedAbsences);

        if (!absences[memberName]) {
            absences[memberName] = [];
        }
        
        const today = new Date().toISOString().split('T')[0];
        const alreadyMarked = absences[memberName].some(record => record.date === today && record.day === day);

        if (!alreadyMarked) {
            absences[memberName].push({ date: today, day });
            localStorage.setItem('dutyAbsences', JSON.stringify(absences));
            toast({
                title: "অনুপস্থিতি রেকর্ড করা হয়েছে",
                description: `${memberName} কে ${day} এর জন্য অনুপস্থিত হিসেবে চিহ্নিত করা হয়েছে।`
            });
        } else {
            toast({
                title: "ইতিমধ্যে চিহ্নিত",
                description: `${memberName} কে আজকের জন্য (${day}) ইতিমধ্যে অনুপস্থিত হিসেবে চিহ্নিত করা হয়েছে।`,
                variant: "destructive"
            });
        }
    } catch (error) {
        console.error("Failed to mark absence:", error);
        toast({ title: "ত্রুটি", description: "অনুপস্থিতি রেকর্ড করা যায়নি।", variant: "destructive" });
    }
  };

  if (!isDataLoaded) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-100 font-body">
          <Loader2 className="h-8 w-8 animate-spin text-blue-800" />
          <span className="ml-4 text-lg text-blue-900">সিস্টেম লোড হচ্ছে...</span>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 text-foreground p-4 md:p-6 lg:p-8 font-body">
      <div className="container mx-auto max-w-7xl">
        <header className="text-center mb-8">
            <div className="flex justify-center mb-4">
                <Image src="https://i.postimg.cc/zGqy808n/logo.png" alt="কালিপুর পাহারা লোগো" width={100} height={100} className="rounded-md shadow-md" priority/>
            </div>
          <h1 className="text-3xl md:text-4xl font-bold text-blue-900 flex items-center justify-center gap-3 font-headline">
            <Shield className="w-8 h-8 text-blue-800"/>
            কালিপুর পাহারা ম্যানেজমেন্ট
            <Moon className="w-8 h-8 text-blue-800"/>
          </h1>
          <p className="text-muted-foreground mt-2">গ্রাম প্রতিরক্ষা ও ম্যানেজমেন্ট সিস্টেম</p>
          <div className="mt-6 flex justify-center gap-4">
              <Link href="/analytics" passHref>
                  <Button variant="outline">
                      <AreaChart className="mr-2 h-4 w-4" />
                      অনুপস্থিতির রিপোর্ট
                  </Button>
              </Link>
              <Button onClick={handleOptimizeRoster} disabled={isPending}>
                {isPending ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Image src="/genai-gem-icon.svg" alt="AI" width={16} height={16} className="mr-2" />
                )}
                AI দিয়ে রোস্টার অপ্টিমাইজ করুন
              </Button>
          </div>
        </header>

        <Tabs defaultValue="roster" className="w-full">
            <TabsList className="grid w-full grid-cols-2 max-w-lg mx-auto h-12">
                <TabsTrigger value="roster" className="h-10 text-base">
                    <CalendarCheck className="mr-2" /> ডিউটি রোস্টার
                </TabsTrigger>
                <TabsTrigger value="members" className="h-10 text-base">
                    <Users className="mr-2" /> সদস্য ম্যানেজমেন্ট
                </TabsTrigger>
            </TabsList>
            <TabsContent value="roster" className="mt-6">
                <DutyRosterTab
                    allMembers={allMembers}
                    dutyRoster={dutyRoster}
                    onChangeDuty={handleChangeDuty}
                    onOpenEditDialog={handleOpenEditDialog}
                    onMarkAbsent={handleMarkAbsent}
                />
            </TabsContent>
            <TabsContent value="members" className="mt-6">
                <MembersManagementTab
                    allMembers={allMembers}
                    dutyRoster={dutyRoster}
                    onAddMember={handleAddMember}
                    onChangeDuty={handleChangeDuty}
                    onOpenEditDialog={handleOpenEditDialog}
                    onImageChange={handleImageChange}
                    onDeleteMember={handleDeleteMember}
                    memberImages={allMembers.reduce((acc, member) => {
                      if (member.imageUrl) {
                        acc[member.id] = member.imageUrl;
                      }
                      return acc;
                    }, {} as {[key: string]: string})}
                />
            </TabsContent>
        </Tabs>
      </div>
      
      <EditMemberDialog 
        isOpen={isEditDialogOpen}
        onOpenChange={setIsEditDialogOpen}
        member={editingMember}
        onUpdateMember={handleUpdateMember}
      />
    </main>
  );
}
