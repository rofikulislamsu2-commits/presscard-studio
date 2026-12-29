import React, { useState } from 'react';
import { Check, Copy, Trash2 } from 'lucide-react';
import {
  BrandKit,
  NewsContent,
  SavedPreset,
} from '../types/studio';
import {
  PHOTO_TEMPLATES,
  VIDEO_TEMPLATES,
  generateBloggerEmbedCss,
  generateBloggerPostHtml,
} from '../data/presets';
import { BrandColorControls, FieldLabel, UploadBox } from './ControlPrimitives';

interface BrandBloggerPanelProps {
  brand: BrandKit;
  content: NewsContent;
  presets: SavedPreset[];
  onUpdateBrand: (patch: Partial<BrandKit>) => void;
  onApplyPreset: (preset: SavedPreset) => void;
  onDeletePreset: (id: string) => void;
  onNotify: (msg: string) => void;
}

export const BrandBloggerPanel: React.FC<BrandBloggerPanelProps> = ({
  brand,
  content,
  presets,
  onUpdateBrand,
  onApplyPreset,
  onDeletePreset,
  onNotify,
}) => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const cssCode = generateBloggerEmbedCss(brand);
  const htmlCode = generateBloggerPostHtml(brand, content);

  const handleCopy = (key: string, text: string) => {
    navigator.clipboard?.writeText(text).then(() => {
      setCopiedKey(key);
      onNotify('কোড কপি করা হয়েছে।');
      setTimeout(() => setCopiedKey(null), 1800);
    });
  };

  const handleLogoUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateBrand({ logoDataUrl: reader.result });
        onNotify('ব্র্যান্ড লোগো সেভ করা হয়েছে।');
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="mx-auto max-w-[1160px] px-6 py-8">
      <div className="mb-8 border-b border-[#DCE0E8] pb-5">
        <h1 className="text-[26px] font-bold tracking-tight text-[#111318]">
          ব্র্যান্ড কিট ও ব্লগার থিম কোড
        </h1>
        <p className="mt-1 max-w-2xl text-[14px] text-[#5A6270]">
          আপনার ব্লগার ওয়েবসাইটের লোগো, কালার ও ওয়েব ঠিকানা এখানে একবার সেট করলে সব ফটো কার্ড ও ভিডিও কার্ডে স্বয়ংক্রিয়ভাবে একই ডিজাইন ব্যবহৃত হবে।
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left: Brand Identity Settings */}
        <div className="space-y-6 lg:col-span-5">
          <section className="rounded-lg border border-[#E2E5EB] bg-white p-6">
            <h2 className="mb-4 text-[16px] font-semibold text-[#111318]">
              ওয়েবসাইটের পরিচয়
            </h2>
            <div className="space-y-4">
              <UploadBox
                label="লোগো আপলোড করুন (PNG/JPG)"
                accept="image/*"
                hint="স্বয়ংক্রিয়ভাবে ব্রাউজারে সেভ থাকে"
                previewUrl={brand.logoDataUrl}
                fileName={brand.logoDataUrl ? 'আপলোডকৃত লোগো সক্রিয়' : null}
                onFile={handleLogoUpload}
                onClear={() => onUpdateBrand({ logoDataUrl: null })}
              />
              <div>
                <FieldLabel>ওয়েবসাইটের নাম</FieldLabel>
                <input
                  type="text"
                  value={brand.siteName}
                  onChange={(e) => onUpdateBrand({ siteName: e.target.value })}
                  className="w-full rounded-md border border-[#D4D9E2] px-3 py-2 text-[14px] text-[#111318] focus:border-[#B91C1C] focus:outline-none"
                />
              </div>
              <div>
                <FieldLabel>ব্লগার ওয়েবসাইট ঠিকানা</FieldLabel>
                <input
                  type="text"
                  value={brand.siteUrl}
                  onChange={(e) => onUpdateBrand({ siteUrl: e.target.value })}
                  className="w-full rounded-md border border-[#D4D9E2] px-3 py-2 text-[14px] text-[#111318] focus:border-[#B91C1C] focus:outline-none"
                />
              </div>
              <div>
                <FieldLabel>স্লোগান / ট্যাগলাইন</FieldLabel>
                <input
                  type="text"
                  value={brand.tagline}
                  onChange={(e) => onUpdateBrand({ tagline: e.target.value })}
                  className="w-full rounded-md border border-[#D4D9E2] px-3 py-2 text-[14px] text-[#111318] focus:border-[#B91C1C] focus:outline-none"
                />
              </div>
            </div>
          </section>

          <section className="rounded-lg border border-[#E2E5EB] bg-white p-6">
            <h2 className="mb-4 text-[16px] font-semibold text-[#111318]">
              ডিফল্ট ব্র্যান্ড কালার ও ফন্ট
            </h2>
            <BrandColorControls brand={brand} onUpdate={onUpdateBrand} />
          </section>
        </div>

        {/* Right: Saved Presets + Blogger Theme Code */}
        <div className="space-y-6 lg:col-span-7">
          <section className="rounded-lg border border-[#E2E5EB] bg-white p-6">
            <div className="mb-4 flex items-baseline justify-between">
              <h2 className="text-[16px] font-semibold text-[#111318]">
                সংরক্ষিত ডিজাইন প্রিসেট
              </h2>
              <span className="font-mono text-[12px] tabular-nums text-[#6B7380]">
                {presets.length}টি সেভ করা
              </span>
            </div>

            {presets.length === 0 ? (
              <p className="py-6 text-center text-[13px] text-[#6B7380]">
                এখনো কোনো প্রিসেট সেভ করা হয়নি। ফটো বা ভিডিও স্টুডিও থেকে “প্রিসেট সেভ” বাটনে ক্লিক করুন।
              </p>
            ) : (
              <div className="divide-y divide-[#ECEFF3]">
                {presets.map((p) => {
                  const tplName =
                    p.mode === 'photo'
                      ? PHOTO_TEMPLATES.find((t) => t.id === p.templateId)?.name || p.templateId
                      : VIDEO_TEMPLATES.find((t) => t.id === p.templateId)?.name || p.templateId;
                  return (
                    <div
                      key={p.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className="h-8 w-8 shrink-0 rounded-md ring-1 ring-black/10"
                          style={{ background: p.primaryColor }}
                        />
                        <div className="min-w-0">
                          <div className="truncate text-[14px] font-semibold text-[#111318]">
                            {p.name}
                          </div>
                          <div className="text-[12px] text-[#6B7380]">
                            {p.mode === 'photo' ? 'ফটো কার্ড' : 'ভিডিও কার্ড'} · {tplName} · {p.aspectRatio}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onApplyPreset(p)}
                          className="rounded-md border border-[#CFD5DF] bg-white px-3 py-1.5 text-[12px] font-medium text-[#111318] hover:bg-[#F4F5F7]"
                        >
                          ব্যবহার করুন
                        </button>
                        <button
                          type="button"
                          aria-label="প্রিসেট মুছুন"
                          onClick={() => onDeletePreset(p.id)}
                          className="rounded p-1.5 text-[#6B7380] hover:bg-[#FEE2E2] hover:text-[#B91C1C]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="rounded-lg border border-[#E2E5EB] bg-white p-6">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-[16px] font-semibold text-[#111318]">
                  ১. ব্লগার থিম CSS কোড
                </h2>
                <p className="text-[12px] text-[#6B7380]">
                  Blogger → Theme → Customize → Advanced → Add CSS অংশে পেস্ট করুন
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleCopy('css', cssCode)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[#CFD5DF] bg-white px-3 py-1.5 text-[12px] font-medium text-[#111318] hover:bg-[#F4F5F7]"
              >
                {copiedKey === 'css' ? <Check className="h-3.5 w-3.5 text-[#0F6B46]" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedKey === 'css' ? 'কপি হয়েছে' : 'CSS কপি'}
              </button>
            </div>
            <pre className="studio-scroll max-h-52 overflow-auto rounded-md bg-[#111318] p-4 font-mono text-[11.5px] leading-relaxed text-[#E5E7EB]">
              <code>{cssCode}</code>
            </pre>

            <div className="mt-6 mb-3 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-[16px] font-semibold text-[#111318]">
                  ২. ব্লগার পোস্ট কার্ড HTML কোড
                </h2>
                <p className="text-[12px] text-[#6B7380]">
                  নতুন পোস্টে HTML View-তে পেস্ট করে IMAGE_URL_HERE এর স্থানে ডাউনলোড করা ছবির লিংক দিন
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleCopy('html', htmlCode)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[#CFD5DF] bg-white px-3 py-1.5 text-[12px] font-medium text-[#111318] hover:bg-[#F4F5F7]"
              >
                {copiedKey === 'html' ? <Check className="h-3.5 w-3.5 text-[#0F6B46]" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedKey === 'html' ? 'কপি হয়েছে' : 'HTML কপি'}
              </button>
            </div>
            <pre className="studio-scroll max-h-48 overflow-auto rounded-md bg-[#111318] p-4 font-mono text-[11.5px] leading-relaxed text-[#E5E7EB]">
              <code>{htmlCode}</code>
            </pre>
          </section>
        </div>
      </div>
    </div>
  );
};
