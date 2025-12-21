"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import type { Member, DutyRoster } from "@/lib/types";
import { rosterDays } from "@/lib/data";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, Minus, Users, FilePenLine, Search, CaseSensitive, Trash2 } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { MemberIdCardDialog } from "@/components/kalipur/MemberIdCardDialog";
import { ScrollArea } from "@/components/ui/scroll-area";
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


const formSchema = z.object({
  name: z.string().min(1, "নাম আবশ্যক"),
  para: z.string().min(1, "পাড়া আবশ্যক"),
  mobile: z.string().optional(),
  assignDay: z.string().optional(),
});

type MembersListProps = {
  allMembers: Member[];
  dutyRoster: DutyRoster;
  onAddMember: (data: z.infer<typeof formSchema>) => void;
  onUpdateMember: (member: Member) => void;
  onChangeDuty: (memberName: string, oldDay: string | null, newDay: string) => void;
  onOpenEditDialog: (memberId: string) => void;
  onImageChange: (memberId: string, imageUrl: string | null) => void;
  onDeleteMember: (memberId: string, memberName: string) => void;
  memberImages: { [key: string]: string };
};

export function MembersList({
  allMembers,
  dutyRoster,
  onAddMember,
  onChangeDuty,
  onOpenEditDialog,
  onImageChange,
  onDeleteMember,
  memberImages,
}: MembersListProps) {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedMemberForIdCard, setSelectedMemberForIdCard] = useState<Member | null>(null);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { name: "", para: "", mobile: "", assignDay: "none" },
  });

  const getMemberDutyDay = (memberName: string) => {
    for (const day of rosterDays) {
      if (dutyRoster[day] && dutyRoster[day].includes(memberName)) {
        return day;
      }
    }
    return null;
  };

  const filteredMembers = allMembers.filter((member) => {
    const query = searchQuery.toLowerCase();
    return (
      member.name.toLowerCase().includes(query) ||
      member.para.toLowerCase().includes(query) ||
      (member.mobile && member.mobile.includes(query))
    );
  });

  const onSubmit = (values: z.infer<typeof formSchema>) => {
    onAddMember(values);
    form.reset();
    setIsFormOpen(false);
  };
  
  return (
    <>
    <Card className="flex-1 min-w-[300px] md:min-w-[450px] flex flex-col h-full max-h-[85vh]">
      <CardHeader>
        <div className="flex justify-between items-center gap-4 flex-wrap">
           <CardTitle className="flex items-center gap-2 text-xl md:text-2xl">
            <Users className="w-6 h-6"/>
            সকল সদস্য ({allMembers.length} জন)
           </CardTitle>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 flex-1 pb-4">
        <Collapsible open={isFormOpen} onOpenChange={setIsFormOpen} className="w-full space-y-4">
            <div className="flex gap-2 items-center">
                <div className="relative w-full">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder="নাম, পাড়া বা মোবাইল দিয়ে খুঁজুন..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-10"
                    />
                </div>
                <CollapsibleTrigger asChild>
                    <Button variant="secondary" size="icon" className="shrink-0">
                        {isFormOpen ? <Minus /> : <Plus />}
                        <span className="sr-only">Toggle form</span>
                    </Button>
                </CollapsibleTrigger>
            </div>
        
            <CollapsibleContent>
                <div className="p-4 border rounded-lg bg-muted/50">
                    <h3 className="font-semibold mb-4 text-center">নতুন সদস্য যোগ করুন</h3>
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                            <FormField control={form.control} name="name" render={({ field }) => (
                                <FormItem><FormLabel>নাম</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                            )}/>
                            <FormField control={form.control} name="para" render={({ field }) => (
                                <FormItem><FormLabel>পাড়া</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                            )}/>
                            <FormField control={form.control} name="mobile" render={({ field }) => (
                                <FormItem><FormLabel>মোবাইল (ঐচ্ছিক)</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                            )}/>
                            <FormField control={form.control} name="assignDay" render={({ field }) => (
                                <FormItem><FormLabel>ডিউটি (ঐচ্ছিক)</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                        <FormControl><SelectTrigger><SelectValue placeholder="কোনো বারে যোগ করবেন না" /></SelectTrigger></FormControl>
                                        <SelectContent>
                                            <SelectItem value="none">কোনো বারে যোগ করবেন না</SelectItem>
                                            {rosterDays.map(day => <SelectItem key={day} value={day}>{day}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                <FormMessage /></FormItem>
                            )}/>
                            <Button type="submit" className="w-full">সদস্য যোগ করুন</Button>
                        </form>
                    </Form>
                </div>
            </CollapsibleContent>
        </Collapsible>

        <div className="border rounded-lg flex-1 relative">
            <ScrollArea className="absolute inset-0">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead className="w-[50px]">নং</TableHead>
                            <TableHead>নাম</TableHead>
                            <TableHead>ডিউটি</TableHead>
                            <TableHead className="text-right">অ্যাকশন</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {filteredMembers.length > 0 ? (
                            filteredMembers.map((member, index) => {
                                const dutyDay = getMemberDutyDay(member.name);
                                return (
                                    <TableRow key={member.id}>
                                        <TableCell>{index + 1}</TableCell>
                                        <TableCell>
                                            <div className="font-medium">{member.name}</div>
                                            <div className="text-sm text-muted-foreground">{member.para}</div>
                                            <div className="text-sm text-muted-foreground">{member.mobile || ''}</div>
                                        </TableCell>
                                        <TableCell>
                                            {dutyDay ? (
                                                <span className="font-semibold text-primary">{dutyDay}</span>
                                            ) : (
                                                <span className="text-destructive">ফাঁকা</span>
                                            )}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <div className="flex flex-col items-end gap-2">
                                                <div className="flex items-center gap-2">
                                                  <Button variant="outline" size="sm" onClick={() => setSelectedMemberForIdCard(member)}>
                                                    <CaseSensitive className="mr-2 h-4 w-4"/> কার্ড
                                                  </Button>
                                                  <Button variant="outline" size="sm" onClick={() => onOpenEditDialog(member.id)}>
                                                      <FilePenLine className="mr-2 h-4 w-4"/> এডিট
                                                  </Button>
                                                  <AlertDialog>
                                                    <AlertDialogTrigger asChild>
                                                      <Button variant="destructive" size="sm">
                                                          <Trash2 className="mr-2 h-4 w-4"/> মুছুন
                                                      </Button>
                                                    </AlertDialogTrigger>
                                                    <AlertDialogContent>
                                                      <AlertDialogHeader>
                                                        <AlertDialogTitle>আপনি কি নিশ্চিত?</AlertDialogTitle>
                                                        <AlertDialogDescription>
                                                        এই কাজটি ফিরিয়ে আনা যাবে না। এটি স্থায়ীভাবে সদস্য "{member.name}" এবং তাদের সমস্ত ডেটা মুছে ফেলবে।
                                                        </AlertDialogDescription>
                                                      </AlertDialogHeader>
                                                      <AlertDialogFooter>
                                                        <AlertDialogCancel>বাতিল করুন</AlertDialogCancel>
                                                        <AlertDialogAction onClick={() => onDeleteMember(member.id, member.name)}>
                                                          হ্যাঁ, মুছুন
                                                        </AlertDialogAction>
                                                      </AlertDialogFooter>
                                                    </AlertDialogContent>
                                                  </AlertDialog>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <Select onValueChange={(newDay) => { if(newDay) onChangeDuty(member.name, dutyDay, newDay)}}>
                                                        <SelectTrigger className="h-8 text-xs w-[130px]">
                                                            <SelectValue placeholder="ডিউটি পরিবর্তন"/>
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            {rosterDays.filter(d => d !== dutyDay).map(day => (
                                                                <SelectItem key={day} value={day}>{day}</SelectItem>
                                                            ))}
                                                            {dutyDay && <SelectItem value="remove">ডিউটি সরান</SelectItem>}
                                                        </SelectContent>
                                                    </Select>
                                                </div>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                );
                            })
                        ) : (
                            <TableRow>
                                <TableCell colSpan={4} className="text-center h-24">
                                    {searchQuery ? "কোনো সদস্য খুঁজে পাওয়া যায়নি।" : "কোনো সদস্য যোগ করা হয়নি।"}
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </ScrollArea>
        </div>
      </CardContent>
    </Card>
     {selectedMemberForIdCard && (
        <MemberIdCardDialog
          member={selectedMemberForIdCard}
          isOpen={!!selectedMemberForIdCard}
          onOpenChange={(isOpen) => {
            if (!isOpen) {
              setSelectedMemberForIdCard(null);
            }
          }}
          onImageChange={onImageChange}
          memberImages={memberImages}
        />
      )}
    </>
  );
}
