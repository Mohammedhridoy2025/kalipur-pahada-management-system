
"use client";

import type { Member, DutyRoster } from "@/lib/types";
import { rosterDays } from "@/lib/data";
import html2canvas from "html2canvas";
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
import { Badge } from "@/components/ui/badge";
import { Download, FilePenLine, Trash2, UserX, Crown, ShieldX } from "lucide-react";
import React from 'react';

const LeaderBadge = ({onClick, isButton}: {onClick?: () => void, isButton?: boolean}) => (
    <span
      onClick={onClick}
      style={{
          display: 'inline-flex',
          alignItems: 'center',
          padding: '2px 8px',
          fontSize: '12px',
          fontWeight: 600,
          lineHeight: '1.5',
          color: 'hsl(var(--destructive-foreground))',
          backgroundColor: 'hsl(var(--destructive))',
          borderRadius: '9999px',
          whiteSpace: 'nowrap',
          cursor: isButton ? 'pointer' : 'default',
          userSelect: 'none',
      }}
      className={isButton ? 'hover:opacity-80 transition-opacity' : ''}
      title={isButton ? "লিডার পদ থেকে সরান" : undefined}
    >
      {isButton && <ShieldX className="w-3 h-3 mr-1" />}
      লিডার
    </span>
);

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

  const getMemberDetails = (memberName: string) => {
    return allMembers.find((m) => m.name === memberName);
  };

  const handleDownloadImage = async (day: string) => {
    const tableId = `roster-table-${day.replace(/\s+/g, '-')}`;
    let tableElement = document.getElementById(tableId);

    // Temporarily make the content visible if it's not
    let parentContent: HTMLElement | null = null;
    if (tableElement) {
       parentContent = tableElement.closest<HTMLElement>('[data-state="closed"]');
       if (parentContent) {
           parentContent.style.display = 'block';
       }
    }

    // Re-fetch the element after potentially making it visible
    tableElement = document.getElementById(tableId);

    if (!tableElement) {
        toast({ title: "ত্রুটি", description: "টেবিল খুঁজে পাওয়া যায়নি।", variant: "destructive" });
        if (parentContent) {
            parentContent.style.display = ''; // Clean up style
        }
        return;
    }

    try {
        const clone = tableElement.cloneNode(true) as HTMLElement;
        clone.style.position = 'absolute';
        clone.style.left = '-9999px';
        clone.style.top = '0px';
        clone.style.width = `${tableElement.offsetWidth}px`;
        clone.style.backgroundColor = 'white';

        const headerContainer = document.createElement('div');
        headerContainer.className = 'bg-white pt-4';

        const titleElement = document.createElement('h3');
        titleElement.className = 'text-xl font-bold text-center text-blue-900';
        titleElement.innerText = `${day} - পাহারা তালিকা`;
        
        const subtitleElement = document.createElement('p');
        subtitleElement.className = 'text-xs text-center text-gray-600 pb-4';
        subtitleElement.innerText = 'আর্থিক সহযোগিতায়ঃ কালিপুর গ্রামের প্রবাসীগন';

        headerContainer.appendChild(titleElement);
        headerContainer.appendChild(subtitleElement);
        clone.prepend(headerContainer);
        
        document.body.appendChild(clone);

        const canvas = await html2canvas(clone, {
            scale: 2,
            useCORS: true,
            backgroundColor: '#ffffff',
            logging: true,
            allowTaint: true,
        });
        
        const link = document.createElement("a");
        link.href = canvas.toDataURL("image/png");
        link.download = `kalipur-duty-roster-${day}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        toast({ title: "সফল", description: `${day} এর তালিকা ডাউনলোড হয়েছে।` });
        document.body.removeChild(clone);

    } catch (error) {
        console.error("Error generating image:", error);
        toast({ title: "ত্রুটি", description: "ছবি তৈরি করা যায়নি।", variant: "destructive" });
    } finally {
        // Restore visibility if it was changed
        if (parentContent) {
            parentContent.style.display = '';
        }
    }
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
            backgroundColor: '#ffffff'
        });

        const link = document.createElement("a");
        link.href = canvas.toDataURL("image/png");
        link.download = `kalipur-full-duty-roster.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        toast({ title: "সফল", description: `সম্পূর্ণ ডিউটি তালিকা ডাউনলোড হয়েছে।` });
    } catch (error) {
        console.error("Error generating full roster image:", error);
        toast({ title: "ত্রুটি", description: "ছবি তৈরি করা যায়নি।", variant: "destructive" });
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
                <Download className="mr-2 h-4 w-4"/> পূর্ণ তালিকা (PNG)
            </Button>
        </div>
      </CardHeader>
      <CardContent>
        <Accordion type="single" collapsible className="w-full" defaultValue={rosterDays[new Date().getDay()]}>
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
                    <div id={`roster-table-${day.replace(/\s+/g, '-')}`} className="bg-white">
                        <div className="p-4">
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
                                  {sortedMembers.length > 0 ? (
                                  sortedMembers.map((memberName, index) => {
                                      const member = getMemberDetails(memberName);
                                      return (
                                      <TableRow key={`${day}-${memberName}-printable`}>
                                          <TableCell className="font-mono">{index + 1}</TableCell>
                                          <TableCell className="font-medium">
                                            <div className="flex items-center gap-2">
                                              {memberName}
                                              {leaders.includes(memberName) && <LeaderBadge />}
                                            </div>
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
                        </div>
                    </div>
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
                                            <Badge variant="destructive" className="cursor-pointer" onClick={() => onSetLeader(day, memberName)} title="লিডার পদ থেকে সরান">
                                                <ShieldX className="w-3 h-3 mr-1" />
                                                লিডার
                                            </Badge>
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
            <div className="text-center mb-6">
                <h2 className="text-2xl font-bold text-blue-900">কালিপুর গ্রাম পাহারা - সম্পূর্ণ ডিউটি তালিকা</h2>
                <p className="text-sm text-muted-foreground">{new Date().toLocaleDateString('bn-BD', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                <p className="text-sm text-gray-700 mt-1">আর্থিক সহযোগিতায়ঃ কালিপুর গ্রামের প্রবাসীগন</p>
            </div>
            <div className="space-y-6">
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
                        <div key={`printable-${day}`}>
                            <h3 className="text-xl font-bold text-center mb-2 text-primary-dark bg-gray-200 rounded-md py-1">{day}</h3>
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
                                    {sortedMembers.map((memberName, index) => {
                                        const member = getMemberDetails(memberName);
                                        return (
                                        <TableRow key={`${day}-${memberName}-full-printable`}>
                                            <TableCell className="font-mono">{index + 1}</TableCell>
                                            <TableCell className="font-medium">
                                              <div className="flex items-center gap-2">
                                                {memberName}
                                                {leaders.includes(memberName) && <LeaderBadge />}
                                              </div>
                                            </TableCell>
                                            <TableCell>{member?.para || "N/A"}</TableCell>
                                            <TableCell>{member?.mobile || "-"}</TableCell>
                                        </TableRow>
                                        );
                                    })}
                                </TableBody>
                            </Table>
                        </div>
                     )
                })}
            </div>
        </div>

      </CardContent>
    </Card>
  );
}
    