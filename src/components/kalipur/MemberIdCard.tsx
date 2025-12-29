
"use client";

import { useRef, useState, useEffect } from "react";
import type { Member } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Download, Upload, Trash2, Phone, Loader2 } from "lucide-react";
import Image from "next/image";
import html2canvas from "html2canvas";
import { useToast } from "@/hooks/use-toast";

const emergencyContacts = [
  { name: "কাউছার", mobile: "01874227906" },
  { name: "সাইদ", mobile: "01831385524" },
  { name: "সাব্বির", mobile: "01830450327" },
  { name: "সাইফুদ্দিন", mobile: "01814296777" },
];

export function MemberIdCard({
  member,
  onImageChange,
  initialImageUrl,
  isAdmin,
}: {
  member: Member;
  onImageChange: (memberId: string, imageUrl: string | null) => void;
  initialImageUrl: string | null;
  isAdmin: boolean;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [memberImage, setMemberImage] = useState<string | null>(initialImageUrl);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const [baseUrl, setBaseUrl] = useState("");

  useEffect(() => {
    setMemberImage(initialImageUrl);
  }, [initialImageUrl]);

  useEffect(() => {
    // This ensures window is defined, as it's only available on the client
    if (typeof window !== "undefined") {
      setBaseUrl(window.location.origin);
    }
  }, []);

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    if (!isAdmin) return;
    const file = event.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const apiKey = process.env.NEXT_PUBLIC_IMGBB_API_KEY;
    if (!apiKey) {
      toast({
        title: "API কী সেট করা নেই",
        description: "ছবি আপলোড করার জন্য ImgBB API কী প্রয়োজন।",
        variant: "destructive",
      });
      setIsUploading(false);
      return;
    }
    
    const formData = new FormData();
    formData.append("image", file);

    try {
      const response = await fetch(`https://api.imgbb.com/1/upload?key=${apiKey}`, {
        method: "POST",
        body: formData,
      });

      const result = await response.json();

      if (result.success) {
        const newImageUrl = result.data.url;
        setMemberImage(newImageUrl);
        onImageChange(member.id, newImageUrl);
        toast({ title: "সফল", description: "ছবি আপলোড হয়েছে।" });
      } else {
        throw new Error(result.error?.message || "সার্ভার থেকে একটি ত্রুটি এসেছে");
      }
    } catch (error) {
      console.error("Image upload failed:", error);
      toast({
        title: "ছবি আপলোড করা যায়নি",
        description: "একটি সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।",
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemoveImage = () => {
    if (!isAdmin) return;
    setMemberImage(null);
    onImageChange(member.id, null);
    if(fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    toast({ title: "সফল", description: "ছবি মুছে ফেলা হয়েছে।" });
  };

  const handleDownload = async () => {
    const cardElement = cardRef.current;
    if (!cardElement) return;

    const buttons = cardElement.querySelector(".id-card-actions");
    if (buttons) (buttons as HTMLElement).style.display = "none";

    const canvas = await html2canvas(cardElement, {
      scale: 4,
      useCORS: true,
      backgroundColor: null,
    });

    if (buttons) (buttons as HTMLElement).style.display = "flex";

    const imgData = canvas.toDataURL("image/png");

    const link = document.createElement("a");
    link.href = imgData;
    link.download = `ID-Card-${member.name}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const memberProfileUrl = baseUrl ? `${baseUrl}/members/${member.id}` : '';
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=${encodeURIComponent(memberProfileUrl)}`;


  return (
    <div className="font-body">
      <div
        ref={cardRef}
        className="bg-white rounded-lg shadow-lg overflow-hidden border-2 border-blue-900 relative flex flex-col font-body"
        style={{ width: '3.25in', height: '2in' }}
      >
        {/* Watermark */}
        <div className="absolute inset-0 flex items-center justify-center">
          <Image
            src="https://i.postimg.cc/zXm5W5XQ/Logo.png"
            alt="Watermark"
            width={80}
            height={80}
            className="opacity-10"
            unoptimized
          />
        </div>

        {/* Header */}
        <div className="bg-blue-900 text-white p-2 flex justify-between items-center z-10 flex-shrink-0">
          <div>
            <h2 className="font-bold text-sm">গ্রাম প্রতিরক্ষা দল (VDP)</h2>
            <p className="text-xs">কালিপুর গ্রাম, হোমনা, কুমিল্লা</p>
          </div>
          <div className="w-8 h-8 bg-white rounded-md p-0.5">
            <Image
              src="https://i.postimg.cc/zXm5W5XQ/Logo.png"
              alt="লোগো"
              width={28}
              height={28}
              unoptimized
            />
          </div>
        </div>

        {/* Main Content */}
        <div className="px-3 py-1 flex-grow flex flex-col relative z-10">
          <div className="flex gap-3 flex-shrink-0">
              <div className="w-20 h-[80px] mt-1 bg-gray-200 rounded-md overflow-hidden shadow-md group/photo relative flex-shrink-0 border-2 border-white">
                  <Image
                  src={memberImage || "https://i.postimg.cc/7Ycf2W4q/default-avatar.png"}
                  alt={member.name}
                  fill
                  className="object-cover object-top"
                  data-ai-hint="person photo"
                  unoptimized
                  />
                  {isAdmin && (
                    <div className="id-card-actions absolute inset-0 bg-black bg-opacity-50 flex flex-col items-center justify-center opacity-0 group-hover/photo:opacity-100 transition-opacity">
                    <Button
                        size="sm"
                        variant="ghost"
                        className="text-white hover:bg-white/20 h-6 text-xs px-2"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isUploading}
                    >
                        {isUploading ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                        <>
                            <Upload className="mr-1 h-3 w-3" /> ছবি
                        </>
                        )}
                    </Button>
                    {memberImage && (
                        <Button
                        size="sm"
                        variant="ghost"
                        className="text-white hover:bg-white/20 h-6 text-xs px-2"
                        onClick={handleRemoveImage}
                        disabled={isUploading}
                        >
                        <Trash2 className="mr-1 h-3 w-3" /> মুছুন
                        </Button>
                    )}
                    </div>
                  )}
              </div>

              <div className="flex-1 flex flex-col justify-start pt-2">
                  <h3 className="text-base font-bold text-blue-900 leading-tight">
                  {member.name}
                  </h3>
                  <div className="inline-block bg-blue-900 text-white px-2 py-0 my-0.5 text-xs self-start rounded-full">
                  আইডি: {member.id}
                  </div>
                  <p className="text-gray-700 text-xs leading-snug">
                  ঠিকানা: {member.para}, কালিপুর
                  </p>
                  {member.mobile && (
                  <p className="text-gray-700 text-xs leading-snug">
                      মোবাইল: {member.mobile}
                  </p>
                  )}
              </div>
          </div>
          
          {/* Footer Area within Main Content */}
          <div className="mt-auto pb-1 flex justify-between items-end">
              <div>
                <h4 className="font-bold text-[10px] text-blue-900 flex items-center gap-1">
                  <Phone className="w-3 h-3" />
                  জরুরি যোগাযোগ
                </h4>
                <ul className="grid grid-cols-2 gap-x-2 text-[9px] text-gray-800 mt-0.5">
                  {emergencyContacts.map((contact) => (
                    <li key={contact.name} className="font-semibold leading-tight whitespace-nowrap">
                      {contact.name}-{contact.mobile}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="w-12 h-12 p-0.5 bg-white border border-gray-300 rounded-md self-end flex-shrink-0">
                {memberProfileUrl && <Image src={qrCodeUrl} alt="QR Code" width={44} height={44} className="w-full h-full" unoptimized />}
              </div>
          </div>
        </div>
        
        {/* Blue Bottom Banner */}
        <div className="bg-blue-900 text-white text-center py-0.5 text-[8px] font-semibold z-10 flex-shrink-0">
          আর্থিক সহযোগিতায়: কালিপুর গ্রামের প্রবাসীগন
        </div>
      </div>

      <input
        type="file"
        ref={fileInputRef}
        onChange={handleImageUpload}
        className="hidden"
        accept="image/*"
        disabled={isUploading || !isAdmin}
      />

      <div className="mt-4 flex justify-center">
        <Button onClick={handleDownload} disabled={isUploading}>
          <Download className="mr-2 h-4 w-4" />
          কার্ড ডাউনলোড করুন (PNG)
        </Button>
      </div>
    </div>
  );
}
