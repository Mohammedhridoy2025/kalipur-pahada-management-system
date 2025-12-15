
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

  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=${encodeURIComponent(
    `Name: ${member.name}\nID: ${member.id}\nPara: ${member.para}\nMobile: ${member.mobile}`
  )}`;

  return (
    <div className="font-body">
      <div
        ref={cardRef}
        className="w-[312px] h-[192px] bg-white rounded-md shadow-lg overflow-hidden border border-blue-800 relative flex flex-col"
      >
        <div className="bg-blue-800 text-white p-1.5">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="font-bold text-[10px]">গ্রাম প্রতিরক্ষা দল (VDP)</h2>
              <p className="text-[8px]">কালিপুর গ্রাম, হোমনা, কুমিল্লা</p>
            </div>
             <Image src="https://i.postimg.cc/JzgYr01K/kalipur-paharadar-LOGO.png" alt="লোগো" width={28} height={28} className="rounded-sm"/>
          </div>
        </div>
        
        <div className="p-1.5 bg-gray-50 relative flex-1 flex flex-col justify-between">
            <div className="absolute inset-0 flex items-center justify-center">
                <Image src="https://i.postimg.cc/JzgYr01K/kalipur-paharadar-LOGO.png" alt="Watermark" width={80} height={80} className="opacity-10" />
            </div>

          <div className="flex gap-2 relative">
            <div className="w-[64px] h-[78px] bg-gray-300 rounded-sm overflow-hidden shadow-md group/photo relative flex-shrink-0">
               <Image
                src={memberImage || "https://picsum.photos/seed/1/200/300"}
                alt={member.name}
                layout="fill"
                className="object-cover"
                data-ai-hint="person photo"
              />
              <div className="id-card-actions absolute inset-0 bg-black bg-opacity-50 flex flex-col items-center justify-center opacity-0 group-hover/photo:opacity-100 transition-opacity">
                <Button size="sm" variant="ghost" className="text-white hover:bg-white/20 h-5 text-[10px] px-1" onClick={() => fileInputRef.current?.click()}>
                    <Upload className="mr-1 h-2 w-2"/> ছবি
                </Button>
                {memberImage && (
                    <Button size="sm" variant="ghost" className="text-white hover:bg-white/20 h-5 text-[10px] px-1" onClick={() => setMemberImage(null)}>
                        <Trash2 className="mr-1 h-2 w-2"/> মুছুন
                    </Button>
                )}
              </div>
            </div>

            <div className="flex-1 pt-0.5">
              <h3 className="text-base font-bold text-blue-900 leading-tight">{member.name}</h3>
              <div className="inline-block bg-blue-800 text-white px-1.5 py-0 rounded-full my-0.5 text-[10px]">
                আইডি: {member.id}
              </div>
              <p className="text-gray-600 text-[9px] leading-snug">ঠিকানা: {member.para}, কালিপুর</p>
              {member.mobile && <p className="text-gray-600 text-[9px] leading-snug">মোবাইল: {member.mobile}</p>}
            </div>
          </div>
          
          <div className="flex justify-between items-end relative">
            <div>
              <h4 className="font-bold text-[9px] text-blue-900 flex items-center gap-1 mb-0.5">
                <Phone className="w-3 h-3"/>
                জরুরি যোগাযোগ
              </h4>
              <ul className="text-[8px] text-gray-700 space-y-0">
                {emergencyContacts.slice(0,2).map((contact) => (
                  <li key={contact.name} className="font-medium">
                    {contact.name} - {contact.mobile}
                  </li>
                ))}
              </ul>
            </div>
            <div className="w-[50px] h-[50px] p-0.5 bg-white border border-gray-300 rounded-sm">
              <Image src={qrCodeUrl} alt="QR Code" width={50} height={50} />
            </div>
          </div>
        </div>

        <div className="bg-blue-800 text-white text-center py-0.5 text-[7px] font-semibold">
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
