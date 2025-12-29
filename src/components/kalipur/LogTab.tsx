
"use client";

import React from 'react';
import type { Log } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea } from '@/components/ui/scroll-area';
import { History, FileText } from 'lucide-react';
import { format } from 'date-fns';
import { bn } from 'date-fns/locale';

type LogTabProps = {
  logs: Log[];
};

export function LogTab({ logs }: LogTabProps) {

  const sortedLogs = logs.sort((a, b) => {
    const dateA = a.timestamp?.toDate() || new Date(0);
    const dateB = b.timestamp?.toDate() || new Date(0);
    return dateB.getTime() - dateA.getTime();
  });

  return (
    <Card className="w-full flex flex-col h-full max-h-[85vh]">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-xl md:text-2xl">
          <History />
          অ্যাডমিন অ্যাকটিভিটি লগ
        </CardTitle>
      </CardHeader>
      <CardContent className="flex-1 flex flex-col">
        {sortedLogs.length === 0 ? (
          <div className="flex-1 flex items-center justify-center">
            <p className="text-lg text-gray-500">এখনো পর্যন্ত কোনো লগ রেকর্ড নেই।</p>
          </div>
        ) : (
          <ScrollArea className="flex-1 h-[60vh] border rounded-md">
            <Table>
              <TableHeader className="sticky top-0 bg-card z-10">
                <TableRow>
                  <TableHead className='w-[200px]'>তারিখ ও সময়</TableHead>
                  <TableHead>অ্যাডমিন</TableHead>
                  <TableHead>অ্যাকশন</TableHead>
                  <TableHead>বিস্তারিত</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedLogs.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell className="font-mono text-xs">
                        {log.timestamp ? format(log.timestamp.toDate(), "PPpp", { locale: bn }) : 'N/A'}
                    </TableCell>
                    <TableCell className="font-medium">{log.adminEmail}</TableCell>
                    <TableCell>{log.action}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{log.details}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
}
