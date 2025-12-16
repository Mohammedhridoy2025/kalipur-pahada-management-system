"use client";

import { useRef, useState } from "react";
import type { Member } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Download, Upload, Trash2, Phone } from "lucide-react";
import Image from "next/image";
import html2canvas from "html2canvas";

const emergencyContacts = [
  { name: "কাউছার", mobile: "01874227906" },
  { name: "সাইদ", mobile: "01831385524" },
];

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

    // Hide buttons for screenshot
    const buttons = cardElement.querySelector('.id-card-actions');
    if (buttons) (buttons as HTMLElement).style.display = 'none';

    const canvas = await html2canvas(cardElement, { scale: 3, useCORS: true });
    
    // Show buttons again
    if (buttons) (buttons as HTMLElement).style.display = 'flex';

    const imgData = canvas.toDataURL("image/png");
    
    const link = document.createElement('a');
    link.href = imgData;
    link.download = `ID-Card-${member.name}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=${encodeURIComponent(
    `Name: ${member.name}\nID: ${member.id}\nPara: ${member.para}\nMobile: ${member.mobile}`
  )}`;

  return (
    <div className="font-body">
      <div
        ref={cardRef}
        className="w-[312px] h-[192px] bg-white rounded-lg shadow-lg overflow-hidden border-2 border-blue-900 relative flex flex-col font-body"
      >
        {/* Watermark */}
        <div className="absolute inset-0 flex items-center justify-center">
            <Image src="https://i.postimg.cc/JzgYr01K/kalipur-paharadar-LOGO.png" alt="Watermark" width={80} height={80} className="opacity-10" />
        </div>

        {/* Header */}
        <div className="bg-blue-900 text-white p-2 flex justify-between items-center z-10">
            <div>
                <h2 className="font-bold text-sm">গ্রাম প্রতিরক্ষা দল (VDP)</h2>
                <p className="text-xs">কালিপুর গ্রাম, হোমনা, কুমিল্লা</p>
            </div>
            <div className="w-8 h-8 bg-white rounded-md p-0.5">
                <Image src="https://i.postimg.cc/JzgYr01K/kalipur-paharadar-LOGO.png" alt="লোগো" width={28} height={28} />
            </div>
        </div>
        
        {/* Main Content */}
        <div className="flex-1 px-3 py-2 flex gap-3 relative z-10">
            {/* Photo */}
            <div className="w-20 h-24 bg-gray-200 rounded-md overflow-hidden shadow-md group/photo relative flex-shrink-0 border-2 border-white">
               <Image
                src={memberImage || "https://picsum.photos/seed/1/200/300"}
                alt={member.name}
                layout="fill"
                className="object-cover"
                data-ai-hint="person photo"
              />
              <div className="id-card-actions absolute inset-0 bg-black bg-opacity-50 flex flex-col items-center justify-center opacity-0 group-hover/photo:opacity-100 transition-opacity">
                <Button size="sm" variant="ghost" className="text-white hover:bg-white/20 h-6 text-xs px-2" onClick={() => fileInputRef.current?.click()}>
                    <Upload className="mr-1 h-3 w-3"/> ছবি
                </Button>
                {memberImage && (
                    <Button size="sm" variant="ghost" className="text-white hover:bg-white/20 h-6 text-xs px-2" onClick={() => setMemberImage(null)}>
                        <Trash2 className="mr-1 h-3 w-3"/> মুছুন
                    </Button>
                )}
              </div>
            </div>

            {/* Info */}
            <div className="flex-1 flex flex-col justify-center">
                <h3 className="text-lg font-bold text-blue-900 leading-tight">{member.name}</h3>
                <div className="inline-block bg-blue-900 text-white px-2 py-0 my-1 text-xs self-start rounded-full">
                    আইডি: {member.id}
                </div>
                <p className="text-gray-700 text-xs leading-snug">ঠিকানা: {member.para}, কালিপুর</p>
                {member.mobile && <p className="text-gray-700 text-xs leading-snug">মোবাইল: {member.mobile}</p>}
            </div>
        </div>

        {/* Bottom Section */}
        <div className="px-3 pb-1 flex justify-between items-end relative z-10 -mt-2">
            <div>
                <h4 className="font-bold text-xs text-blue-900 flex items-center gap-1">
                    <Phone className="w-3 h-3"/>
                    জরুরি যোগাযোগ
                </h4>
                <ul className="text-[10px] text-gray-800 space-y-0 mt-0.5">
                    {emergencyContacts.map((contact) => (
                    <li key={contact.name} className="font-semibold leading-tight">
                        {contact.name} - {contact.mobile}
                    </li>
                    ))}
                </ul>
            </div>
            <div className="w-14 h-14 p-0.5 bg-white border border-gray-300 rounded-md">
                <Image src={qrCodeUrl} alt="QR Code" width={56} height={56} />
            </div>
        </div>
        
        {/* Footer */}
        <div className="bg-blue-900 text-white text-center py-0.5 text-[8px] font-semibold z-10">
            আর্থিক সহযোগিতায়: কালিপুর গ্রামের প্রবাসীগন
        </div>
      </div>

      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleImageUpload} 
        className="hidden" 
        accept="image/*"
      />

      <div className="mt-4 flex justify-center">
        <Button onClick={handleDownload}>
          <Download className="mr-2 h-4 w-4" />
          কার্ড ডাউনলোড করুন (PNG)
        </Button>
      </div>
    </div>
  );
}
