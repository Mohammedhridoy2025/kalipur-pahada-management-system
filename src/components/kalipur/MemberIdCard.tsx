
"use client";

import { useRef, useState } from "react";
import type { Member } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Download, ShieldCheck, Phone, Upload, Trash2 } from "lucide-react";
import Image from "next/image";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";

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

    // Temporarily hide the buttons before taking the screenshot
    const buttons = cardElement.querySelector('.id-card-actions');
    if (buttons) (buttons as HTMLElement).style.display = 'none';

    const canvas = await html2canvas(cardElement, { scale: 3, useCORS: true });
    
    // Show the buttons again
    if (buttons) (buttons as HTMLElement).style.display = 'flex';

    const imgData = canvas.toDataURL("image/png");
    
    const pdf = new jsPDF({
      orientation: 'landscape',
      unit: 'px',
      format: [canvas.width, canvas.height]
    });
  
    pdf.addImage(imgData, 'PNG', 0, 0, canvas.width, canvas.height);
    pdf.save(`ID-Card-${member.name}.pdf`);
  };

  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=${encodeURIComponent(
    `Name: ${member.name}\nID: ${member.id}\nPara: ${member.para}\nMobile: ${member.mobile}`
  )}`;

  return (
    <div className="font-body">
      <div
        ref={cardRef}
        className="w-[550px] bg-white rounded-2xl shadow-2xl overflow-hidden border-4 border-blue-800 relative"
      >
        <div className="bg-blue-800 text-white p-4">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="font-bold text-xl">সিকিউরিটি সার্ভিস</h2>
              <p className="text-sm">পাহাড়াদারদের আইডি কার্ড</p>
            </div>
            <ShieldCheck className="w-10 h-10" />
          </div>
        </div>
        
        <div className="p-5 bg-gray-50 relative">
          <div className="absolute inset-0 flex items-center justify-center">
            <ShieldCheck className="w-48 h-48 text-gray-200 opacity-50" />
          </div>

          <div className="flex gap-5 relative">
            <div className="w-32 h-40 bg-gray-300 rounded-lg overflow-hidden shadow-md group/photo relative">
               <Image
                src={memberImage || "https://picsum.photos/seed/1/200/300"}
                alt={member.name}
                width={128}
                height={160}
                className="object-cover w-full h-full"
                data-ai-hint="person photo"
              />
              <div className="id-card-actions absolute inset-0 bg-black bg-opacity-50 flex flex-col items-center justify-center opacity-0 group-hover/photo:opacity-100 transition-opacity">
                <Button size="sm" variant="ghost" className="text-white hover:bg-white/20" onClick={() => fileInputRef.current?.click()}>
                    <Upload className="mr-2 h-4 w-4"/> ছবি দিন
                </Button>
                {memberImage && (
                    <Button size="sm" variant="ghost" className="text-white hover:bg-white/20" onClick={() => setMemberImage(null)}>
                        <Trash2 className="mr-2 h-4 w-4"/> মুছুন
                    </Button>
                )}
              </div>
            </div>

            <div className="flex-1">
              <h3 className="text-3xl font-bold text-blue-900">{member.name}</h3>
              <div className="inline-block bg-blue-800 text-white px-4 py-1 rounded-full my-2 text-lg">
                আইডি: {member.id}
              </div>
              <p className="text-gray-600 mt-2">ঠিকানা: {member.para}, কালিপুর, হোমনা, কুমিল্লা</p>
            </div>
          </div>
          
          <div className="mt-6 flex justify-between items-end relative">
            <div>
              <h4 className="font-bold text-lg text-blue-900 flex items-center gap-2 mb-2">
                <Phone className="w-5 h-5"/>
                জরুরি যোগাযোগ
              </h4>
              <ul className="text-sm text-gray-700 space-y-1">
                {emergencyContacts.map((contact) => (
                  <li key={contact.name} className="font-medium">
                    {contact.name} - {contact.mobile}
                  </li>
                ))}
              </ul>
            </div>
            <div className="w-24 h-24 p-1 bg-white border-2 border-gray-300 rounded-md">
              <Image src={qrCodeUrl} alt="QR Code" width={100} height={100} />
            </div>
          </div>
        </div>

        <div className="bg-blue-800 text-white text-center p-2 text-sm">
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
          কার্ড ডাউনলোড করুন
        </Button>
      </div>
    </div>
  );
}
