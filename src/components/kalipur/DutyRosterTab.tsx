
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
  TableFooter,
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

const LeaderBadge = () => (
    <span
      style={{
          display: 'inline-block',
          padding: '2px 8px',
          fontSize: '12px',
          fontWeight: 600,
          lineHeight: '1',
          color: 'hsl(var(--destructive-foreground))',
          backgroundColor: 'hsl(var(--destructive))',
          borderRadius: '9999px',
          whiteSpace: 'nowrap',
          verticalAlign: 'middle',
      }}
    >
      লিডার
    </span>
);

const emergencyContacts = [
  { name: "কাউছার", mobile: "01874227906" },
  { name: "সাইদ", mobile: "01831385524" },
  { name: "সাব্বির", mobile: "01830450327" },
  { name: "সাইফুদ্দিন", mobile: "01814296777" },
];


type DutyRosterTabProps = {
  allMembers: Member[];
  dutyRoster: DutyRoster;
  onChangeDuty: (memberName: string, oldDay: string | null, newDay: string) => void;
  onOpenEditDialog: (memberId: string) => void;
  onMarkAbsent: (memberName: string, day: string) => void;
  onSetLeader: (day: string, memberName: string) => void;
};


export function DutyRosterTab({
  allMembers,
  dutyRoster,
  onChangeDuty,
  onOpenEditDialog,
  onMarkAbsent,
  onSetLeader,
}: DutyRosterTabProps) {
  const { toast } = useToast();
  // Set default to today's day
  const today = new Date().getDay();
  const defaultDay = rosterDays[today];
  const [defaultAccordionValue, setDefaultAccordionValue] = useState(defaultDay);


  const getMemberDetails = (memberName: string) => {
    return allMembers.find((m) => m.name === memberName);
  };

  const handleDownloadImage = async (day: string) => {
    // Open the accordion item for the selected day first
    setDefaultAccordionValue(day);

    // Wait a moment for the DOM to update and the element to become visible
    setTimeout(async () => {
      const tableId = `roster-table-${day.replace(/\s+/g, '-')}`;
      const tableElement = document.getElementById(tableId);

      if (!tableElement) {
          toast({ title: "ত্রুটি", description: "টেবিল খুঁজে পাওয়া যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।", variant: "destructive" });
          return;
      }
      
      try {
        const canvas = await html2canvas(tableElement, {
            scale: 2, // Higher scale for better resolution
            useCORS: true,
            width: tableElement.scrollWidth,
            height: tableElement.scrollHeight,
            windowWidth: tableElement.scrollWidth,
            windowHeight: tableElement.scrollHeight,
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
    }, 100); // 100ms delay
  };
  
  const handleDownloadFullList = async () => {
    const fullRosterEl = document.getElementById('full-roster-printable');
    if (!fullRosterEl) {
        toast({ title: "ত্রুটি", description: "তালিকা খুঁজে পাওয়া যায়নি।", variant: "destructive" });
        return;
    }
    
    fullRosterEl.style.display = 'block';

    try {
        const canvas = await html2canvas(fullRosterEl, {
            scale: 2,
            useCORS: true,
            backgroundColor: '#ffffff',
        });

        // A4 size in pixels at 96 DPI: 794 x 1123
        const pdfWidth = canvas.width;
        const pdfHeight = canvas.height;
        
        const pdf = new jsPDF({
            orientation: pdfHeight > pdfWidth ? 'portrait' : 'landscape',
            unit: 'px',
            format: 'a4'
        });

        const imgProps= pdf.getImageProperties(canvas);
        const pdfPageWidth = pdf.internal.pageSize.getWidth();
        const pdfPageHeight = pdf.internal.pageSize.getHeight();
        const ratio = imgProps.width / imgProps.height;
        const newWidth = pdfPageWidth;
        const newHeight = newWidth / ratio;
        
        pdf.addImage(canvas, 'PNG', 0, 0, newWidth, newHeight);
        pdf.save('kalipur-full-duty-roster.pdf');

        toast({ title: "সফল", description: `সম্পূর্ণ ডিউটি তালিকা PDF এ ডাউনলোড হয়েছে।` });
    } catch (error) {
        console.error("Error generating PDF:", error);
        toast({ title: "ত্রুটি", description: "PDF তৈরি করা যায়নি।", variant: "destructive" });
    } finally {
        fullRosterEl.style.display = 'none';
    }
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
                  <div className="border rounded-md bg-background/50">
                    <Table id={`roster-table-${day.replace(/\s+/g, '-')}`}>
                        <TableCaption className="caption-top p-0">
                          <div className="bg-white p-4">
                              <Image src="https://i.postimg.cc/zXm5W5XQ/Logo.png" alt="লোগো" width={60} height={60} className="mx-auto mb-2" unoptimized/>
                              <h3 className="text-2xl font-bold text-center text-blue-900">{`${day} - পাহারা তালিকা`}</h3>
                              <p className="text-sm text-center text-gray-700 pb-2">আর্থিক সহযোগিতায়ঃ কালিপুর গ্রামের প্রবাসীগন</p>
                          </div>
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
                                <TableRow key={`${day}-${memberName}-printable`} className={leaders.includes(memberName) ? 'bg-blue-50' : ''}>
                                    <TableCell className="font-mono">{index + 1}</TableCell>
                                    <TableCell className="font-medium">
                                      <>
                                        <span>{memberName}</span>
                                        {leaders.includes(memberName) && (
                                          <span className="ml-2">
                                            <LeaderBadge />
                                          </span>
                                        )}
                                      </>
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
                         <TableFooter>
                            <TableRow>
                              <TableCell colSpan={4} className="bg-white p-4">
                                <div className="text-center">
                                    <h4 className="font-bold text-md text-blue-900">জরুরি প্রয়োজনে যোগাযোগ</h4>
                                    <div className="flex justify-center items-center gap-x-4 gap-y-1 mt-2 text-sm text-gray-800 flex-wrap">
                                      {emergencyContacts.map(contact => (
                                        <p key={contact.name} className="font-semibold whitespace-nowrap">{contact.name}: {contact.mobile}</p>
                                      ))}
                                    </div>
                                </div>
                              </TableCell>
                            </TableRow>
                          </TableFooter>
                    </Table>
                    {sortedMembers.length > 0 && (
                        <div className="p-2 border-t">
                            <p className="text-sm font-semibold mb-2 px-2">সদস্য ম্যানেজমেন্ট:</p>
                            {sortedMembers.map((memberName) => {
                                const member = getMemberDetails(memberName);
                                const isLeader = leaders.includes(memberName);
                                return (
                                <div key={`${day}-${memberName}-actions`} className={`flex flex-wrap items-center justify-between p-2 rounded-md border-b last:border-b-0 ${isLeader ? 'bg-blue-50 border-blue-200' : ''}`}>
                                    <div className="font-medium flex items-center gap-2">
                                        {memberName}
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
                                      <Button variant="destructive" size="sm" onClick={() => onChangeDuty(memberName, day, "remove")}>
                                          <Trash2 className="h-4 w-4 md:mr-2"/>  <span className="hidden md:inline">মুছুন</span>
                                      </Button>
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

        {/* Hidden element for full roster printing */}
        <div id="full-roster-printable" className="hidden bg-white p-8">
            <div className="text-center mb-6 printable-header">
                <Image src="https://i.postimg.cc/zXm5W5XQ/Logo.png" alt="কালিপুর পাহারা লোগো" width={80} height={80} className="mx-auto mb-4" unoptimized/>
                <h2 className="text-3xl font-bold text-blue-900">কালিপুর গ্রাম পাহারা - সম্পূর্ণ ডিউটি তালিকা</h2>
                <p className="text-md text-muted-foreground">{new Date().toLocaleDateString('bn-BD', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                <p className="text-sm text-gray-700 mt-1">আর্থিক সহযোগিতায়ঃ কালিপুর গ্রামের প্রবাসীগন</p>
            </div>
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead className="w-[50px]">নং</TableHead>
                        <TableHead>নাম</TableHead>
                        <TableHead>পাড়া</TableHead>
                        <TableHead>মোবাইল</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {rosterDays.map(day => {
                        const dutyDay = dutyRoster[day] || { members: [], leaders: [] };
                        const membersOnDuty = dutyDay.members || [];
                        const leaders = dutyDay.leaders || [];
                        
                        if (membersOnDuty.length === 0) return null;
                        
                        const sortedMembers = [...membersOnDuty].sort((a, b) => {
                          const isALeader = leaders.includes(a);
                          const isBLeader = leaders.includes(b);
                          if (isALeader && !isBLeader) return -1;
                          if (!isALeader && isBLeader) return 1;
                          return a.localeCompare(b, 'bn');
                        });
                        
                        return (
                           <React.Fragment key={`printable-day-group-${day}`}>
                                <TableRow>
                                    <TableCell colSpan={4} className="p-2 text-center bg-gray-200">
                                        <h3 className="text-xl font-bold text-primary-dark">{day}</h3>
                                    </TableCell>
                                </TableRow>
                                {sortedMembers.map((memberName, index) => {
                                    const member = getMemberDetails(memberName);
                                    return (
                                    <TableRow key={`${day}-${memberName}-full-printable`}>
                                        <TableCell className="font-mono">{index + 1}</TableCell>
                                        <TableCell className="font-medium">
                                            <>
                                              <span>{memberName}</span>
                                              {leaders.includes(memberName) && (
                                                <span className="ml-2">
                                                  <LeaderBadge />
                                                </span>
                                              )}
                                            </>
                                        </TableCell>
                                        <TableCell>{member?.para || "N/A"}</TableCell>
                                        <TableCell>{member?.mobile || "-"}</TableCell>
                                    </TableRow>
                                    );
                                })}
                           </React.Fragment>
                        )
                    })}
                </TableBody>
                <TableFooter>
                  <TableRow>
                    <TableCell colSpan={4} className="p-4 border-t mt-6">
                      <div className="text-center">
                          <h4 className="font-bold text-lg text-blue-900">জরুরি প্রয়োজনে যোগাযোগ</h4>
                          <div className="flex justify-center items-center gap-x-6 gap-y-2 mt-2 text-md text-gray-800 flex-wrap">
                            {emergencyContacts.map(contact => (
                              <p key={contact.name} className="font-semibold whitespace-nowrap">{contact.name}: {contact.mobile}</p>
                            ))}
                          </div>
                      </div>
                    </TableCell>
                  </TableRow>
                </TableFooter>
            </Table>
        </div>

      </CardContent>
    </Card>
  );
}

    