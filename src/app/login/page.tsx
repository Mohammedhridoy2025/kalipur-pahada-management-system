
'use client';

import { useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useRouter } from 'next/navigation';
import { signInWithEmailAndPassword, sendPasswordResetEmail } from 'firebase/auth';
import { useAuth } from '@/firebase/provider';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Loader2, LogIn } from 'lucide-react';
import Image from 'next/image';

const formSchema = z.object({
  email: z.string().email('অনুগ্রহ করে একটি সঠিক ইমেইল দিন'),
  password: z.string().min(1, 'পাসওয়ার্ড আবশ্যক'),
});

export default function LoginPage() {
  const auth = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();
  const [isResetPending, startResetTransition] = useTransition();


  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = (values: z.infer<typeof formSchema>) => {
    startTransition(async () => {
      if (!auth) {
        toast({
          title: 'ত্রুটি',
          description: 'ফায়ারবেস সিস্টেম সঠিকভাবে লোড হয়নি।',
          variant: 'destructive',
        });
        return;
      }
      try {
        await signInWithEmailAndPassword(auth, values.email, values.password);
        toast({
          title: 'সফল',
          description: 'আপনি সফলভাবে লগইন করেছেন।',
        });
        router.push('/');
      } catch (error: any) {
        console.error('Login failed:', error);
        let errorMessage = 'আপনার ইমেইল বা পাসওয়ার্ড সঠিক নয়।';
        if (error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
            errorMessage = 'আপনার দেওয়া ইমেইল বা পাসওয়ার্ড সঠিক নয়। অনুগ্রহ করে আবার চেষ্টা করুন।';
        }
        toast({
          title: 'লগইন ব্যর্থ হয়েছে',
          description: errorMessage,
          variant: 'destructive',
        });
      }
    });
  };

  const handlePasswordReset = () => {
    const email = form.getValues('email');
    if (!email) {
      form.setError('email', { type: 'manual', message: 'পাসওয়ার্ড রিসেট করার জন্য ইমেইল আবশ্যক।' });
      return;
    }
    if (!auth) {
      toast({ title: 'ত্রুটি', description: 'ফায়ারবেস সিস্টেম সঠিকভাবে লোড হয়নি।', variant: 'destructive' });
      return;
    }
    
    startResetTransition(async () => {
        try {
            await sendPasswordResetEmail(auth, email);
            toast({
                title: 'ইমেইল পাঠানো হয়েছে',
                description: `পাসওয়ার্ড রিসেট করার জন্য ${email} ঠিকানায় একটি লিঙ্ক পাঠানো হয়েছে।`,
            });
        } catch (error: any) {
            console.error('Password reset failed:', error);
             let errorMessage = 'পাসওয়ার্ড রিসেট ইমেইল পাঠানো যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।';
            if (error.code === 'auth/user-not-found') {
                errorMessage = 'এই ইমেইল দিয়ে কোনো অ্যাকাউন্ট খুঁজে পাওয়া যায়নি।';
            }
            toast({
                title: 'রিসেট ব্যর্থ হয়েছে',
                description: errorMessage,
                variant: 'destructive',
            });
        }
    });
  };

  return (
    <main className="min-h-screen bg-gray-50 flex items-center justify-center p-4 font-body">
      <Card className="w-full max-w-sm shadow-lg border">
        <CardHeader className="text-center">
            <div className="flex justify-center mb-4">
                <Image src="https://i.postimg.cc/zXm5W5XQ/Logo.png" alt="কালিপুর পাহারা লোগো" width={80} height={80} className="rounded-md shadow-md" unoptimized/>
            </div>
          <CardTitle className="text-2xl font-bold text-blue-900">অ্যাডমিন লগইন</CardTitle>
          <CardDescription>আপনার ইমেইল ও পাসওয়ার্ড দিয়ে লগইন করুন</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>ইমেইল</FormLabel>
                    <FormControl>
                      <Input placeholder="admin@example.com" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>পাসওয়ার্ড</FormLabel>
                    <FormControl>
                      <Input type="password" placeholder="••••••••" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" className="w-full" disabled={isPending || isResetPending}>
                {isPending ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <LogIn className="mr-2 h-4 w-4" />
                )}
                লগইন করুন
              </Button>
               <div className="text-center">
                <Button
                    type="button"
                    variant="link"
                    className="p-0 h-auto text-sm"
                    onClick={handlePasswordReset}
                    disabled={isPending || isResetPending}
                >
                    {isResetPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "পাসওয়ার্ড ভুলে গেছেন?"}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </main>
  );
}
