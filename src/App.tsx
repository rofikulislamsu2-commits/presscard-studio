/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import {
  BrandKit,
  NewsContent,
  PhotoAspectRatio,
  PhotoCardState,
  PhotoTemplateId,
  SavedPreset,
  VideoAspectRatio,
  VideoCardState,
  VideoTemplateId,
  WorkspaceTab,
} from './types/studio';
import {
  DEFAULT_BRAND_KIT,
  DEFAULT_NEWS_CONTENT,
  DEFAULT_PHOTO_STATE,
  DEFAULT_VIDEO_STATE,
  INITIAL_SAVED_PRESETS,
  PHOTO_TEMPLATES,
  VIDEO_TEMPLATES,
  formatBengaliToday,
} from './data/presets';
import { PhotoCardStudio, PhotoStudioHandle } from './components/PhotoCardStudio';
import { VideoCardStudio, VideoStudioHandle } from './components/VideoCardStudio';
import { BrandBloggerPanel } from './components/BrandBloggerPanel';
import { loadGoogleFont } from './utils/fontLoader';

const BRAND_STORAGE_KEY = 'presscard_brand_kit_v1';
const PRESETS_STORAGE_KEY = 'presscard_saved_presets_v1';

function loadStoredBrand(): BrandKit {
  try {
    const raw = localStorage.getItem(BRAND_STORAGE_KEY);
    if (!raw) return DEFAULT_BRAND_KIT;
    const parsed = JSON.parse(raw) as Partial<BrandKit>;
    return { ...DEFAULT_BRAND_KIT, ...parsed };
  } catch {
    return DEFAULT_BRAND_KIT;
  }
}

