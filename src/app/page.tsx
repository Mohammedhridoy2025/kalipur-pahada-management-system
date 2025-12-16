"use client";
import { useState, useEffect, useTransition, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import type { Member, DutyRoster } from "@/lib/types";
import { initialFileData, rosterDays } from "@/lib/data";
import { runOptimizeRoster } from "@/app/actions";
import { useToast } from "@/hooks/use-toast";
import { MembersList } from "@/components/kalipur/MembersList";
import { DutyRosterAccordion } from "@/components/kalipur/DutyRosterAccordion";
import { EditMemberDialog } from "@/components/kalipur/EditMemberDialog";
import { Button } from "@/components/ui/button";
import { Bot, Shield, Moon, AreaChart } from "lucide-react";

import html2canvas from "html2canvas";
import jsPDF from "jspdf";

export default function Home() {
  const [allMembers, setAllMembers] = useState<Member[]>([]);
  const [dutyRoster, setDutyRoster] = useState<DutyRoster>({});
  const [globalMemberId, setGlobalMemberId] = useState(1);
  const [isDataLoaded, setIsDataLoaded] = useState(false);
  const [memberImages, setMemberImages] = useState<{ [key: string]: string }>({});
  
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | null>(null);

  const [isPending, startTransition] = useTransition();
  const { toast } = useToast();

  const pdfContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Load data from localStorage on initial client-side render
    try {
        const storedMembers = localStorage.getItem('allMembers');
        const storedRoster = localStorage.getItem('dutyRoster');
        const storedId = localStorage.getItem('globalMemberId');
        const storedImages = localStorage.getItem('memberImages');
        
        if (storedMembers && storedRoster && storedId) {
            setAllMembers(JSON.parse(storedMembers));
            setDutyRoster(JSON.parse(storedRoster));
            setGlobalMemberId(parseInt(storedId, 10));
        } else {
            // Initialize from file data if localStorage is empty
            let initialMembers: Member[] = [];
            let initialRoster: DutyRoster = {};
            let currentId = 1;

            initialFileData.forEach(dayRoster => {
                initialRoster[dayRoster.day] = [];
                dayRoster.data.forEach(memberData => {
                    const cleanedName = memberData.name.replace(/\s+/g, ' ').trim();
                    if (!initialMembers.find(m => m.name === cleanedName) && cleanedName) {
                        const newMember = { ...memberData, name: cleanedName, id: (currentId++).toString() };
                        initialMembers.push(newMember);
                    }
                    if(cleanedName) {
                        initialRoster[dayRoster.day].push(cleanedName);
                    }
                });
            });

            initialMembers.sort((a, b) => a.name.localeCompare(b.name, 'bn'));
            setAllMembers(initialMembers);
            setDutyRoster(initialRoster);
            setGlobalMemberId(currentId);
        }
        if (storedImages) {
          setMemberImages(JSON.parse(storedImages));
        }
    } catch (error) {
        console.error("Failed to load data from localStorage", error);
    }
    setIsDataLoaded(true);
  }, []);

  useEffect(() => {
    // Save data to localStorage whenever it changes
    if (isDataLoaded) {
        try {
            localStorage.setItem('allMembers', JSON.stringify(allMembers));
            localStorage.setItem('dutyRoster', JSON.stringify(dutyRoster));
            localStorage.setItem('globalMemberId', globalMemberId.toString());
            localStorage.setItem('memberImages', JSON.stringify(memberImages));
        } catch (error) {
            console.error("Failed to save data to localStorage", error);
        }
    }
  }, [allMembers, dutyRoster, globalMemberId, memberImages, isDataLoaded]);
  
  const handleImageChange = (memberId: string, imageUrl: string | null) => {
    setMemberImages(prevImages => {
      const newImages = { ...prevImages };
      if (imageUrl) {
        newImages[memberId] = imageUrl;
      } else {
        delete newImages[memberId];
      }
      return newImages;
    });
  };

  const handleAddMember = (data: { name: string; para: string; mobile?: string; assignDay?: string; }) => {
    if (allMembers.some(member => member.name === data.name)) {
        toast({ title: "সদস্য যোগ করা যায়নি", description: `"${data.name}" নামে একজন সদস্য ইতিমধ্যেই তালিকায় আছেন।`, variant: "destructive" });
        return;
    }

    const newMemberId = globalMemberId;
    const newMember: Member = { ...data, id: newMemberId.toString(), mobile: data.mobile || "" };
    
    const updatedMembers = [...allMembers, newMember].sort((a, b) => a.name.localeCompare(b.name, 'bn'));
    setAllMembers(updatedMembers);

    if (data.assignDay && data.assignDay !== "none") {
        const updatedRoster = { ...dutyRoster };
        updatedRoster[data.assignDay] = [...(updatedRoster[data.assignDay] || []), newMember.name].sort((a, b) => a.localeCompare(b, 'bn'));
        setDutyRoster(updatedRoster);
    }

    setGlobalMemberId(newMemberId + 1);
    toast({ title: "সফল", description: `"${newMember.name}" কে যোগ করা হয়েছে।` });
  };
  
  const handleOpenEditDialog = (memberId: string) => {
    const memberToEdit = allMembers.find(m => m.id === memberId);
    if (memberToEdit) {
      setEditingMember(memberToEdit);
      setIsEditDialogOpen(true);
    }
  };

  const handleUpdateMember = (updatedMemberData: Member) => {
    const memberToUpdate = allMembers.find(m => m.id === updatedMemberData.id);
    if (!memberToUpdate) return;

    const oldName = memberToUpdate.name;
    const newName = updatedMemberData.name;

    const updatedMembers = allMembers.map(m => m.id === updatedMemberData.id ? updatedMemberData : m)
        .sort((a, b) => a.name.localeCompare(b.name, 'bn'));
    setAllMembers(updatedMembers);

    if (oldName !== newName) {
        const updatedRoster: DutyRoster = {};
        rosterDays.forEach(day => {
            const index = dutyRoster[day]?.indexOf(oldName);
            if (index > -1) {
                updatedRoster[day] = [...dutyRoster[day]];
                updatedRoster[day][index] = newName;
                updatedRoster[day].sort((a, b) => a.localeCompare(b, 'bn'));
            } else {
                updatedRoster[day] = dutyRoster[day] || [];
            }
        });
        setDutyRoster(updatedRoster);
    }
    toast({ title: "সফল", description: `সদস্যের তথ্য আপডেট করা হয়েছে।` });
  };

  const handleChangeDuty = (memberName: string, oldDay: string | null, newDay: string) => {
    const updatedRoster = { ...dutyRoster };

    if (oldDay) {
        updatedRoster[oldDay] = updatedRoster[oldDay].filter(name => name !== memberName);
    }

    if (newDay !== "remove") {
        updatedRoster[newDay] = [...(updatedRoster[newDay] || []), memberName].sort((a, b) => a.localeCompare(b, 'bn'));
    }
    
    setDutyRoster(updatedRoster);
    toast({ title: "সফল", description: `ডিউটি পরিবর্তন করা হয়েছে।` });
  };

  const handleMarkAbsent = (memberName: string, day: string) => {
    try {
        const storedAbsences = localStorage.getItem('dutyAbsences') || '{}';
        const absences: Record<string, { date: string; day: string }[]> = JSON.parse(storedAbsences);

        if (!absences[memberName]) {
            absences[memberName] = [];
        }
        
        const today = new Date().toISOString().split('T')[0];

        // Prevent adding multiple absence records for the same member on the same day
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

  const handleGeneratePdf = async (dayToPrint: string | null) => {
    const pdfContainer = pdfContainerRef.current;
    if (!pdfContainer) return;
  
    const logoUrl = 'https://i.postimg.cc/zGqy808n/logo.png';
    let contentHtml = `<div style="padding: 40px; font-family: 'Baloo Da 2', sans-serif;">`;
    contentHtml += `
      <div style="text-align: center; margin-bottom: 20px; padding-bottom: 10px; border-bottom: 2px solid #0056b3;">
        <img src="${logoUrl}" style="max-width: 150px; height: auto; margin-bottom: 10px;" />
        <h2 style="margin: 0; color: #0056b3; font-size: 24px;">${dayToPrint ? `কালিপুর গ্রাম পাহারা: ${dayToPrint} এর তালিকা` : `কালিপুর গ্রাম পাহারা - ৭ দিনের পূর্ণ তালিকা`}</h2>
      </div>`;
  
    const daysToRender = dayToPrint ? [dayToPrint] : rosterDays;
  
    daysToRender.forEach(day => {
      if (dutyRoster[day]) {
        contentHtml += `<h3 style="background-color: #e3f2fd; color: #0056b3; padding: 10px; border-radius: 4px; margin-top: 20px; margin-bottom: 10px; font-size: 18px;">বার: ${day} (${dutyRoster[day].length} জন)</h3>`;
        contentHtml += `<table style="width: 100%; border-collapse: collapse; font-size: 14px;">
          <thead>
            <tr style="background-color: #0056b3; color: white;">
              <th style="padding: 8px; border: 1px solid #ddd; text-align: left;">নং</th>
              <th style="padding: 8px; border: 1px solid #ddd; text-align: left;">নাম</th>
              <th style="padding: 8px; border: 1px solid #ddd; text-align: left;">পাড়া</th>
              <th style="padding: 8px; border: 1px solid #ddd; text-align: left;">মোবাইল</th>
            </tr>
          </thead><tbody>`;
        
        dutyRoster[day].forEach((name, index) => {
          const member = allMembers.find(m => m.name === name);
          contentHtml += `<tr style="${index % 2 === 1 ? 'background-color: #f8f9fa;' : ''}">
            <td style="padding: 8px; border: 1px solid #ddd;">${index + 1}</td>
            <td style="padding: 8px; border: 1px solid #ddd;">${name}</td>
            <td style="padding: 8px; border: 1px solid #ddd;">${member?.para || ''}</td>
            <td style="padding: 8px; border: 1px solid #ddd;">${member?.mobile || ''}</td>
          </tr>`;
        });
        contentHtml += `</tbody></table>`;
      }
    });
  
    contentHtml += `</div>`;
    pdfContainer.innerHTML = contentHtml;
  
    try {
        const canvas = await html2canvas(pdfContainer, { scale: 2, useCORS: true });
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF('p', 'mm', 'a4');
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = pdf.internal.pageSize.getHeight();
        const imgWidth = canvas.width;
        const imgHeight = canvas.height;
        const ratio = imgWidth / imgHeight;
        const canvasPdfWidth = pdfWidth;
        const canvasPdfHeight = canvasPdfWidth / ratio;
      
        let position = 0;
        let heightLeft = canvasPdfHeight;
      
        pdf.addImage(imgData, 'PNG', 0, position, canvasPdfWidth, canvasPdfHeight);
        heightLeft -= pdfHeight;
      
        while (heightLeft > 0) {
          position = heightLeft - canvasPdfHeight;
          pdf.addPage();
          pdf.addImage(imgData, 'PNG', 0, position, canvasPdfWidth, canvasPdfHeight);
          heightLeft -= pdfHeight;
        }

        const fileName = dayToPrint
        ? `কালিপুর_পাহারা_${dayToPrint}.pdf`
        : `কালিপুর_পাহারা_পূর্ণ_তালিকা.pdf`;
  
        pdf.save(fileName);
      } catch (error) {
        console.error("PDF generation failed:", error);
        toast({ title: "PDF তৈরি করা যায়নি", description: "একটি সমস্যা হয়েছে।", variant: "destructive" });
      } finally {
        pdfContainer.innerHTML = '';
      }
  };


  if (!isDataLoaded) {
    return <div className="flex items-center justify-center min-h-screen">লোড হচ্ছে...</div>;
  }

  return (
    <main className="min-h-screen bg-background text-foreground p-4 md:p-6 lg:p-8">
      <div className="container mx-auto max-w-7xl bg-card p-4 md:p-6 rounded-xl shadow-lg border">
        <header className="text-center mb-6">
            <div className="flex justify-center mb-4">
                <Image src="https://i.postimg.cc/zGqy808n/logo.png" alt="কালিপুর পাহারা লোগো" width={150} height={150} className="rounded-md"/>
            </div>
          <h1 className="text-3xl md:text-4xl font-bold text-primary flex items-center justify-center gap-3 font-headline">
            <Shield className="w-8 h-8"/>
            কালিপুর পাহারা ম্যানেজমেন্ট
            <Moon className="w-8 h-8"/>
          </h1>
          <div className="mt-4">
              <Link href="/analytics" passHref>
                  <Button variant="outline">
                      <AreaChart className="mr-2 h-4 w-4" />
                      অনুপস্থিতির রিপোর্ট দেখুন
                  </Button>
              </Link>
          </div>
        </header>

        <div className="flex flex-col md:flex-row gap-6">
          <MembersList
            allMembers={allMembers}
            dutyRoster={dutyRoster}
            onAddMember={handleAddMember}
            onUpdateMember={handleUpdateMember}
            onChangeDuty={handleChangeDuty}
            onOpenEditDialog={handleOpenEditDialog}
            onImageChange={handleImageChange}
            memberImages={memberImages}
          />
          <DutyRosterAccordion
            allMembers={allMembers}
            dutyRoster={dutyRoster}
            onChangeDuty={handleChangeDuty}
            onOpenEditDialog={handleOpenEditDialog}
            onGeneratePdf={handleGeneratePdf}
            onMarkAbsent={handleMarkAbsent}
          />
        </div>
      </div>
      
      <EditMemberDialog 
        isOpen={isEditDialogOpen}
        onOpenChange={setIsEditDialogOpen}
        member={editingMember}
        onUpdateMember={handleUpdateMember}
      />
      <div ref={pdfContainerRef} style={{ position: 'absolute', left: '-9999px', top: 0, width: '1000px', backgroundColor: 'white' }}></div>
    </main>
  );
}
