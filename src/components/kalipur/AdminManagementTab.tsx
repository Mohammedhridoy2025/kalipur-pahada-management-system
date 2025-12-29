
"use client";

import React, { useState, useTransition } from 'react';
import type { AdminUser } from "@/lib/types";
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { createAdminUser, deleteAdminUser, logSuperAdminAction } from '@/app/actions';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Plus, Minus, Trash2, ShieldCheck, Loader2 } from 'lucide-react';
import type { User } from 'firebase/auth';

const formSchema = z.object({
  name: z.string().min(1, "নাম আবশ্যক"),
  email: z.string().email("সঠিক ইমেইল দিন"),
  password: z.string().min(6, "পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে"),
});

type AdminManagementTabProps = {
  admins: AdminUser[];
  currentUser: User | null;
};

export function AdminManagementTab({ admins, currentUser }: AdminManagementTabProps) {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const { toast } = useToast();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { name: "", email: "", password: "" },
  });

  const onSubmit = (values: z.infer<typeof formSchema>) => {
    startTransition(async () => {
      const result = await createAdminUser(values);
      if (result.success) {
        await logSuperAdminAction(currentUser?.email || null, 'নতুন অ্যাডমিন যোগ', `নতুন অ্যাডমিন "${values.name}" (${values.email}) যোগ করা হয়েছে।`);
        toast({ title: "সফল", description: "নতুন অ্যাডমিন সফলভাবে যোগ করা হয়েছে।" });
        form.reset();
        setIsFormOpen(false);
      } else {
        toast({ title: "ত্রুটি", description: result.error, variant: "destructive" });
      }
    });
  };

  const handleDeleteAdmin = (admin: AdminUser) => {
    startTransition(async () => {
      if (!admin.uid) {
        toast({ title: "ত্রুটি", description: "অ্যাডমিনের আইডি পাওয়া যায়নি।", variant: "destructive" });
        return;
      }
      const result = await deleteAdminUser(admin.uid);
      if (result.success) {
        await logSuperAdminAction(currentUser?.email || null, 'অ্যাডমিন মুছে ফেলা', `অ্যাডমিন "${admin.displayName || admin.email}" কে সিস্টেম থেকে মুছে ফেলা হয়েছে।`);
        toast({ title: "সফল", description: `অ্যাডমিন ${admin.displayName || admin.email} কে মুছে ফেলা হয়েছে।` });
      } else {
        toast({ title: "ত্রুটি", description: result.error, variant: "destructive" });
      }
    });
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-xl md:text-2xl">
          <ShieldCheck />
          অ্যাডমিন ম্যানেজমেন্ট
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <Collapsible open={isFormOpen} onOpenChange={setIsFormOpen}>
          <CollapsibleTrigger asChild>
            <Button variant="outline">
              {isFormOpen ? <Minus className="mr-2" /> : <Plus className="mr-2" />}
              নতুন অ্যাডমিন যোগ করুন
            </Button>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <div className="p-4 mt-4 border rounded-lg bg-muted/50">
              <h3 className="font-semibold mb-4 text-center">নতুন অ্যাডমিনের তথ্য দিন</h3>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField control={form.control} name="name" render={({ field }) => (
                    <FormItem><FormLabel>নাম</FormLabel><FormControl><Input placeholder="অ্যাডমিনের নাম" {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name="email" render={({ field }) => (
                    <FormItem><FormLabel>ইমেইল</FormLabel><FormControl><Input placeholder="admin@example.com" {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name="password" render={({ field }) => (
                    <FormItem><FormLabel>পাসওয়ার্ড</FormLabel><FormControl><Input type="password" placeholder="••••••••" {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <Button type="submit" className="w-full" disabled={isPending}>
                    {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    অ্যাডমিন তৈরি করুন
                  </Button>
                </form>
              </Form>
            </div>
          </CollapsibleContent>
        </Collapsible>
        <div className="border rounded-md">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>নাম</TableHead>
                <TableHead>ইমেইল</TableHead>
                <TableHead>রোল</TableHead>
                <TableHead className="text-right">অ্যাকশন</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {admins.map((admin) => (
                <TableRow key={admin.uid}>
                  <TableCell className="font-medium">{admin.displayName || admin.name || "N/A"}</TableCell>
                  <TableCell>{admin.email}</TableCell>
                  <TableCell>
                    {admin.isSuperAdmin || admin.email === 'kawsirkobir@gmail.com' ? (
                      <span className="font-bold text-green-600">সুপার অ্যাডমিন</span>
                    ) : (
                      <span className="text-blue-600">অ্যাডমিন</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    {/* A super admin cannot delete themselves or other super admins */}
                    {!(admin.isSuperAdmin || admin.email === 'kawsirkobir@gmail.com') && currentUser?.uid !== admin.uid && (
                       <AlertDialog>
                        <AlertDialogTrigger asChild>
                           <Button variant="destructive" size="sm" disabled={isPending}>
                                <Trash2 className="mr-2 h-4 w-4" />
                                মুছুন
                           </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>আপনি কি নিশ্চিত?</AlertDialogTitle>
                            <AlertDialogDescription>
                              আপনি কি সত্যিই অ্যাডমিন "{admin.displayName || admin.email}"-কে মুছে ফেলতে চান? এই কাজটি ফিরিয়ে আনা যাবে না।
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>বাতিল</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleDeleteAdmin(admin)} disabled={isPending}>
                                {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "হ্যাঁ, মুছুন"}
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
