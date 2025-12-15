
"use client";

import { useRef } from "react";
import type { Member } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Download, ShieldCheck, Phone } from "lucide-react";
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

  const handleDownload = async () => {
    if (!cardRef.current) return;
    const canvas = await html2canvas(cardRef.current, { scale: 3 });
    const imgData = canvas.toDataURL("image/png");
    
    // Create a new jsPDF instance with custom dimensions (ID card size)
    const pdf = new jsPDF({
      orientation: 'landscape',
      unit: 'px',
      format: [canvas.width, canvas.height] // Use canvas dimensions for the PDF page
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
        className="w-[550px] bg-white rounded-2xl shadow-2xl overflow-hidden border-4 border-blue-800"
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
            <div className="w-32 h-40 bg-gray-300 rounded-lg overflow-hidden shadow-md">
               <Image
                src="https://picsum.photos/seed/1/200/300"
                alt={member.name}
                width={128}
                height={160}
                className="object-cover w-full h-full"
                data-ai-hint="person photo"
              />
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

      <div className="mt-6 flex justify-center">
        <Button onClick={handleDownload}>
          <Download className="mr-2 h-4 w-4" />
          কার্ড ডাউনলোড করুন
        </Button>
      </div>
    </div>
  );
}
