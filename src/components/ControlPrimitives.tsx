import React, { useId, useRef, useState } from 'react';
import { Loader2, Plus, Upload, X } from 'lucide-react';
import { BrandKit, ColorTheme } from '../types/studio';
import { COLOR_THEMES } from '../data/presets';
import {
  BENGALI_GOOGLE_FONTS,
  getCustomUploadedFontNames,
  loadCustomFontFile,
  loadGoogleFont,
} from '../utils/fontLoader';

export const SectionBlock: React.FC<{
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}> = ({ title, action, children }) => (
  <section className="border-b border-[#E4E7EC] px-5 py-4 last:border-b-0">
    <div className="mb-3 flex items-center justify-between gap-2">
      <h3 className="text-[13px] font-semibold text-[#111318]">{title}</h3>
      {action}
    </div>
    <div className="space-y-3">{children}</div>
  </section>
);

export const FieldLabel: React.FC<{
  children: React.ReactNode;
  meta?: string;
}> = ({ children, meta }) => (
  <div className="mb-1 flex items-center justify-between text-[12px] font-medium text-[#4A5260]">
    <span>{children}</span>
    {meta && <span className="font-mono text-[11px] tabular-nums text-[#747D8C]">{meta}</span>}
  </div>
);

export const ToggleRow: React.FC<{
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}> = ({ label, checked, onChange }) => (
  <label className="flex cursor-pointer items-center justify-between py-0.5 text-[13px] text-[#2A303B]">
    <span>{label}</span>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B91C1C] ${
        checked ? 'bg-[#111318]' : 'bg-[#CFD5DF]'
      }`}
    >
      <span
        className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-sm transition-transform duration-150 ${
          checked ? 'translate-x-[18px]' : 'translate-x-[3px]'
        }`}
      />
    </button>
  </label>
);

export const SliderField: React.FC<{
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  displayValue: string;
  onChange: (val: number) => void;
}> = ({ label, value, min, max, step, displayValue, onChange }) => (
  <div>
    <FieldLabel meta={displayValue}>{label}</FieldLabel>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(parseFloat(e.target.value))}
      className="studio-range w-full"
    />
  </div>
);

export const SegmentedChoice = <T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (val: T) => void;
}) => (
  <div className="flex flex-wrap items-center gap-1 overflow-visible rounded-md bg-[#EEF0F4] p-1">
    {options.map((opt) => {
      const active = opt.value === value;
      return (
        <button
          key={opt.value}
          type="button"
          onClick={() => onChange(opt.value)}
          className={`inline-flex flex-auto items-center justify-center overflow-visible whitespace-nowrap rounded px-3 py-1.5 text-[12px] font-medium leading-[1.6] transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#B91C1C] ${
            active
              ? 'bg-white text-[#111318] shadow-xs'
              : 'text-[#5A6270] hover:text-[#111318]'
          }`}
        >
          {opt.label}
        </button>
      );
    })}
  </div>
);

export const UploadBox: React.FC<{
  label: string;
  accept: string;
  hint: string;
  previewUrl?: string | null;
  fileName?: string | null;
  onFile: (file: File) => void;
  onClear?: () => void;
}> = ({ label, accept, hint, previewUrl, fileName, onFile, onClear }) => {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onFile(file);
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={`relative flex items-center gap-3 rounded-md border border-dashed px-3 py-2.5 transition-colors duration-150 ${
        dragging
          ? 'border-[#B91C1C] bg-[#B91C1C]/5'
          : 'border-[#CFD5DF] bg-[#F8F9FB] hover:border-[#9AA3B2] hover:bg-white'
      }`}
    >
      <input
        id={inputId}
        ref={inputRef}
        type="file"
        accept={accept}
        className="sr-only"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onFile(f);
          e.target.value = '';
        }}
      />

      <label
        htmlFor={inputId}
        className="flex min-w-0 flex-1 cursor-pointer items-center gap-3"
      >
        {previewUrl ? (
          <img
            src={previewUrl}
            alt={label}
            referrerPolicy="no-referrer"
            className="h-10 w-10 shrink-0 rounded bg-white object-contain p-0.5 ring-1 ring-[#E2E5EB]"
          />
        ) : (
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded bg-white text-[#5A6270] ring-1 ring-[#E2E5EB]">
            <Upload className="h-4 w-4" />
          </div>
        )}

        <div className="min-w-0 flex-1">
          <span className="block truncate text-left text-[13px] font-semibold text-[#111318]">
            {fileName ? fileName : label}
          </span>
          <p className="truncate text-[11px] text-[#6B7380]">{hint}</p>
        </div>
      </label>

      {onClear && (previewUrl || fileName) && (
        <button
          type="button"
          aria-label="মুছে ফেলুন"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onClear();
          }}
          className="relative z-10 rounded p-1 text-[#6B7380] hover:bg-[#E7E9EE] hover:text-[#111318]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
};

