"use client";

import type { Member } from "@/lib/types";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { MemberIdCard } from "./MemberIdCard";

type MemberIdCardDialogProps = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  member: Member | null;
};

export function MemberIdCardDialog({
  isOpen,
  onOpenChange,
  member,
}: MemberIdCardDialogProps) {
  if (!member) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-max p-8">
        <DialogHeader>
          <DialogTitle className="mb-4">সদস্যের আইডি কার্ড</DialogTitle>
        </DialogHeader>
        <MemberIdCard member={member} />
      </DialogContent>
    </Dialog>
  );
}
