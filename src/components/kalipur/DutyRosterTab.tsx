
"use client";

import React, { useState } from 'react';
import type { Member, DutyRoster } from "@/lib/types";
import { rosterDays } from "@/lib/data";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import { useToast } from "@/hooks/use-toast";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  TableCaption,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Download, FilePenLine, Trash2, UserX, Crown, ShieldX, FileText } from "lucide-react";
import Image from 'next/image';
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

const LeaderBadge = () => (
  <span style={{ color: 'hsl(142.1, 76.2%, 40%)', fontWeight: 'bold', fontSize: '0.9em', verticalAlign: 'middle', marginLeft: '0.5rem' }}>
    (লিডার)
  </span>
);

const emergencyContacts = [
    { name: "কাউছার", mobile: "01874227906" },
    { name: "সাইদ", mobile: "01831385524" },
    { name: "সাব্বির", mobile: "01830450327" },
    { name: "সাইফুদ্দিন", mobile: "01814296777" },
];

const PrintableRoster = ({ day, members, getMemberDetails, leaders }: { day: string, members: string[], getMemberDetails: (name: string) => Member | undefined, leaders: string[] }) => {
    const sortedMembers = [...members].sort((a, b) => {
        const isALeader = leaders.includes(a);
        const isBLeader = leaders.includes(b);

        if (isALeader && !isBLeader) return -1;
        if (!isALeader && isBLeader) return 1;

        const memberA = getMemberDetails(a);
        const memberB = getMemberDetails(b);

        if (memberA?.para && memberB?.para) {
            const paraCompare = memberA.para.localeCompare(memberB.para, 'bn');
            if (paraCompare !== 0) return paraCompare;
        }

        return a.localeCompare(b, 'bn');
    });

    return (
        <div className="bg-white p-8 font-body flex flex-col" style={{ width: '210mm', fontFamily: "'Baloo Da 2', sans-serif" }}>
            <header className="text-center mb-6">
                <Image src="https://i.postimg.cc/zXm5W5XQ/Logo.png" alt="লোগো" width={80} height={80} className="mx-auto" unoptimized/>
                <p className="text-sm font-semibold mt-1">কালিপুর পাহারাদার</p>
                <h2 className="text-2xl font-bold text-black mt-4">কালিপুর গ্রামঃ পাহাড়াদারদের নামের তালিকা</h2>
                <p className="text-md text-gray-700 mt-2">আর্থিক সহযোগিতায়ঃ কালিপুর গ্রামের প্রবাসীগন</p>
                <p className="text-md text-gray-700">কালিপুর হোমনা, কুমিল্লা</p>
                <h3 className="text-xl font-bold text-black mt-4">{day}</h3>
            </header>
            <div className="border border-black overflow-hidden flex-grow">
                <Table className="w-full">
                    <TableHeader>
                        <TableRow className='bg-blue-900 border-b border-black'>
                            <TableHead className="text-white font-bold text-center w-[50px] border-r border-black">নং</TableHead>
                            <TableHead className="text-white font-bold text-center border-r border-black">নামঃ</TableHead>
                            <TableHead className="text-white font-bold text-center border-r border-black">পাড়া</TableHead>
                            <TableHead className="text-white font-bold text-center">মোবাইল নাম্বার</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {sortedMembers.map((memberName, index) => {
                            const member = getMemberDetails(memberName);
                            const isLeader = leaders.includes(memberName);
                            return (
                                <TableRow key={memberName} className={`border-b border-black last:border-b-0 ${index % 2 === 0 ? 'bg-gray-100' : 'bg-white'}`}>
                                    <TableCell className="border-r border-black text-center font-mono py-2 align-middle">{new Intl.NumberFormat('bn-BD').format(index + 1)}</TableCell>
                                    <TableCell className="border-r border-black text-center py-2 align-middle">
                                        <span>{memberName}</span>
                                        {isLeader && <LeaderBadge />}
                                    </TableCell>
                                    <TableCell className="border-r border-black text-center py-2 align-middle">{member?.para || "N/A"}</TableCell>
                                    <TableCell className="text-center py-2 align-middle">{member?.mobile || "-"}</TableCell>
                                </TableRow>
                            );
                        })}
                    </TableBody>
                </Table>
            </div>
            <footer className="text-center mt-auto pt-8">
                <h4 className="font-bold text-lg text-black">জরুরি প্রয়োজনে যোগাযোগ নাম্বার</h4>
                <div className="flex justify-center items-center gap-x-6 gap-y-2 mt-2 text-md text-gray-800 flex-wrap">
                  {emergencyContacts.map(contact => (
                    <p key={contact.name} className="font-semibold whitespace-nowrap">{contact.name}: {contact.mobile}</p>
                  ))}
                </div>
            </footer>
        </div>
    );
};


