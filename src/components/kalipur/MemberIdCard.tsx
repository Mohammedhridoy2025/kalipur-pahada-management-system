
"use client";

import { useRef, useState } from "react";
import type { Member } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Download, ShieldCheck, Phone, Upload, Trash2 } from "lucide-react";
import Image from "next/image";
import html2canvas from "html2canvas";

const emergencyContacts = [
  { name: "কাউছার", mobile: "01874227906" },
  { name: "সাইদ", mobile: "01831385524" },
  { name: "সাব্বির", mobile: "01830450327" },
  { name: "সাইফুদ্দিন", mobile: "01814296777" },
];

// 3.25 inches * 96 DPI = 312px
// 2 inches * 96 DPI = 192px
// To maintain aspect ratio and have good quality, we can use a multiple of this.
// Let's use width = 468px (1.5 * 312)
// Height will be 288px (1.5 * 192)

export function MemberIdCard({ member }: { member: Member }) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [memberImage, setMemberImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setMemberImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDownload = async () => {
    const cardElement = cardRef.current;
    if (!cardElement) return;

    const buttons = cardElement.querySelector('.id-card-actions');
    if (buttons) (buttons as HTMLElement).style.display = 'none';

    const canvas = await html2canvas(cardElement, { scale: 3, useCORS: true });
    
    if (buttons) (buttons as HTMLElement).style.display = 'flex';

    const imgData = canvas.toDataURL("image/png");
    
    const link = document.createElement('a');
    link.href = imgData;
    link.download = `ID-Card-${member.name}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=80x80&data=${encodeURIComponent(
    `Name: ${member.name}\nID: ${member.id}\nPara: ${member.para}\nMobile: ${member.mobile}`
  )}`;

  return (
    <div className="font-body">
      <div
        ref={cardRef}
        className="w-[468px] h-[288px] bg-white rounded-lg shadow-2xl overflow-hidden border-2 border-blue-800 relative flex flex-col"
      >
        <div className="bg-blue-800 text-white p-2">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="font-bold text-base">সিকিউরিটি সার্ভিস</h2>
              <p className="text-xs">পাহাড়াদারদের আইডি কার্ড</p>
            </div>
            <ShieldCheck className="w-8 h-8" />
          </div>
        </div>
        
        <div className="p-3 bg-gray-50 relative flex-1 flex flex-col justify-between">
          <div className="absolute inset-0 flex items-center justify-center">
            <ShieldCheck className="w-32 h-32 text-gray-200 opacity-50" />
          </div>

          <div className="flex gap-4 relative">
            <div className="w-24 h-28 bg-gray-300 rounded-md overflow-hidden shadow-md group/photo relative">
               <Image
                src={memberImage || "https://picsum.photos/seed/1/200/300"}
                alt={member.name}
                width={96}
                height={112}
                className="object-cover w-full h-full"
                data-ai-hint="person photo"
              />
              <div className="id-card-actions absolute inset-0 bg-black bg-opacity-50 flex flex-col items-center justify-center opacity-0 group-hover/photo:opacity-100 transition-opacity">
                <Button size="sm" variant="ghost" className="text-white hover:bg-white/20 h-7 text-xs px-2" onClick={() => fileInputRef.current?.click()}>
                    <Upload className="mr-1 h-3 w-3"/> ছবি
                </Button>
                {memberImage && (
                    <Button size="sm" variant="ghost" className="text-white hover:bg-white/20 h-7 text-xs px-2" onClick={() => setMemberImage(null)}>
                        <Trash2 className="mr-1 h-3 w-3"/> মুছুন
                    </Button>
                )}
              </div>
            </div>

            <div className="flex-1 pt-1">
              <h3 className="text-xl font-bold text-blue-900">{member.name}</h3>
              <div className="inline-block bg-blue-800 text-white px-2 py-0.5 rounded-full my-1 text-sm">
                আইডি: {member.id}
              </div>
              <p className="text-gray-600 mt-1 text-xs">ঠিকানা: {member.para}, কালিপুর, হোমনা, কুমিল্লা</p>
            </div>
          </div>
          
          <div className="flex justify-between items-end relative">
            <div>
              <h4 className="font-bold text-sm text-blue-900 flex items-center gap-1 mb-1">
                <Phone className="w-4 h-4"/>
                জরুরি যোগাযোগ
              </h4>
              <ul className="text-[10px] text-gray-700 space-y-0.5">
                {emergencyContacts.slice(0,2).map((contact) => (
                  <li key={contact.name} className="font-medium">
                    {contact.name} - {contact.mobile}
                  </li>
                ))}
              </ul>
            </div>
            <div className="w-20 h-20 p-0.5 bg-white border border-gray-300 rounded-sm">
              <Image src={qrCodeUrl} alt="QR Code" width={80} height={80} />
            </div>
          </div>
        </div>

        <div className="bg-blue-800 text-white text-center py-1 text-[10px]">
            আর্থিক সহযোগিতায় কালিপুর গ্রামের প্রবাসী
        </div>
      </div>

      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleImageUpload} 
        className="hidden" 
        accept="image/*"
      />

      <div className="mt-6 flex justify-center">
        <Button onClick={handleDownload}>
          <Download className="mr-2 h-4 w-4" />
          কার্ড ডাউনলোড করুন (PNG)
        </Button>
      </div>
    </div>
  );
}

    