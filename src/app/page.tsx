
"use client";
import { useState, useEffect, useTransition, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from 'next/navigation';
import type { Member, DutyRoster, Log, AdminUser, DutyDay } from "@/lib/types";
import { rosterDays } from "@/lib/data";
import { useToast } from "@/hooks/use-toast";
import { MembersManagementTab } from "@/components/kalipur/MembersManagementTab";
import { DutyRosterTab } from "@/components/kalipur/DutyRosterTab";
import { UnassignedMembersTab } from "@/components/kalipur/UnassignedMembersTab";
import { AdminManagementTab } from "@/components/kalipur/AdminManagementTab";
import { EditMemberDialog } from "@/components/kalipur/EditMemberDialog";
import { LogTab } from "@/components/kalipur/LogTab";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Shield, Moon, AreaChart, Loader2, CalendarCheck, Users, Send, UserX, LogIn, LogOut, History, ShieldCheck } from "lucide-react";
import { useFirestore, useAuth } from "@/firebase/provider";
import { collection, doc, writeBatch, getDocs, onSnapshot, updateDoc, addDoc, serverTimestamp, query, where, orderBy } from "firebase/firestore";
import { initialFileData } from "@/lib/data";
import html2canvas from "html2canvas";
import { onAuthStateChanged, signOut, User } from "firebase/auth";

async function sendTelegramMessage({ message, photo, caption }: { message?: string, photo?: string, caption?: string }) {
    try {
        const response = await fetch('/api/send-telegram-message', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message, photo, caption }),
        });
        const result = await response.json();
        if (!response.ok) {
            throw new Error(result.error || 'Failed to send message');
        }
        return result;
    } catch (error) {
        console.error('Error sending Telegram message:', error);
        throw error;
    }
}

async function logAction(firestore: any, user: User | null, action: string, details: string) {
    if (!firestore || !user) return;
    try {
        await addDoc(collection(firestore, 'logs'), {
            adminEmail: user?.email || 'Unknown Admin',
            action: action,
            details: details,
            timestamp: serverTimestamp(),
        });
    } catch (error) {
        console.error('Error logging action:', error);
    }
}