type DutyRosterTabProps = {
  dutyRoster: DutyRoster;
  allMembers: Member[];
  isAdmin: boolean;
  onChangeDuty: (memberName: string, oldDay: string | null, newDay: string) => void;
  onOpenEditDialog: (memberId: string) => void;
  onMarkAbsent: (memberName: string, day: string) => void;
  onSetLeader: (day: string, memberName: string) => void;
};


export function DutyRosterTab({
  dutyRoster,
  allMembers,
  isAdmin,
  onChangeDuty,
  onOpenEditDialog,
  onMarkAbsent,
  onSetLeader,
}: DutyRosterTabProps) {
  const { toast } = useToast();
  const today = new Date().getDay();
  const defaultDay = rosterDays[today];
  const [defaultAccordionValue, setDefaultAccordionValue] = useState(defaultDay);


  const getMemberDetails = (memberName: string) => {
    return allMembers.find((m) => m.name === memberName);
  };
  
  const handleDownloadImage = async (day: string) => {
    const printableElementId = `printable-${day.replace(/\s+/g, '-')}`;
    const printableElement = document.getElementById(printableElementId);

    if (!printableElement) {
        toast({ title: "ত্রুটি", description: "প্রিন্ট করার জন্য তালিকা খুঁজে পাওয়া যায়নি।", variant: "destructive" });
        return;
    }

    try {
        const canvas = await html2canvas(printableElement, {
            scale: 2,
            useCORS: true,
            backgroundColor: '#ffffff'
        });
        const link = document.createElement("a");
        link.href = canvas.toDataURL("image/png");
        link.download = `kalipur-duty-roster-${day}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        toast({ title: "সফল", description: `${day} এর তালিকা ডাউনলোড হয়েছে।` });
    } catch (error) {
        console.error("Error generating image:", error);
        toast({ title: "ত্রুটি", description: "ছবি তৈরি করা যায়নি।", variant: "destructive" });
    }
  };
  
  const handleDownloadFullList = async () => {
    const pdf = new jsPDF('p', 'mm', 'a4');
    const daysToProcess = rosterDays.filter(day => (dutyRoster[day]?.members.length || 0) > 0);
    if(daysToProcess.length === 0){
        toast({ title: "তালিকা খালি", description: "কোনো দিনের জন্যই সদস্য তালিকাভুক্ত নেই।", variant: "destructive" });
        return;
    }

    toast({ title: "PDF তৈরি হচ্ছে...", description: `মোট ${daysToProcess.length} টি পৃষ্ঠা তৈরি করা হচ্ছে। অনুগ্রহ করে অপেক্ষা করুন।` });

    for (let i = 0; i < daysToProcess.length; i++) {
        const day = daysToProcess[i];
        
        const printableElementId = `printable-${day.replace(/\s+/g, '-')}`;
        const printableElement = document.getElementById(printableElementId);

        if (printableElement) {
            try {
                const canvas = await html2canvas(printableElement, {
                    scale: 2,
                    useCORS: true,
                    backgroundColor: '#ffffff'
                });
                const imgData = canvas.toDataURL('image/jpeg', 0.8);
                const pdfWidth = pdf.internal.pageSize.getWidth();
                const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
                
                if (i > 0) {
                    pdf.addPage();
                }
                pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidth, pdfHeight, undefined, 'MEDIUM');

            } catch (error) {
                console.error(`Error generating canvas for ${day}:`, error);
                toast({ title: "ত্রুটি", description: `${day} এর জন্য PDF পৃষ্ঠা তৈরি করা যায়নি।`, variant: "destructive" });
                return; 
            }
        }
    }
    
    pdf.save('kalipur-full-duty-roster.pdf');
    toast({ title: "সফল", description: `সম্পূর্ণ ডিউটি তালিকা PDF এ ডাউনলোড হয়েছে।` });
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex justify-between items-center gap-4 flex-wrap">
            <CardTitle className="flex items-center gap-2 text-xl md:text-2xl">
                ৭ দিনের পাহারা তালিকা
            </CardTitle>
            <Button onClick={handleDownloadFullList}>
                <FileText className="mr-2 h-4 w-4"/> পূর্ণ তালিকা (PDF)
            </Button>
        </div>
      </CardHeader>
      <CardContent>
        <Accordion type="single" collapsible className="w-full" value={defaultAccordionValue} onValueChange={setDefaultAccordionValue}>
          {rosterDays.map((day) => {
            const dutyDay = dutyRoster[day] || { members: [], leaders: [] };
            const membersOnDuty = dutyDay.members || [];
            const leaders = dutyDay.leaders || [];

            const sortedMembers = [...membersOnDuty].sort((a, b) => {
                const isALeader = leaders.includes(a);
                const isBLeader = leaders.includes(b);

                if (isALeader && !isBLeader) return -1;
                if (!isALeader && isBLeader) return 1;

                const memberA = getMemberDetails(a);
                const memberB = getMemberDetails(b);
                
                if (memberA?.para && memberB?.para) {
                    const paraCompare = memberA.para.localeCompare(memberB.para, 'bn');
                    if (paraCompare !== 0) return paraCompare;
                }

                return a.localeCompare(b, 'bn');
            });
            
            return (
              <AccordionItem value={day} key={day}>
                <div className="flex items-center">
                    <AccordionTrigger className="text-lg font-semibold flex-1 hover:no-underline">
                        {day}
                        <span className="text-sm font-medium text-muted-foreground ml-2">({membersOnDuty.length} জন)</span>
                    </AccordionTrigger>
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={(e) => {
                            e.stopPropagation();
                            handleDownloadImage(day);
                        }}
                        className="mr-2 text-muted-foreground hover:text-primary"
                        aria-label={`${day} তালিকা ডাউনলোড করুন`}
                    >
                        <Download className="h-5 w-5"/>
                    </Button>
                </div>
                <AccordionContent>
                  <div className="border rounded-md bg-background/50 overflow-hidden">
                    <Table>
                        <TableCaption className="mt-4 p-4 text-center">
                          {`${day} - পাহারা তালিকা`}
                        </TableCaption>
                        <TableHeader>
                            <TableRow>
                            <TableHead className="w-[50px]">নং</TableHead>
                            <TableHead>নাম</TableHead>
                            <TableHead>পাড়া</TableHead>
                            <TableHead>মোবাইল</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {sortedMembers.length > 0 ? (
                            sortedMembers.map((memberName, index) => {
                                const member = getMemberDetails(memberName);
                                return (
                                <TableRow key={`${day}-${memberName}-printable`} className={leaders.includes(memberName) ? 'bg-green-50' : ''}>
                                    <TableCell className="font-mono">{new Intl.NumberFormat('bn-BD').format(index + 1)}</TableCell>
                                    <TableCell className="font-medium">
                                      <span>{memberName}</span>
                                      {leaders.includes(memberName) && <LeaderBadge />}
                                    </TableCell>
                                    <TableCell>{member?.para || "N/A"}</TableCell>
                                    <TableCell>{member?.mobile || "-"}</TableCell>
                                </TableRow>
                                );
                            })
                            ) : (
                            <TableRow>
                                <TableCell colSpan={4} className="text-center h-24 text-muted-foreground">
                                এই দিনে কোনো ডিউটি নেই।
                                </TableCell>
                            </TableRow>
                            )}
                        </TableBody>
                    </Table>
                    {isAdmin && sortedMembers.length > 0 && (
                        <div className="p-2 border-t">
                            <p className="text-sm font-semibold mb-2 px-2">সদস্য ম্যানেজমেন্ট:</p>
                            {sortedMembers.map((memberName) => {
                                const member = getMemberDetails(memberName);
                                const isLeader = leaders.includes(memberName);
                                return (
                                <div key={`${day}-${memberName}-actions`} className={`flex flex-wrap items-center justify-between p-2 rounded-md border-b last:border-b-0 ${isLeader ? 'bg-green-50 border-green-200' : ''}`}>
                                    <div className="font-medium flex items-center gap-2">
                                        <span>{memberName}</span>
                                        {isLeader && (
                                            <span onClick={() => onSetLeader(day, memberName)} className="cursor-pointer" title="লিডার পদ থেকে সরান">
                                               <span
                                                  style={{
                                                      display: 'inline-flex',
                                                      alignItems: 'center',
                                                      justifyContent: 'center',
                                                      padding: '2px 8px',
                                                      fontSize: '12px',
                                                      fontWeight: 600,
                                                      lineHeight: '1',
                                                      color: 'hsl(var(--destructive-foreground))',
                                                      backgroundColor: 'hsl(var(--destructive))',
                                                      borderRadius: '9999px',
                                                      whiteSpace: 'nowrap',
                                                      cursor: 'pointer',
                                                      userSelect: 'none',
                                                      verticalAlign: 'middle',
                                                  }}
                                                  className={'hover:opacity-80 transition-opacity'}
                                                >
                                                  <ShieldX className="w-3 h-3 inline-block mr-1" />
                                                  <span>লিডার</span>
                                                </span>
                                            </span>
                                        )}
                                    </div>
                                    <div className="flex flex-wrap items-center justify-end gap-2 mt-2 md:mt-0">
                                      {!isLeader && (
                                        <Button variant="outline" size="sm" onClick={() => onSetLeader(day, memberName)}>
                                            <Crown className="h-4 w-4 md:mr-2 text-amber-500"/> <span className="hidden md:inline">লিডার বানান</span>
                                        </Button>
                                      )}
                                      <Button variant="outline" size="sm" onClick={() => member && onOpenEditDialog(member.id)}>
                                          <FilePenLine className="h-4 w-4 md:mr-2"/> <span className="hidden md:inline">এডিট</span>
                                      </Button>
                                      <AlertDialog>
                                        <AlertDialogTrigger asChild>
                                          <Button variant="destructive" size="sm">
                                            <Trash2 className="h-4 w-4 md:mr-2" /> <span className="hidden md:inline">মুছুন</span>
                                          </Button>
                                        </AlertDialogTrigger>
                                        <AlertDialogContent>
                                          <AlertDialogHeader>
                                            <AlertDialogTitle>আপনি কি নিশ্চিত?</AlertDialogTitle>
                                            <AlertDialogDescription>
                                              আপনি কি সত্যিই সদস্য "{memberName}"-কে এই দিনের ডিউটি থেকে সরাতে চান?
                                            </AlertDialogDescription>
                                          </AlertDialogHeader>
                                          <AlertDialogFooter>
                                            <AlertDialogCancel>বাতিল করুন</AlertDialogCancel>
                                            <AlertDialogAction onClick={() => onChangeDuty(memberName, day, "remove")}>
                                              হ্যাঁ, সরান
                                            </AlertDialogAction>
                                          </AlertDialogFooter>
                                        </AlertDialogContent>
                                      </AlertDialog>
                                      <Button variant="secondary" size="sm" onClick={() => onMarkAbsent(memberName, day)}>
                                          <UserX className="h-4 w-4 md:mr-2" /> <span className="hidden md:inline">অনুপস্থিত</span>
                                      </Button>
                                      <Select onValueChange={(newDay) => {if(newDay) onChangeDuty(memberName, day, newDay)}}>
                                          <SelectTrigger className="h-9 text-xs w-full md:w-[130px]">
                                              <SelectValue placeholder="বার বদল করুন"/>
                                          </SelectTrigger>
                                          <SelectContent>
                                              {rosterDays.filter(d => d !== day).map(d => (
                                                  <SelectItem key={d} value={d}>{d}</SelectItem>
                                              ))}
                                          </SelectContent>
                                      </Select>
                                    </div>
                                </div>
                                );
                            })}
                        </div>
                    )}
                  </div>
                </AccordionContent>
              </AccordionItem>
            );
          })}
        </Accordion>
        
        {/* Hidden elements for printing */}
        <div style={{ position: 'fixed', left: '-9999px', top: 0, zIndex:-1, opacity: 0, pointerEvents: 'none' }}>
            {rosterDays.map(day => {
                const dutyDay = dutyRoster[day] || { members: [], leaders: [] };
                return (
                    <div id={`printable-${day.replace(/\s+/g, '-')}`} key={`printable-${day}`}>
                        <PrintableRoster
                            day={day}
                            members={dutyDay.members}
                            leaders={dutyDay.leaders}
                            getMemberDetails={getMemberDetails}
                        />
                    </div>
                );
            })}
        </div>

      </CardContent>
    </Card>
  );
}
