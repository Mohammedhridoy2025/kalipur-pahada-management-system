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
import { CalendarDays, Download, FilePenLine, Trash2, UserX } from "lucide-react";
import React from 'react';

type DutyRosterAccordionProps = {
  allMembers: Member[];
  dutyRoster: DutyRoster;
  onChangeDuty: (memberName: string, oldDay: string | null, newDay: string) => void;
  onOpenEditDialog: (memberId: string) => void;
  onGeneratePdf: (day: string | null) => void;
  onMarkAbsent: (memberName: string, day: string) => void;
};

export function DutyRosterAccordion({
  allMembers,
  dutyRoster,
  onChangeDuty,
  onOpenEditDialog,
  onMarkAbsent,
}: DutyRosterAccordionProps) {
  const { toast } = useToast();

  const getMemberDetails = (memberName: string) => {
    return allMembers.find((m) => m.name === memberName);
  };

  const handleDownloadImage = async (day: string) => {
    const tableId = `roster-table-${day.replace(/\s+/g, '-')}`;
    const tableElement = document.getElementById(tableId);

    if (!tableElement) {
        toast({ title: "ত্রুটি", description: "টেবিল খুঁজে পাওয়া যায়নি।", variant: "destructive" });
        return;
    }

    try {
        const canvas = await html2canvas(tableElement, {
            scale: 2, // Higher scale for better resolution
            useCORS: true,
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
  
  const handleDownloadFullList = () => {
    toast({ title: "কাজ চলছে", description: "সম্পূর্ণ তালিকা ডাউনলোডের ফিচারটি শীঘ্রই আসছে।" });
    // This can be implemented later by combining all day tables into one printable view.
  }

  return (
    <Card className="flex-2 min-w-[300px] md:min-w-[700px] flex flex-col h-full max-h-[85vh]">
      <CardHeader>
        <div className="flex justify-between items-center gap-4 flex-wrap">
            <CardTitle className="flex items-center gap-2 text-xl md:text-2xl">
                <CalendarDays className="w-6 h-6"/>
                ৭ দিনের পাহারা তালিকা
            </CardTitle>
            <Button onClick={handleDownloadFullList}>
                <Download className="mr-2 h-4 w-4"/> পূর্ণ তালিকা PNG
            </Button>
        </div>
      </CardHeader>
      <CardContent className="overflow-y-auto flex-1">
        <Accordion type="single" collapsible className="w-full">
          {rosterDays.map((day) => {
            const membersOnDuty = dutyRoster[day] || [];
            const sortedMembers = membersOnDuty.slice().sort((a, b) => a.localeCompare(b, 'bn'));
            const tableId = `roster-table-${day.replace(/\s+/g, '-')}`;

            return (
              <AccordionItem value={day} key={day}>
                <div className="flex items-center">
                    <AccordionTrigger className="text-lg font-semibold flex-1">
                        {day} ({membersOnDuty.length} জন)
                    </AccordionTrigger>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                            e.stopPropagation(); // prevent accordion from toggling
                            handleDownloadImage(day);
                        }}
                        className="mr-4"
                    >
                        <Download className="h-4 w-4"/>
                    </Button>
                </div>
                <AccordionContent>
                  <div className="overflow-x-auto border rounded-md">
                    <div id={tableId} className="bg-card p-4">
                        <h3 className="text-xl font-bold text-center mb-2 text-primary">{day} - পাহারা তালিকা</h3>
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
                                    <TableCell>{index + 1}</TableCell>
                                    <TableCell className="font-medium">{memberName}</TableCell>
                                    <TableCell>{member?.para || "N/A"}</TableCell>
                                    <TableCell>{member?.mobile || "-"}</TableCell>
                                </TableRow>
                                );
                            })
                            ) : (
                            <TableRow>
                                <TableCell colSpan={4} className="text-center h-24">
                                এই দিনে কোনো ডিউটি নেই।
                                </TableCell>
                            </TableRow>
                            )}
                        </TableBody>
                        </Table>
                    </div>
                    <div className="p-2 border-t">
                        <p className="text-sm font-semibold mb-2">সদস্য ম্যানেজমেন্ট:</p>
                        {sortedMembers.length > 0 ? (
                          sortedMembers.map((memberName) => {
                            const member = getMemberDetails(memberName);
                            return (
                              <div key={`${day}-${memberName}-actions`} className="flex flex-wrap items-center justify-between p-2 border-b last:border-b-0">
                                <p className="font-medium">{memberName}</p>
                                <div className="flex flex-wrap items-center justify-end gap-2">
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
                          })
                        ) : (
                          <p className="text-center text-muted-foreground p-4">কোনো সদস্য নেই।</p>
                        )}
                    </div>
                  </div>
                </AccordionContent>
              </AccordionItem>
            );
          })}
        </Accordion>
      </CardContent>
    </Card>
  );
}
