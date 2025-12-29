
"use client";

import React from 'react';
import type { Member } from "@/lib/types";
import { rosterDays } from "@/lib/data";
import html2canvas from "html2canvas";
import { useToast } from "@/hooks/use-toast";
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
import { Download, UserX } from "lucide-react";
import Image from 'next/image';

const PrintableRoster = ({ members }: { members: Member[] }) => {
    const sortedMembers = [...members].sort((a, b) => {
        const paraCompare = a.para.localeCompare(b.para, 'bn');
        if (paraCompare !== 0) return paraCompare;
        return a.name.localeCompare(b.name, 'bn');
    });

    return (
        <div className="bg-white p-8 font-body flex flex-col" style={{ width: '210mm', fontFamily: "'Baloo Da 2', sans-serif" }}>
            <header className="text-center mb-6">
                <Image src="https://i.postimg.cc/zXm5W5XQ/Logo.png" alt="লোগো" width={80} height={80} className="mx-auto" unoptimized/>
                <p className="text-sm font-semibold mt-1">কালিপুর পাহারাদার</p>
                <h2 className="text-2xl font-bold text-black mt-4">ডিউটি ছাড়া সদস্যদের নামের তালিকা</h2>
                <p className="text-md text-gray-700 mt-2">আর্থিক সহযোগিতায়ঃ কালিপুর গ্রামের প্রবাসীগন</p>
                <p className="text-md text-gray-700">কালিপুর হোমনা, কুমিল্লা</p>
            </header>
            <div className="border border-black overflow-hidden flex-grow">
                <Table className="w-full">
                    <TableHeader>
                        <TableRow className='bg-blue-900 border-b border-black'>
                            <TableHead className="text-white font-bold text-center w-[50px] border-r border-black">নং</TableHead>
                            <TableHead className="text-white font-bold text-center border-r border-black">নামঃ</TableHead>
                            <TableHead className="text-white font-bold text-center border-r border-black">পাড়া</TableHead>
                            <TableHead className="text-white font-bold text-center border-r border-black">মোবাইল নাম্বার</TableHead>
                            <TableHead className="text-white font-bold text-center">ডিউটি</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {sortedMembers.map((member, index) => (
                            <TableRow key={member.id} className={`border-b border-black last:border-b-0 ${index % 2 === 0 ? 'bg-gray-100' : 'bg-white'}`}>
                                <TableCell className="border-r border-black text-center font-mono py-2 align-middle">{new Intl.NumberFormat('bn-BD').format(index + 1)}</TableCell>
                                <TableCell className="border-r border-black text-center py-2 align-middle">{member.name}</TableCell>
                                <TableCell className="border-r border-black text-center py-2 align-middle">{member.para || "N/A"}</TableCell>
                                <TableCell className="border-r border-black text-center py-2 align-middle">{member.mobile || "-"}</TableCell>
                                <TableCell className="text-center py-2 align-middle text-red-600 font-semibold">ফাঁকা</TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
        </div>
    );
};

type UnassignedMembersTabProps = {
  unassignedMembers: Member[];
  isAdmin: boolean;
  onChangeDuty: (memberName: string, oldDay: string | null, newDay: string) => void;
};

export function UnassignedMembersTab({
  unassignedMembers,
  isAdmin,
  onChangeDuty,
}: UnassignedMembersTabProps) {
  const { toast } = useToast();

  const handleDownloadImage = async () => {
    const printableElement = document.getElementById('printable-unassigned');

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
        link.download = `kalipur-unassigned-members.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        toast({ title: "সফল", description: `ডিউটি ছাড়া সদস্যদের তালিকা ডাউনলোড হয়েছে।` });
    } catch (error) {
        console.error("Error generating image:", error);
        toast({ title: "ত্রুটি", description: "ছবি তৈরি করা যায়নি।", variant: "destructive" });
    }
  };
  
  const sortedUnassignedMembers = [...unassignedMembers].sort((a, b) => {
    const paraCompare = a.para.localeCompare(b.para, 'bn');
    if (paraCompare !== 0) return paraCompare;
    return a.name.localeCompare(b.name, 'bn');
  });

  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex justify-between items-center gap-4 flex-wrap">
            <CardTitle className="flex items-center gap-2 text-xl md:text-2xl">
                <UserX />
                ডিউটি ছাড়া সদস্য ({unassignedMembers.length} জন)
            </CardTitle>
            <Button onClick={handleDownloadImage} disabled={unassignedMembers.length === 0}>
                <Download className="mr-2 h-4 w-4"/> তালিকা ডাউনলোড
            </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="border rounded-md bg-background/50 overflow-hidden">
          <Table>
              <TableCaption className="mt-4 p-4 text-center">
                যে সকল সদস্যদের কোনো ডিউটি দেওয়া হয়নি
              </TableCaption>
              <TableHeader>
                  <TableRow>
                  <TableHead className="w-[50px]">নং</TableHead>
                  <TableHead>নাম</TableHead>
                  <TableHead>পাড়া</TableHead>
                  <TableHead>মোবাইল</TableHead>
                  {isAdmin && <TableHead className="text-right">ডিউটি দিন</TableHead>}
                  </TableRow>
              </TableHeader>
              <TableBody>
                  {sortedUnassignedMembers.length > 0 ? (
                  sortedUnassignedMembers.map((member, index) => (
                      <TableRow key={member.id}>
                          <TableCell className="font-mono">{new Intl.NumberFormat('bn-BD').format(index + 1)}</TableCell>
                          <TableCell className="font-medium">{member.name}</TableCell>
                          <TableCell>{member.para || "N/A"}</TableCell>
                          <TableCell>{member.mobile || "-"}</TableCell>
                          {isAdmin && (
                            <TableCell className="text-right">
                                <Select onValueChange={(newDay) => {if(newDay) onChangeDuty(member.name, null, newDay)}}>
                                    <SelectTrigger className="h-9 text-xs w-full md:w-[150px]">
                                        <SelectValue placeholder="ডিউটিতে যোগ করুন"/>
                                    </SelectTrigger>
                                    <SelectContent>
                                        {rosterDays.map(d => (
                                            <SelectItem key={d} value={d}>{d}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </TableCell>
                          )}
                      </TableRow>
                  ))
                  ) : (
                  <TableRow>
                      <TableCell colSpan={isAdmin ? 5 : 4} className="text-center h-24 text-muted-foreground">
                      সকল সদস্যকে ডিউটি দেওয়া হয়েছে।
                      </TableCell>
                  </TableRow>
                  )}
              </TableBody>
          </Table>
        </div>

        {/* Hidden element for printing */}
        <div style={{ position: 'fixed', left: '-9999px', top: 0, zIndex:-1, opacity: 0, pointerEvents: 'none' }}>
            <div id="printable-unassigned">
                <PrintableRoster members={unassignedMembers} />
            </div>
        </div>

      </CardContent>
    </Card>
  );
}
