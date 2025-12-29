
"use client";

import type { Member } from "@/lib/types";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { MemberIdCard } from "./MemberIdCard";

type MemberIdCardDialogProps = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  member: Member | null;
  isAdmin: boolean;
  onImageChange: (memberId: string, imageUrl: string | null) => void;
  memberImages: { [key: string]: string };
};

export function MemberIdCardDialog({
  isOpen,
  onOpenChange,
  member,
  isAdmin,
  onImageChange,
  memberImages
}: MemberIdCardDialogProps) {
  if (!member) return null;

  const initialImageUrl = memberImages[member.id] || null;

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-max p-8">
        <DialogHeader>
          <DialogTitle className="mb-4">সদস্যের আইডি কার্ড</DialogTitle>
          {isAdmin && (
            <DialogDescription>
              এখান থেকে সদস্যের ছবি পরিবর্তন ও আইডি কার্ড ডাউনলোড করা যাবে।
            </DialogDescription>
          )}
        </DialogHeader>
        <MemberIdCard 
          member={member} 
          onImageChange={onImageChange} 
          initialImageUrl={initialImageUrl}
          isAdmin={isAdmin}
        />
      </DialogContent>
    </Dialog>
  );
}