function loadStoredPresets(): SavedPreset[] {
  try {
    const raw = localStorage.getItem(PRESETS_STORAGE_KEY);
    if (!raw) return INITIAL_SAVED_PRESETS;
    const parsed = JSON.parse(raw) as SavedPreset[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_SAVED_PRESETS;
  } catch {
    return INITIAL_SAVED_PRESETS;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('photo');
  const [brand, setBrand] = useState<BrandKit>(loadStoredBrand);
  const [content, setContent] = useState<NewsContent>(DEFAULT_NEWS_CONTENT);
  const [photoState, setPhotoState] = useState<PhotoCardState>(DEFAULT_PHOTO_STATE);
  const [videoState, setVideoState] = useState<VideoCardState>(DEFAULT_VIDEO_STATE);
  const [presets, setPresets] = useState<SavedPreset[]>(loadStoredPresets);
  const [toast, setToast] = useState<string | null>(null);

  const photoStudioRef = useRef<PhotoStudioHandle>(null);
  const videoStudioRef = useRef<VideoStudioHandle>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (brand.fontFamily && brand.fontFamily !== 'Hind Siliguri' && brand.fontFamily !== 'Noto Serif Bengali') {
      loadGoogleFont(brand.fontFamily);
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(BRAND_STORAGE_KEY, JSON.stringify(brand));
    } catch {
      // ignore storage quota errors on huge logos
    }
  }, [brand]);

  useEffect(() => {
    try {
      localStorage.setItem(PRESETS_STORAGE_KEY, JSON.stringify(presets));
    } catch {
      // ignore
    }
  }, [presets]);

  const notify = (msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3000);
  };

  const updateBrand = (patch: Partial<BrandKit>) => {
    setBrand((prev) => ({ ...prev, ...patch }));
  };

  const updateContent = (patch: Partial<NewsContent>) => {
    setContent((prev) => ({ ...prev, ...patch }));
  };

  const updatePhotoState = (patch: Partial<PhotoCardState>) => {
    setPhotoState((prev) => ({ ...prev, ...patch }));
  };

  const updateVideoState = (patch: Partial<VideoCardState>) => {
    setVideoState((prev) => ({ ...prev, ...patch }));
  };

  const handleSavePreset = (mode: 'photo' | 'video') => {
    const templateId = mode === 'photo' ? photoState.templateId : videoState.templateId;
    const aspectRatio = mode === 'photo' ? photoState.aspectRatio : videoState.aspectRatio;
    const tplName =
      mode === 'photo'
        ? PHOTO_TEMPLATES.find((t) => t.id === templateId)?.name || 'ফটো প্রিসেট'
        : VIDEO_TEMPLATES.find((t) => t.id === templateId)?.name || 'ভিডিও প্রিসেট';

    const newPreset: SavedPreset = {
      id: `preset-${Date.now()}`,
      name: `${brand.siteName || 'ব্র্যান্ড'} — ${tplName}`,
      mode,
      templateId,
      aspectRatio,
      primaryColor: brand.primaryColor,
      surfaceColor: brand.surfaceColor,
      textColor: brand.textColor,
      onPrimaryColor: brand.onPrimaryColor,
      highlightColor: brand.highlightColor,
      fontChoice: brand.fontChoice,
      fontFamily: brand.fontFamily,
      createdAt: formatBengaliToday(),
    };
    setPresets((prev) => [newPreset, ...prev]);
    notify('নতুন ডিজাইন প্রিসেট সেভ হয়েছে।');
  };

  const handleApplyPreset = (preset: SavedPreset) => {
    if (preset.fontFamily) loadGoogleFont(preset.fontFamily);
    updateBrand({
      primaryColor: preset.primaryColor,
      surfaceColor: preset.surfaceColor,
      textColor: preset.textColor,
      onPrimaryColor: preset.onPrimaryColor,
      highlightColor: preset.highlightColor || brand.highlightColor,
      fontChoice: preset.fontChoice,
      fontFamily: preset.fontFamily || brand.fontFamily,
    });
    if (preset.mode === 'photo') {
      updatePhotoState({
        templateId: preset.templateId as PhotoTemplateId,
        aspectRatio: preset.aspectRatio as PhotoAspectRatio,
      });
      setActiveTab('photo');
    } else {
      updateVideoState({
        templateId: preset.templateId as VideoTemplateId,
        aspectRatio: preset.aspectRatio as VideoAspectRatio,
      });
      setActiveTab('video');
    }
    notify(`“${preset.name}” প্রিসেট চালু হয়েছে।`);
  };

  const handleDeletePreset = (id: string) => {
    setPresets((prev) => prev.filter((p) => p.id !== id));
    notify('প্রিসেট মুছে ফেলা হয়েছে।');
  };

  const handlePrimaryHeaderAction = () => {
    if (activeTab === 'photo') {
      photoStudioRef.current?.download();
    } else if (activeTab === 'video') {
      videoStudioRef.current?.exportVideo();
    } else {
      setActiveTab('photo');
    }
  };

  const navItems: { id: WorkspaceTab; label: string }[] = [
    { id: 'photo', label: 'ফটো কার্ড' },
    { id: 'video', label: 'ভিডিও কার্ড' },
    { id: 'brand', label: 'ব্লগার ও ব্র্যান্ড' },
  ];

  return (
    <div className="min-h-screen bg-[#F4F5F7] text-[#111318]">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-[#E2E5EB] bg-white px-5 md:gap-8">
        {/* Zone 1: Single text wordmark */}
        <button
          type="button"
          onClick={() => setActiveTab('photo')}
          className="whitespace-nowrap shrink-0 text-[18px] font-bold tracking-tight text-[#111318] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B91C1C]"
        >
          প্রেসকার্ড স্টুডিও
        </button>

        {/* Zone 2: Concise single-line navigation tabs */}
        <nav className="flex h-full items-center gap-4 md:gap-7" aria-label="স্টুডিও মেনু">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative flex h-full items-center whitespace-nowrap shrink-0 text-[14px] font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#B91C1C] ${
                  active ? 'text-[#111318] font-semibold' : 'text-[#5A6270] hover:text-[#111318]'
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#B91C1C]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <button
          type="button"
          onClick={handlePrimaryHeaderAction}
          className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md bg-[#B91C1C] px-3.5 py-2 text-[13px] font-semibold text-white transition-colors duration-150 hover:bg-[#991B1B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B91C1C]"
        >
          {activeTab === 'brand' ? (
            <span>ফটো কার্ড তৈরি</span>
          ) : (
            <>
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">
                {activeTab === 'photo' ? 'ছবি ডাউনলোড' : 'ভিডিও ডাউনলোড'}
              </span>
              <span className="sm:hidden">ডাউনলোড</span>
            </>
          )}
        </button>
      </header>

      {/* Active Studio View */}
      {activeTab === 'photo' && (
        <PhotoCardStudio
          ref={photoStudioRef}
          brand={brand}
          content={content}
          state={photoState}
          onUpdateBrand={updateBrand}
          onUpdateContent={updateContent}
          onUpdateState={updatePhotoState}
          onSavePreset={() => handleSavePreset('photo')}
          onNotify={notify}
        />
      )}

      {activeTab === 'video' && (
        <VideoCardStudio
          ref={videoStudioRef}
          brand={brand}
          content={content}
          state={videoState}
          onUpdateBrand={updateBrand}
          onUpdateContent={updateContent}
          onUpdateState={updateVideoState}
          onSavePreset={() => handleSavePreset('video')}
          onNotify={notify}
        />
      )}

      {activeTab === 'brand' && (
        <BrandBloggerPanel
          brand={brand}
          content={content}
          presets={presets}
          onUpdateBrand={updateBrand}
          onApplyPreset={handleApplyPreset}
          onDeletePreset={handleDeletePreset}
          onNotify={notify}
        />
      )}

      {/* Subtle Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-md bg-[#111318] px-4 py-2.5 text-[13px] font-medium text-white shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