export const BrandColorControls: React.FC<{
  brand: BrandKit;
  onUpdate: (patch: Partial<BrandKit>) => void;
  onFontLoaded?: (family: string) => void;
}> = ({ brand, onUpdate, onFontLoaded }) => {
  const [customFontInput, setCustomFontInput] = useState('');
  const [loadingFont, setLoadingFont] = useState(false);
  const [fontMessage, setFontMessage] = useState<string | null>(null);
  const fontFileInputId = useId();

  const applyTheme = (t: ColorTheme) => {
    onUpdate({
      primaryColor: t.primary,
      surfaceColor: t.surface,
      textColor: t.text,
      onPrimaryColor: t.onPrimary,
    });
  };

  const handleSelectGoogleFont = async (family: string) => {
    onUpdate({ fontFamily: family });
    setLoadingFont(true);
    setFontMessage(null);
    const ok = await loadGoogleFont(family);
    setLoadingFont(false);
    if (ok) {
      onFontLoaded?.(family);
      setFontMessage(`“${family}” ফন্ট যুক্ত হয়েছে`);
    } else {
      setFontMessage('ফন্টটি লোড করা যায়নি। নামের বানান যাচাই করুন।');
    }
  };

  const handleAddCustomGoogleFont = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = customFontInput.trim();
    if (!cleaned) return;
    await handleSelectGoogleFont(cleaned);
    setCustomFontInput('');
  };

  const handleFontFileUpload = async (file: File) => {
    setLoadingFont(true);
    setFontMessage(null);
    const loadedFamily = await loadCustomFontFile(file);
    setLoadingFont(false);
    if (loadedFamily) {
      onUpdate({ fontFamily: loadedFamily });
      onFontLoaded?.(loadedFamily);
      setFontMessage(`লোকাল ফন্ট “${file.name}” যুক্ত হয়েছে`);
    } else {
      setFontMessage('ফন্ট ফাইল লোড হয়নি। সঠিক .ttf/.otf/.woff2 ফাইল দিন।');
    }
  };

  const customFonts = getCustomUploadedFontNames();

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-1.5">
        {COLOR_THEMES.map((theme) => {
          const active =
            brand.primaryColor.toLowerCase() === theme.primary.toLowerCase() &&
            brand.surfaceColor.toLowerCase() === theme.surface.toLowerCase();
          return (
            <button
              key={theme.id}
              type="button"
              onClick={() => applyTheme(theme)}
              className={`flex items-center gap-1.5 rounded-md border px-2 py-1.5 text-left text-[11px] font-medium transition-all duration-150 ${
                active
                  ? 'border-[#111318] bg-[#F4F5F7] text-[#111318]'
                  : 'border-[#E2E5EB] bg-white text-[#4A5260] hover:border-[#BFC6D1]'
              }`}
            >
              <span
                className="h-3 w-3 shrink-0 rounded-full ring-1 ring-black/15"
                style={{ backgroundColor: theme.primary }}
              />
              <span className="truncate">{theme.name}</span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <label className="block">
          <span className="mb-1 block text-[11px] text-[#5A6270]">প্রাইমারি / প্যানেল</span>
          <div className="flex items-center gap-1.5 rounded border border-[#DCE0E8] bg-white px-2 py-1">
            <input
              type="color"
              value={brand.primaryColor}
              onChange={(e) => onUpdate({ primaryColor: e.target.value })}
              className="h-5 w-5 cursor-pointer rounded border-0 bg-transparent p-0"
            />
            <span className="font-mono text-[11px] uppercase text-[#4A5260]">
              {brand.primaryColor}
            </span>
          </div>
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] text-[#5A6270]">হাইলাইট (১ম লাইন)</span>
          <div className="flex items-center gap-1.5 rounded border border-[#DCE0E8] bg-white px-2 py-1">
            <input
              type="color"
              value={brand.highlightColor || '#FFE14D'}
              onChange={(e) => onUpdate({ highlightColor: e.target.value })}
              className="h-5 w-5 cursor-pointer rounded border-0 bg-transparent p-0"
            />
            <span className="font-mono text-[11px] uppercase text-[#4A5260]">
              {brand.highlightColor || '#FFE14D'}
            </span>
          </div>
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] text-[#5A6270]">কার্ড ব্যাকগ্রাউন্ড</span>
          <div className="flex items-center gap-1.5 rounded border border-[#DCE0E8] bg-white px-2 py-1">
            <input
              type="color"
              value={brand.surfaceColor}
              onChange={(e) => onUpdate({ surfaceColor: e.target.value })}
              className="h-5 w-5 cursor-pointer rounded border-0 bg-transparent p-0"
            />
            <span className="font-mono text-[11px] uppercase text-[#4A5260]">
              {brand.surfaceColor}
            </span>
          </div>
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] text-[#5A6270]">লেখার কালার</span>
          <div className="flex items-center gap-1.5 rounded border border-[#DCE0E8] bg-white px-2 py-1">
            <input
              type="color"
              value={brand.textColor}
              onChange={(e) => onUpdate({ textColor: e.target.value })}
              className="h-5 w-5 cursor-pointer rounded border-0 bg-transparent p-0"
            />
            <span className="font-mono text-[11px] uppercase text-[#4A5260]">
              {brand.textColor}
            </span>
          </div>
        </label>
      </div>

      {/* Bengali Google Fonts Selector + Custom Loader */}
      <div className="space-y-2 border-t border-[#ECEFF3] pt-3">
        <div className="flex items-center justify-between">
          <FieldLabel>বাংলা Google ফন্ট</FieldLabel>
          {loadingFont && (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#B91C1C]" />
          )}
        </div>

        <select
          value={brand.fontFamily || 'Hind Siliguri'}
          onChange={(e) => handleSelectGoogleFont(e.target.value)}
          className="w-full rounded-md border border-[#D4D9E2] bg-white px-2.5 py-2 text-[13px] font-medium text-[#111318] focus:border-[#B91C1C] focus:outline-none"
        >
          <optgroup label="জনপ্রিয় বাংলা Google Fonts">
            {BENGALI_GOOGLE_FONTS.map((f) => (
              <option key={f.family} value={f.family}>
                {f.label} ({f.family}) — {f.style}
              </option>
            ))}
          </optgroup>
          {customFonts.length > 0 && (
            <optgroup label="আপলোডকৃত কাস্টম ফন্ট">
              {customFonts.map((cf) => (
                <option key={cf} value={cf}>
                  {cf.replace(/^Custom-/, '')}
                </option>
              ))}
            </optgroup>
          )}
          {!BENGALI_GOOGLE_FONTS.some((f) => f.family === brand.fontFamily) &&
            !customFonts.includes(brand.fontFamily) &&
            brand.fontFamily && (
              <optgroup label="কাস্টম Google ফন্ট">
                <option value={brand.fontFamily}>{brand.fontFamily}</option>
              </optgroup>
            )}
        </select>

        {/* Add ANY Google Font by exact name */}
        <form onSubmit={handleAddCustomGoogleFont} className="flex gap-1.5">
          <input
            type="text"
            value={customFontInput}
            onChange={(e) => setCustomFontInput(e.target.value)}
            placeholder="যেকোনো Google Font নাম লিখুন..."
            className="min-w-0 flex-1 rounded-md border border-[#D4D9E2] bg-white px-2.5 py-1.5 text-[12px] text-[#111318] focus:border-[#B91C1C] focus:outline-none"
          />
          <button
            type="submit"
            disabled={loadingFont || !customFontInput.trim()}
            className="inline-flex shrink-0 items-center gap-1 rounded-md bg-[#111318] px-2.5 py-1.5 text-[12px] font-medium text-white transition-colors hover:bg-[#2A303B] disabled:opacity-45"
          >
            <Plus className="h-3.5 w-3.5" />
            যুক্ত
          </button>
        </form>

        {/* Upload local TTF / OTF / WOFF2 Bengali font */}
        <div className="flex items-center justify-between gap-2 pt-0.5">
          <input
            id={fontFileInputId}
            type="file"
            accept=".ttf,.otf,.woff,.woff2,font/ttf,font/otf,font/woff,font/woff2"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFontFileUpload(f);
              e.target.value = '';
            }}
          />
          <label
            htmlFor={fontFileInputId}
            className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-medium text-[#4A5260] underline-offset-2 hover:text-[#B91C1C] hover:underline"
          >
            <Upload className="h-3 w-3" />
            নিজের বাংলা ফন্ট আপলোড (.ttf / .otf / .woff2)
          </label>
        </div>

        {fontMessage && (
          <p className="text-[11px] text-[#0F6B46]">{fontMessage}</p>
        )}
      </div>
    </div>
  );
};