export default function Home() {
  const firestore = useFirestore();
  const auth = useAuth();
  const router = useRouter();
  
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);

  const [allMembers, setAllMembers] = useState<Member[]>([]);
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [dutyRoster, setDutyRoster] = useState<DutyRoster>({});
  const [logs, setLogs] = useState<Log[]>([]);
  const [isDataLoaded, setIsDataLoaded] = useState(false);
  
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | null>(null);

  const { toast } = useToast();
  const [isSending, startSending] = useTransition();

  useEffect(() => {
    if (!auth || !firestore) return;

    let adminUnsubscribe: (() => void) | undefined;

    const authUnsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
      
      if (adminUnsubscribe) {
        adminUnsubscribe();
      }

      if (currentUser) {
        const adminDocRef = doc(firestore, 'admins', currentUser.uid);
        adminUnsubscribe = onSnapshot(adminDocRef, (docSnap) => {
          if (docSnap.exists()) {
            const adminData = docSnap.data();
            setIsAdmin(adminData.isAdmin === true);
            // Super admin can be defined by the DB field OR by a hardcoded email for failsafe.
            const isSuperAdminByField = adminData.isSuperAdmin === true;
            const isSuperAdminByEmail = currentUser.email === 'kawsirkobir@gmail.com';
            setIsSuperAdmin(isSuperAdminByField || isSuperAdminByEmail);
          } else {
            // Check for hardcoded super admin even if doc doesn't exist
            if (currentUser.email === 'kawsirkobir@gmail.com') {
                setIsAdmin(true); // Super admin is always an admin
                setIsSuperAdmin(true);
            } else {
                setIsAdmin(false);
                setIsSuperAdmin(false);
            }
          }
        }, (error) => {
          console.error("Error fetching admin status in real-time:", error);
          setIsAdmin(false);
          setIsSuperAdmin(false);
        });
      } else {
        setIsAdmin(false);
        setIsSuperAdmin(false);
      }
    });

    return () => {
      authUnsubscribe();
      if (adminUnsubscribe) {
        adminUnsubscribe();
      }
    };
  }, [auth, firestore]);

  useEffect(() => {
    if (!firestore) return;

    const membersCollectionRef = collection(firestore, "members");
    const rosterCollectionRef = collection(firestore, "roster");
    
    const unsubMembers = onSnapshot(membersCollectionRef, (snapshot) => {
      const members = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id })) as Member[];
      setAllMembers(members.sort((a, b) => a.name.localeCompare(b.name, 'bn')));
      if(!isDataLoaded) setIsDataLoaded(true);
    }, (error) => {
        console.error("Error fetching members:", error);
        toast({ title: "সদস্য লোড করতে ত্রুটি", description: "সদস্যদের তালিকা লোড করা যায়নি।", variant: "destructive" });
    });
  
    const unsubRoster = onSnapshot(rosterCollectionRef, async (snapshot) => {
        const roster: DutyRoster = {};
        snapshot.docs.forEach(doc => {
            const data = doc.data();
            roster[doc.id] = {
                members: data.members || [],
                leaders: data.leaders || []
            };
        });
        setDutyRoster(roster);

        // Run initialization only if roster is empty and user is an admin
        if (snapshot.empty && isAdmin && !isDataLoaded) {
            await initializeData();
        }

        if(!isDataLoaded) setIsDataLoaded(true);
    }, (error) => {
        console.error("Error fetching roster:", error);
        toast({ title: "রোস্টার লোড করতে ত্রুটি", description: "ডিউটি রোস্টার লোড করা যায়নি।", variant: "destructive" });
    });
    
    let unsubLogs: (() => void) | undefined;
    let unsubAdmins: (() => void) | undefined;
    
    if (isAdmin) {
      const logsCollectionRef = query(collection(firestore, "logs"), orderBy("timestamp", "desc"));
      unsubLogs = onSnapshot(logsCollectionRef, (snapshot) => {
          const logData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Log[];
          setLogs(logData);
      }, (error) => {
          console.error("Error fetching logs:", error);
      });
    }

    if (isSuperAdmin) {
       const adminsCollectionRef = collection(firestore, "admins");
       unsubAdmins = onSnapshot(adminsCollectionRef, (snapshot) => {
          const adminData = snapshot.docs.map(doc => ({ uid: doc.id, ...doc.data(), displayName: doc.data().name })) as AdminUser[];
          setAdmins(adminData);
      }, (error) => {
          console.error("Error fetching admins:", error);
      });
    }


    return () => {
      unsubMembers();
      unsubRoster();
      if (unsubLogs) unsubLogs();
      if (unsubAdmins) unsubAdmins();
    };
  }, [firestore, toast, authLoading, isAdmin, isSuperAdmin, isDataLoaded]);
  
  const initializeData = async () => {
      console.log("Initializing Firestore data...");
      if (!firestore || !isAdmin) return;
      
      const membersSnapshot = await getDocs(collection(firestore, "members"));
      if (!membersSnapshot.empty) {
          console.log("Data already exists. Skipping initialization.");
          return;
      }

      const batch = writeBatch(firestore);

      let initialMembers: Member[] = [];
      let memberNameMap = new Map<string, Member>();
      let initialRosterData: { [key: string]: string[] } = {};

      initialFileData.forEach(dayRoster => {
          initialRosterData[dayRoster.day] = [];
          dayRoster.data.forEach(memberData => {
              const cleanedName = memberData.name.replace(/\s+/g, ' ').trim();
              if (!memberNameMap.has(cleanedName) && cleanedName) {
                  const newMember: Member = { ...memberData, name: cleanedName, id: "" };
                  initialMembers.push(newMember);
                  memberNameMap.set(cleanedName, newMember);
              }
              if(cleanedName) {
                  initialRosterData[dayRoster.day].push(cleanedName);
              }
          });
      });
      
      initialMembers.forEach(member => {
          const memberRef = doc(collection(firestore, "members"));
          batch.set(memberRef, {name: member.name, para: member.para, mobile: member.mobile || "", imageUrl: ""});
      });
      
      rosterDays.forEach(day => {
          const rosterRef = doc(firestore, "roster", day);
          const dutyDay: DutyDay = {
              members: initialRosterData[day] || [],
              leaders: [],
          };
          batch.set(rosterRef, dutyDay);
      });

      try {
          await batch.commit();
          toast({ title: "সফল", description: "ডাটাবেস সফলভাবে ইনিশিয়ালাইজ করা হয়েছে।" });
      } catch (e) {
          console.error("Error initializing data: ", e);
          toast({ title: "ত্রুটি", description: "ডাটাবেস ইনিশিয়ালাইজ করা যায়নি।", variant: "destructive"});
      }
  };

  const handleImageChange = async (memberId: string, imageUrl: string | null) => {
    if (!firestore || !isAdmin) return;
    const memberRef = doc(firestore, "members", memberId);
    const member = allMembers.find(m => m.id === memberId);
    try {
        await updateDoc(memberRef, { imageUrl: imageUrl || "" });
        const details = `সদস্য "${member?.name}" এর ছবি ${imageUrl ? 'আপলোড' : 'মুছে'} করা হয়েছে।`;
        await logAction(firestore, user, 'ছবি পরিবর্তন', details);
        toast({ title: "সফল", description: "ছবি আপডেট করা হয়েছে।" });
    } catch(e) {
        console.error(e);
        toast({ title: "ত্রুটি", description: "ছবি আপডেট করা যায়নি।", variant: "destructive" });
    }
  };

  const handleAddMember = async (data: { name: string; para: string; mobile?: string; assignDay?: string; }) => {
    if (!firestore || !isAdmin) return;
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
        const updatedMembers = [...(dutyRoster[assignDay]?.members || []), data.name].sort((a, b) => a.localeCompare(b, 'bn'));
        batch.update(rosterRef, { members: updatedMembers });
    }
    
    try {
        await batch.commit();
        const logDetails = `নতুন সদস্য "${data.name}" (পাড়া: ${data.para}) যোগ করা হয়েছে। ${assignDay && assignDay !== "none" ? `তাকে "${assignDay}" ডিউটিতে যোগ করা হয়েছে।` : ''}`;
        await logAction(firestore, user, 'নতুন সদস্য যোগ', logDetails);
        toast({ title: "সফল", description: `"${data.name}" কে যোগ করা হয়েছে।` });
    } catch(e) {
        console.error(e);
        toast({ title: "ত্রুটি", description: "সদস্য যোগ করা যায়নি।", variant: "destructive" });
    }
  };
  
  const handleOpenEditDialog = (memberId: string) => {
    if (!isAdmin) return;
    const memberToEdit = allMembers.find(m => m.id === memberId);
    if (memberToEdit) {
      setEditingMember(memberToEdit);
      setIsEditDialogOpen(true);
    }
  };

  const handleUpdateMember = async (updatedMemberData: Member) => {
    if (!firestore || !isAdmin) return;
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
            const dutyDay = dutyRoster[day];
            if (dutyDay && dutyDay.members.includes(oldName)) {
                const updatedMembers = dutyDay.members.map(name => name === oldName ? newName : name).sort((a, b) => a.localeCompare(b, 'bn'));
                const updatedLeaders = (dutyDay.leaders || []).map(name => name === oldName ? newName : name);
                
                const rosterRef = doc(firestore, "roster", day);
                const updatePayload: Partial<DutyDay> = { members: updatedMembers, leaders: updatedLeaders };
                
                batch.update(rosterRef, updatePayload);
            }
        });
    }

    try {
        await batch.commit();
        const changes = [];
        if (memberToUpdate.name !== updatedMemberData.name) changes.push(`নাম "${memberToUpdate.name}" থেকে "${updatedMemberData.name}"`);
        if (memberToUpdate.para !== updatedMemberData.para) changes.push(`পাড়া "${memberToUpdate.para}" থেকে "${updatedMemberData.para}"`);
        if (memberToUpdate.mobile !== updatedMemberData.mobile) changes.push(`মোবাইল "${memberToUpdate.mobile || ''}" থেকে "${updatedMemberData.mobile || ''}"`);
        
        const logDetails = `সদস্য "${memberToUpdate.name}" এর তথ্য পরিবর্তন করা হয়েছে: ${changes.join(', ')}।`;
        await logAction(firestore, user, 'সদস্যের তথ্য আপডেট', logDetails);

        toast({ title: "সফল", description: `সদস্যের তথ্য আপডেট করা হয়েছে।` });
    } catch(e) {
        console.error(e);
        toast({ title: "ত্রুটি", description: "সদস্যের তথ্য আপডেট করা যায়নি।", variant: "destructive" });
    }
  };

  const handleDeleteMember = async (memberId: string, memberName: string) => {
    if (!firestore || !isAdmin) return;
    const batch = writeBatch(firestore);

    const memberRef = doc(firestore, "members", memberId);
    batch.delete(memberRef);

    rosterDays.forEach(day => {
        const dutyDay = dutyRoster[day];
        if (dutyDay && dutyDay.members.includes(memberName)) {
            const updatedMembers = dutyDay.members.filter(name => name !== memberName);
            const rosterRef = doc(firestore, "roster", day);
            const updatePayload: Partial<DutyDay> = { members: updatedMembers };
            if (dutyDay.leaders && dutyDay.leaders.includes(memberName)) {
                updatePayload.leaders = dutyDay.leaders.filter(name => name !== memberName);
            }
            batch.update(rosterRef, updatePayload);
        }
    });
    
    try {
        await batch.commit();
        const logDetails = `সদস্য "${memberName}" কে সিস্টেম থেকে স্থায়ীভাবে মুছে ফেলা হয়েছে।`;
        await logAction(firestore, user, 'সদস্য মুছে ফেলা', logDetails);
        toast({ title: "সফল", description: `সদস্য "${memberName}" কে মুছে ফেলা হয়েছে।` });
    } catch(e) {
        console.error("Error deleting member: ", e);
        toast({ title: "ত্রুটি", description: "সদস্যকে মোছা যায়নি।", variant: "destructive" });
    }
  };

  const handleChangeDuty = async (memberName: string, oldDay: string | null, newDay: string) => {
    if (!firestore || !isAdmin) return;
    const batch = writeBatch(firestore);

    if (oldDay) {
        const oldRosterRef = doc(firestore, "roster", oldDay);
        const oldDutyDay = dutyRoster[oldDay];
        const oldMembers = oldDutyDay.members.filter(name => name !== memberName);
        const updatePayload: Partial<DutyDay> = { members: oldMembers };
        if (oldDutyDay.leaders && oldDutyDay.leaders.includes(memberName)) {
            updatePayload.leaders = oldDutyDay.leaders.filter(leader => leader !== memberName);
        }
        batch.update(oldRosterRef, updatePayload);
    }

    if (newDay !== "remove") {
        const newRosterRef = doc(firestore, "roster", newDay);
        const newDutyDay = dutyRoster[newDay];
        const newMembers = [...(newDutyDay?.members || []), memberName].sort((a, b) => a.localeCompare(b, 'bn'));
        batch.update(newRosterRef, { members: newMembers });
    }
    
    try {
        await batch.commit();
        const oldDayText = oldDay || 'কোনো ডিউটি ছিল না';
        const newDayText = newDay === 'remove' ? 'ডিউটি থেকে সরানো হয়েছে' : `"${newDay}"`;
        const logDetails = `সদস্য "${memberName}" এর ডিউটি "${oldDayText}" থেকে ${newDayText} তে পরিবর্তন করা হয়েছে।`;
        await logAction(firestore, user, 'ডিউটি পরিবর্তন', logDetails);
        toast({ title: "সফল", description: `ডিউটি পরিবর্তন করা হয়েছে।` });
    } catch(e) {
        console.error(e);
        toast({ title: "ত্রুটি", description: "ডিউটি পরিবর্তন করা যায়নি।", variant: "destructive" });
    }
  };

  const handleSetLeader = async (day: string, memberName: string) => {
    if (!firestore || !isAdmin) return;
    const rosterRef = doc(firestore, "roster", day);
    const currentLeaders = dutyRoster[day]?.leaders || [];

    if (currentLeaders.includes(memberName)) {
        // Demote leader
        const updatedLeaders = currentLeaders.filter(leader => leader !== memberName);
        try {
            await updateDoc(rosterRef, { leaders: updatedLeaders });
            const logDetails = `সদস্য "${memberName}" কে "${day}" এর লিডার পদ থেকে সরানো হয়েছে।`;
            await logAction(firestore, user, 'লিডার পদ বাতিল', logDetails);
            toast({ title: "সফল", description: `${memberName} কে লিডার পদ থেকে সরানো হয়েছে।` });
        } catch (e) {
            console.error(e);
            toast({ title: "ত্রুটি", description: "লিডার আপডেট করা যায়নি।", variant: "destructive" });
        }
    } else {
        // Promote to leader
        if (currentLeaders.length >= 4) {
            toast({ title: "সীমা পূর্ণ", description: `প্রতি দিনে সর্বোচ্চ ৪ জন লিডার থাকতে পারে।`, variant: "destructive" });
            return;
        }
        const updatedLeaders = [...currentLeaders, memberName];
        try {
            await updateDoc(rosterRef, { leaders: updatedLeaders });
            const logDetails = `সদস্য "${memberName}" কে "${day}" এর জন্য লিডার বানানো হয়েছে।`;
            await logAction(firestore, user, 'লিডার নির্বাচন', logDetails);
            toast({ title: "সফল", description: `${memberName} কে ${day} এর লিডার বানানো হয়েছে।` });
        } catch (e) {
            console.error(e);
            toast({ title: "ত্রুটি", description: "লিডার আপডেট করা যায়নি।", variant: "destructive" });
        }
    }
  };

    const handleMarkAbsent = async (memberName: string, day: string) => {
        if (!firestore || !isAdmin) return;
        try {
            const today = new Date();
            const todayStart = new Date(today.setHours(0, 0, 0, 0));
            const todayEnd = new Date(today.setHours(23, 59, 59, 999));

            const absencesRef = collection(firestore, "absences");
            const q = query(absencesRef, 
                where("memberName", "==", memberName),
                where("date", ">=", todayStart),
                where("date", "<=", todayEnd)
            );

            const querySnapshot = await getDocs(q);

            if (!querySnapshot.empty) {
                toast({
                    title: "ইতিমধ্যে চিহ্নিত",
                    description: `${memberName} কে আজকের জন্য ইতিমধ্যে অনুপস্থিত হিসেবে চিহ্নিত করা হয়েছে।`,
                    variant: "destructive"
                });
                return;
            }

            await addDoc(absencesRef, {
                memberName: memberName,
                day: day,
                date: serverTimestamp()
            });

            const logDetails = `সদস্য "${memberName}" কে "${day}" এর ডিউটিতে অনুপস্থিত হিসেবে চিহ্নিত করা হয়েছে।`;
            await logAction(firestore, user, 'অনুপস্থিতি চিহ্নিত', logDetails);

            toast({
                title: "অনুপস্থিতি রেকর্ড করা হয়েছে",
                description: `${memberName} কে ${day} এর জন্য অনুপস্থিত হিসেবে চিহ্নিত করা হয়েছে।`
            });

            const date = new Date().toLocaleDateString('bn-BD', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
            const message = `
*🚨 অনুপস্থিতির সতর্কতা 🚨*
-----------------------------------
👤 *সদস্য:* ${memberName}
🗓️ *তারিখ:* ${date}
☀️ *ডিউটির দিন:* ${day}
-----------------------------------
উপরোক্ত সদস্য আজকের পাহারায় অনুপস্থিত।
`;
            
            startSending(async () => {
                try {
                    await sendTelegramMessage({ message });
                    toast({
                        title: "সফল",
                        description: "অনুপস্থিতির নোটিফিকেশন টেলিগ্রামে পাঠানো হয়েছে।"
                    });
                } catch (error: any) {
                    toast({
                        title: "টেলিগ্রাম ত্রুটি",
                        description: error.message || "নোটিফিকেশন পাঠানো যায়নি। .env ফাইল চেক করুন।",
                        variant: "destructive"
                    });
                }
            });

        } catch (error) {
            console.error("Failed to mark absence:", error);
            toast({ title: "ত্রুটি", description: "অনুপস্থিতি রেকর্ড করা যায়নি।", variant: "destructive" });
        }
    };
  
 const handleSendTodaysRoster = useCallback(async () => {
    const todayIndex = new Date().getDay();
    const todayBengali = rosterDays[todayIndex];
    const dutyDay = dutyRoster[todayBengali];

    if (!dutyDay || dutyDay.members.length === 0) {
        toast({ title: "তালিকা খালি", description: `আজ (${todayBengali}) কোনো ডিউটি নেই।`, variant: "destructive" });
        return;
    }

    const printableElementId = `printable-${todayBengali.replace(/\s+/g, '-')}`;
    const element = document.getElementById(printableElementId);

    if (!element) {
        toast({ title: "ত্রুটি", description: "আজকের ডিউটি টেবিল খুঁজে পাওয়া যায়নি।", variant: "destructive" });
        return;
    }

    startSending(async () => {
        try {
            const canvas = await html2canvas(element, {
                scale: 2,
                useCORS: true,
                backgroundColor: '#ffffff',
            });
            const photoDataUrl = canvas.toDataURL("image/png");

            const date = new Date().toLocaleDateString('bn-BD', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
            const caption = `*🗓️ আজকের (${todayBengali}) পাহারা তালিকা 🗓️*\n\n*তারিখ:* ${date}\n\n*রাত ১১ টা থেকে সাড়ে এগারোটার মধ্যে সবাই উপস্থিত থাকবেন*`;

            await sendTelegramMessage({ photo: photoDataUrl, caption: caption });
            toast({ title: "সফল", description: "আজকের ডিউটি তালিকা টেলিগ্রাম গ্রুপে পাঠানো হয়েছে।" });
        } catch (error: any) {
            toast({
                title: "টেলিগ্রাম ত্রুটি",
                description: error.message || "ছবি পাঠানো যায়নি। .env ফাইল চেক করুন।",
                variant: "destructive"
            });
        }
    });
}, [dutyRoster, toast]);

    const handleLogout = async () => {
        if (!auth) return;
        try {
            await signOut(auth);
            toast({ title: "লগ আউট", description: "আপনি সফলভাবে লগ আউট করেছেন।" });
            router.push('/');
        } catch (error) {
            toast({ title: "ত্রুটি", description: "লগ আউট করা যায়নি।", variant: "destructive" });
        }
    };

  const assignedMembers = new Set(Object.values(dutyRoster).flatMap(day => day.members));
  const unassignedMembers = allMembers.filter(member => !assignedMembers.has(member.name));

  if (authLoading || !isDataLoaded) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-100 font-body">
          <Loader2 className="h-8 w-8 animate-spin text-blue-800" />
          <span className="ml-4 text-lg text-blue-900">সিস্টেম লোড হচ্ছে...</span>
      </div>
    );
  }
  
  const getRoleText = () => {
    if (isSuperAdmin) return "সুপার অ্যাডমিন";
    if (isAdmin) return "অ্যাডমিন";
    return "দর্শক";
  }

  return (
    <main className="min-h-screen bg-gray-50 text-foreground p-4 md:p-6 lg:p-8 font-body">
      <div className="container mx-auto max-w-7xl">
        <header className="text-center mb-8">
            <div className="flex justify-center mb-4">
                <Image src="https://i.postimg.cc/zXm5W5XQ/Logo.png" alt="কালিপুর পাহারা লোগো" width={100} height={100} className="rounded-md shadow-md" priority unoptimized/>
            </div>
          <h1 className="text-3xl md:text-4xl font-bold text-blue-900 flex items-center justify-center gap-3 font-headline">
            <Shield className="w-8 h-8 text-blue-800"/>
            কালিপুর পাহারা ম্যানেজমেন্ট
            <Moon className="w-8 h-8 text-blue-800"/>
          </h1>
          <p className="text-muted-foreground mt-2">গ্রাম প্রতিরক্ষা ও ম্যানেজমেন্ট সিস্টেম ({getRoleText()})</p>
          <div className="mt-6 flex justify-center gap-4 flex-wrap">
              <Link href="/analytics" passHref>
                  <Button variant="outline">
                      <AreaChart className="mr-2 h-4 w-4" />
                      অনুপস্থিতির রিপোর্ট
                  </Button>
              </Link>
              {isAdmin && (
                <Button onClick={handleSendTodaysRoster} disabled={isSending}>
                    {isSending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
                    আজকের তালিকা পাঠান
                </Button>
              )}
               {user ? (
                    <Button variant="destructive" onClick={handleLogout}>
                        <LogOut className="mr-2 h-4 w-4" />
                        লগ আউট
                    </Button>
                ) : (
                    <Link href="/login" passHref>
                        <Button>
                            <LogIn className="mr-2 h-4 w-4" />
                            অ্যাডমিন লগইন
                        </Button>
                    </Link>
                )}
          </div>
        </header>

        <Tabs defaultValue="roster" className="w-full">
            <TabsList className="grid w-full grid-cols-2 md:grid-cols-5 max-w-5xl mx-auto h-auto">
                <TabsTrigger value="roster" className="h-10 text-base">
                    <CalendarCheck className="mr-2" /> ডিউটি রোস্টার
                </TabsTrigger>
                <TabsTrigger value="members" className="h-10 text-base">
                    <Users className="mr-2" /> সদস্য ম্যানেজমেন্ট
                </TabsTrigger>
                 <TabsTrigger value="unassigned" className="h-10 text-base">
                    <UserX className="mr-2" /> ডিউটি ছাড়া সদস্য
                </TabsTrigger>
                {isAdmin && (
                  <TabsTrigger value="logs" className="h-10 text-base">
                      <History className="mr-2" /> লগ
                  </TabsTrigger>
                )}
                {isSuperAdmin && (
                  <TabsTrigger value="admin-management" className="h-10 text-base">
                      <ShieldCheck className="mr-2" /> অ্যাডমিন ম্যানেজমেন্ট
                  </TabsTrigger>
                )}
            </TabsList>
            <TabsContent value="roster" className="mt-6">
                <DutyRosterTab
                    dutyRoster={dutyRoster}
                    allMembers={allMembers}
                    isAdmin={isAdmin}
                    onChangeDuty={handleChangeDuty}
                    onOpenEditDialog={handleOpenEditDialog}
                    onMarkAbsent={handleMarkAbsent}
                    onSetLeader={handleSetLeader}
                />
            </TabsContent>
            <TabsContent value="members" className="mt-6">
                <MembersManagementTab
                    allMembers={allMembers}
                    dutyRoster={dutyRoster}
                    isAdmin={isAdmin}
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
            <TabsContent value="unassigned" className="mt-6">
                <UnassignedMembersTab
                    unassignedMembers={unassignedMembers}
                    isAdmin={isAdmin}
                    onChangeDuty={handleChangeDuty}
                />
            </TabsContent>
            {isAdmin && (
              <TabsContent value="logs" className="mt-6">
                  <LogTab logs={logs} />
              </TabsContent>
            )}
            {isSuperAdmin && (
              <TabsContent value="admin-management" className="mt-6">
                  <AdminManagementTab admins={admins} currentUser={user} />
              </TabsContent>
            )}
        </Tabs>
      </div>
      
      {isAdmin && (
        <EditMemberDialog 
            isOpen={isEditDialogOpen}
            onOpenChange={setIsEditDialogOpen}
            member={editingMember}
            onUpdateMember={handleUpdateMember}
        />
      )}
    </main>
  );
}

    