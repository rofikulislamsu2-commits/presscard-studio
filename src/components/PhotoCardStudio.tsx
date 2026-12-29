import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
import {
  Bookmark,
  Download,
  Eraser,
  Loader2,
  Paintbrush,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Undo2,
} from 'lucide-react';
import {
  BrandKit,
  NewsContent,
  PhotoAspectRatio,
  PhotoCardState,
  PhotoTemplateId,
} from '../types/studio';
import {
  CATEGORY_QUICK_LIST,
  PHOTO_DIMENSIONS,
  PHOTO_TEMPLATES,
  SAMPLE_PHOTOS,
} from '../data/presets';
import {
  loadImageElement,
  renderPhotoCard,
  triggerCanvasDownload,
} from '../utils/canvasDraw';
import {
  BgRemoveEngine,
  CutoutCropRect,
  enhanceImageHD,
  removeImageBackground,
} from '../utils/imageTools';
import { CutoutRefineModal } from './CutoutRefineModal';
import {
  BrandColorControls,
  FieldLabel,
  SectionBlock,
  SegmentedChoice,
  SliderField,
  ToggleRow,
  UploadBox,
} from './ControlPrimitives';
import { PhotoTemplateThumb } from './TemplateThumbnails';

export interface PhotoStudioHandle {
  download: () => void;
}

interface PhotoCardStudioProps {
  brand: BrandKit;
  content: NewsContent;
  state: PhotoCardState;
  onUpdateBrand: (patch: Partial<BrandKit>) => void;
  onUpdateContent: (patch: Partial<NewsContent>) => void;
  onUpdateState: (patch: Partial<PhotoCardState>) => void;
  onSavePreset: () => void;
  onNotify: (msg: string) => void;
}

export const PhotoCardStudio = React.forwardRef<PhotoStudioHandle, PhotoCardStudioProps>(
  (
    {
      brand,
      content,
      state,
      onUpdateBrand,
      onUpdateContent,
      onUpdateState,
      onSavePreset,
      onNotify,
    },
    ref
  ) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [photoImg, setPhotoImg] = useState<HTMLImageElement | null>(null);
    const [logoImg, setLogoImg] = useState<HTMLImageElement | null>(null);
    const [fontsReady, setFontsReady] = useState(false);
    const [fontVersion, setFontVersion] = useState(0);
    const [uploadedPhotoName, setUploadedPhotoName] = useState<string | null>(null);
    const uploadedBlobRef = useRef<string | null>(null);
    const [originalImageUrl, setOriginalImageUrl] = useState<string | null>(null);
    const [cutoutCropRect, setCutoutCropRect] = useState<CutoutCropRect | null>(null);
    const [bgEngine, setBgEngine] = useState<BgRemoveEngine>('fast');
    const [bgStatus, setBgStatus] = useState<{
      tone: 'ok' | 'warn';
      text: string;
    } | null>(null);
    const [refineOpen, setRefineOpen] = useState(false);
    const [bgBusy, setBgBusy] = useState(false);
    const [bgProgress, setBgProgress] = useState(0);
    const [bgStage, setBgStage] = useState('');
    const [hdBusy, setHdBusy] = useState(false);

    const dims = PHOTO_DIMENSIONS[state.aspectRatio];
    const isQuoteCutout = state.templateId === 'quote-cutout';

    useEffect(() => {
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => setFontsReady(true));
      } else {
        setFontsReady(true);
      }
    }, []);

    useEffect(() => {
      let active = true;
      loadImageElement(state.imageUrl).then((img) => {
        if (!active) return;
        if (img) {
          setPhotoImg(img);
        } else {
          setPhotoImg(null);
          onNotify('এই ছবির ফরম্যাট লোড করা যায়নি। অনুগ্রহ করে JPG, PNG বা WebP ছবি দিন।');
        }
      });
      return () => {
        active = false;
      };
    }, [state.imageUrl]);

    useEffect(() => {
      let active = true;
      if (!brand.logoDataUrl) {
        setLogoImg(null);
        return;
      }
      loadImageElement(brand.logoDataUrl).then((img) => {
        if (active) setLogoImg(img);
      });
      return () => {
        active = false;
      };
    }, [brand.logoDataUrl]);

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const rafId = requestAnimationFrame(() => {
        renderPhotoCard(ctx, dims.width, dims.height, brand, content, state, photoImg, logoImg, true);
      });
      return () => cancelAnimationFrame(rafId);
    }, [brand, content, state, photoImg, logoImg, dims.width, dims.height, fontsReady, fontVersion]);

    const handleDownload = () => {
      const ext = state.exportFormat === 'jpeg' ? 'jpg' : 'png';
      const safeName = (brand.siteName || 'newscard').replace(/\s+/g, '-');
      const scale = state.exportScale || 1;

      if (scale === 2) {
        const hdCanvas = document.createElement('canvas');
        hdCanvas.width = dims.width * 2;
        hdCanvas.height = dims.height * 2;
        const hdCtx = hdCanvas.getContext('2d');
        if (hdCtx) {
          renderPhotoCard(
            hdCtx,
            hdCanvas.width,
            hdCanvas.height,
            brand,
            content,
            state,
            photoImg,
            logoImg
          );
          triggerCanvasDownload(
            hdCanvas,
            `${safeName}-${state.templateId}-HD-${Date.now()}.${ext}`,
            state.exportFormat
          );
          onNotify(`হাই কোয়ালিটি ${hdCanvas.width}×${hdCanvas.height} (${ext.toUpperCase()}) ডাউনলোড হচ্ছে।`);
          return;
        }
      }

      const canvas = canvasRef.current;
      if (!canvas) return;
      triggerCanvasDownload(
        canvas,
        `${safeName}-${state.templateId}-${Date.now()}.${ext}`,
        state.exportFormat
      );
      onNotify(`ফটো কার্ড (${ext.toUpperCase()}) ডাউনলোড হচ্ছে।`);
    };

    useImperativeHandle(ref, () => ({ download: handleDownload }));

    const handleLogoUpload = (file: File) => {
      if (!file.type.startsWith('image/') && !/\.(png|jpe?g|webp|gif|svg)$/i.test(file.name)) {
        onNotify('অনুগ্রহ করে একটি সঠিক লোগো ছবি (PNG/JPG/WebP) নির্বাচন করুন।');
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => {
        onNotify('লোগো পড়তে সমস্যা হয়েছে। অন্য একটি ছবি চেষ্টা করুন।');
      };
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          onUpdateBrand({ logoDataUrl: reader.result });
          onNotify('ওয়েবসাইটের লোগো সেট করা হয়েছে ও সব টেমপ্লেটে যুক্ত হয়েছে।');
        }
      };
      reader.readAsDataURL(file);
    };

    const handlePhotoUpload = (file: File) => {
      if (!file.type.startsWith('image/') && !/\.(png|jpe?g|webp|gif|bmp)$/i.test(file.name)) {
        onNotify('অনুগ্রহ করে একটি সঠিক ছবি (JPG, PNG বা WebP) নির্বাচন করুন।');
        return;
      }
      const objectUrl = URL.createObjectURL(file);
      if (uploadedBlobRef.current && uploadedBlobRef.current !== objectUrl) {
        URL.revokeObjectURL(uploadedBlobRef.current);
      }
      uploadedBlobRef.current = objectUrl;
      setUploadedPhotoName(file.name);
      setOriginalImageUrl(null);
      setCutoutCropRect(null);
      setBgStatus(null);
      onUpdateState({
        imageUrl: objectUrl,
        imageZoom: 1,
        imageOffsetX: 0,
        imageOffsetY: 0,
      });
      onNotify('নতুন সংবাদ ছবি যুক্ত হয়েছে।');
    };

    const handleClearUploadedPhoto = () => {
      if (uploadedBlobRef.current) {
        URL.revokeObjectURL(uploadedBlobRef.current);
        uploadedBlobRef.current = null;
      } else if (state.imageUrl.startsWith('blob:')) {
        URL.revokeObjectURL(state.imageUrl);
      }
      setUploadedPhotoName(null);
      setOriginalImageUrl(null);
      setCutoutCropRect(null);
      setBgStatus(null);
      onUpdateState({
        imageUrl: SAMPLE_PHOTOS[0].url,
        imageZoom: 1,
        imageOffsetX: 0,
        imageOffsetY: 0,
      });
    };

    const handleRemoveBackground = async (forcedEngine?: BgRemoveEngine) => {
      if (bgBusy || hdBusy) return;
      const targetEngine = forcedEngine || bgEngine;
      const sourceBefore = originalImageUrl || state.imageUrl;
      if (!originalImageUrl) {
        setOriginalImageUrl(state.imageUrl);
      }
      setBgBusy(true);
      setBgStatus(null);
      setBgProgress(4);
      setBgStage('প্রস্তুত হচ্ছে...');
      try {
        const result = await removeImageBackground(
          sourceBefore,
          (pct, stage) => {
            setBgProgress(pct);
            setBgStage(stage);
          },
          targetEngine
        );
        onUpdateState({ imageUrl: result.objectUrl });
        setCutoutCropRect(result.cropRect || null);
        setUploadedPhotoName('ব্যাকগ্রাউন্ড রিমুভড ছবি.png');

        if (result.method === 'studio-ai') {
          setBgStatus({
            tone: 'ok',
            text: 'নিখুঁত Studio AI কাটআউট সম্পন্ন। প্রয়োজনে ব্রাশ দিয়ে আরও পরিষ্কার করুন।',
          });
          onNotify('নিখুঁত AI দিয়ে ব্যাকগ্রাউন্ড রিমুভ সম্পন্ন হয়েছে!');
        } else if (result.method === 'portrait-ai') {
          setBgStatus({
            tone: result.warning ? 'warn' : 'ok',
            text: result.warning
              ? result.warning
              : 'AI পোর্ট্রেট কাটআউট সম্পন্ন। ছোট কোনো অংশ থাকলে ব্রাশ দিয়ে মুছুন।',
          });
          onNotify('ছবির ব্যাকগ্রাউন্ড সফলভাবে রিমুভ হয়েছে!');
        } else {
          setBgStatus({
            tone: 'warn',
            text:
              result.warning ||
              'বেসিক কাটআউট হয়েছে। নিখুঁত করতে ‘ব্রাশ দিয়ে ঠিক করুন’ ব্যবহার করুন।',
          });
          onNotify('বেসিক কাটআউট সম্পন্ন হয়েছে — ব্রাশ দিয়ে সহজেই নিখুঁত করুন।');
        }
      } catch (err) {
        console.error(err);
        setBgStatus({
          tone: 'warn',
          text: 'ব্যাকগ্রাউন্ড রিমুভ হয়নি। আবার চেষ্টা করুন অথবা ‘নিখুঁত AI’ নির্বাচন করুন।',
        });
        onNotify('ব্যাকগ্রাউন্ড রিমুভ করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।');
      } finally {
        setBgBusy(false);
        setBgProgress(0);
        setBgStage('');
      }
    };

    const handleEnhanceHD = async () => {
      if (hdBusy || bgBusy) return;
      const sourceBefore = state.imageUrl;
      if (!originalImageUrl) {
        setOriginalImageUrl(sourceBefore);
      }
      setHdBusy(true);
      try {
        const enhancedUrl = await enhanceImageHD(sourceBefore);
        onUpdateState({ imageUrl: enhancedUrl, hdEnhance: true });
        setUploadedPhotoName('HD স্পষ্ট ছবি.png');
        onNotify('ছবিটি আরও স্পষ্ট ও হাই কোয়ালিটি (HD) করা হয়েছে!');
      } catch {
        onNotify('ছবি HD করা যায়নি। অন্য একটি ছবি দিয়ে চেষ্টা করুন।');
      } finally {
        setHdBusy(false);
      }
    };

    const handleRestoreOriginal = () => {
      if (!originalImageUrl) return;
      onUpdateState({ imageUrl: originalImageUrl, hdEnhance: false });
      setOriginalImageUrl(null);
      setCutoutCropRect(null);
      setBgStatus(null);
      setUploadedPhotoName(null);
      onNotify('মূল ছবি ফিরিয়ে আনা হয়েছে।');
    };

    const handleOpenRefine = () => {
      if (!originalImageUrl) {
        setOriginalImageUrl(state.imageUrl);
      }
      setRefineOpen(true);
    };

    const handleApplyRefine = (newUrl: string, nextCropRect: CutoutCropRect | null) => {
      onUpdateState({ imageUrl: newUrl });
      setUploadedPhotoName('নিখুঁত কাটআউট ছবি.png');
      setCutoutCropRect(nextCropRect);
      setBgStatus({
        tone: 'ok',
        text: 'ম্যানুয়াল ব্রাশ ফিনিশিং সম্পন্ন হয়েছে!',
      });
      onNotify('কাটআউট ছবি সফলভাবে আপডেট হয়েছে।');
    };

    const selectTemplate = (id: PhotoTemplateId) => {
      const meta = PHOTO_TEMPLATES.find((t) => t.id === id);
      if (!meta) return;
      if (id === 'news-split-teal') {
        onUpdateBrand({ primaryColor: '#035D53', highlightColor: '#FFE14D' });
        onUpdateState({ templateId: id, aspectRatio: meta.recommendedRatio, logoPosition: 'top-left' });
      } else if (id === 'news-split-maroon') {
        onUpdateBrand({ primaryColor: '#5E0D17', highlightColor: '#FFD93D' });
        onUpdateState({ templateId: id, aspectRatio: meta.recommendedRatio, logoPosition: 'top-left' });
      } else if (id === 'news-split-navy') {
        onUpdateBrand({ primaryColor: '#0B2850', highlightColor: '#FFE14D' });
        onUpdateState({ templateId: id, aspectRatio: meta.recommendedRatio, logoPosition: 'top-left' });
      } else if (id === 'quote-cutout') {
        onUpdateBrand({ primaryColor: '#7B1113', logoBacking: 'none' });
        onUpdateState({
          templateId: id,
          aspectRatio: '1:1',
          logoPosition: 'top-right',
          showSummary: true,
        });
      } else {
        onUpdateState({
          templateId: id,
          aspectRatio: meta.recommendedRatio,
        });
      }
    };

    return (
      <div className="flex min-h-[calc(100vh-56px)] flex-col lg:h-[calc(100vh-56px)] lg:flex-row">
        {/* Left Control Inspector */}
        <aside className="studio-scroll w-full shrink-0 border-b border-[#E2E5EB] bg-white lg:h-full lg:w-[376px] lg:overflow-y-auto lg:border-b-0 lg:border-r">
          <SectionBlock title="লোগো ও ওয়েবসাইটের নাম">
            <UploadBox
              label="লোগো আপলোড করুন (PNG/JPG)"
              accept="image/*"
              hint="স্বচ্ছ PNG লোগো সেরা দেখায়"
              previewUrl={brand.logoDataUrl}
              fileName={brand.logoDataUrl ? 'আপলোডকৃত লোগো সক্রিয়' : null}
              onFile={handleLogoUpload}
              onClear={() => onUpdateBrand({ logoDataUrl: null })}
            />
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <FieldLabel>সাইটের নাম</FieldLabel>
                <input
                  type="text"
                  value={brand.siteName}
                  onChange={(e) => onUpdateBrand({ siteName: e.target.value })}
                  placeholder="দৈনিক বার্তা"
                  className="w-full rounded-md border border-[#D4D9E2] bg-white px-2.5 py-1.5 text-[13px] text-[#111318] focus:border-[#B91C1C] focus:outline-none"
                />
              </div>
              <div>
                <FieldLabel>ওয়েব ঠিকানা</FieldLabel>
                <input
                  type="text"
                  value={brand.siteUrl}
                  onChange={(e) => onUpdateBrand({ siteUrl: e.target.value })}
                  placeholder="news.blogspot.com"
                  className="w-full rounded-md border border-[#D4D9E2] bg-white px-2.5 py-1.5 text-[13px] text-[#111318] focus:border-[#B91C1C] focus:outline-none"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <FieldLabel>লোগোর ব্যাকগ্রাউন্ড</FieldLabel>
                <SegmentedChoice
                  value={brand.logoBacking}
                  onChange={(logoBacking) => onUpdateBrand({ logoBacking })}
                  options={[
                    { value: 'none', label: 'স্বচ্ছ' },
                    { value: 'white', label: 'সাদা' },
                    { value: 'dark', label: 'কালো' },
                  ]}
                />
              </div>
              <div>
                <FieldLabel>লোগোর অবস্থান</FieldLabel>
                <SegmentedChoice
                  value={state.logoPosition}
                  onChange={(logoPosition) => onUpdateState({ logoPosition })}
                  options={[
                    { value: 'top-left', label: 'বামে' },
                    { value: 'top-right', label: 'ডানে' },
                  ]}
                />
              </div>
            </div>
            <SliderField
              label="লোগোর সাইজ"
              min={0.65}
              max={1.55}
              step={0.05}
              value={brand.logoScale}
              displayValue={`${Math.round(brand.logoScale * 100)}%`}
              onChange={(logoScale) => onUpdateBrand({ logoScale })}
            />
          </SectionBlock>

          <SectionBlock title="শিরোনাম ও সংক্ষিপ্ত লেখা">
            <div>
              <FieldLabel>ক্যাটাগরি / ট্যাগ</FieldLabel>
              <input
                type="text"
                value={content.category}
                onChange={(e) => onUpdateContent({ category: e.target.value })}
                placeholder="ব্রেকিং নিউজ"
                className="w-full rounded-md border border-[#D4D9E2] bg-white px-2.5 py-1.5 text-[13px] text-[#111318] focus:border-[#B91C1C] focus:outline-none"
              />
              <div className="mt-1.5 flex flex-wrap gap-x-2.5 gap-y-1 text-[11px] text-[#5A6270]">
                {CATEGORY_QUICK_LIST.slice(0, 5).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => onUpdateContent({ category: cat })}
                    className={`underline-offset-2 hover:text-[#111318] hover:underline ${
                      content.category === cat ? 'font-semibold text-[#B91C1C]' : ''
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <FieldLabel meta={`${content.headline.length} অক্ষর`}>
                {isQuoteCutout ? 'বক্তব্য / মূল উক্তি' : 'শিরোনাম (মূল লেখা)'}
              </FieldLabel>
              <textarea
                rows={3}
                value={content.headline}
                onChange={(e) => onUpdateContent({ headline: e.target.value })}
                placeholder={
                  isQuoteCutout
                    ? 'বক্তার মূল বক্তব্য এখানে লিখুন...'
                    : 'এখানে খবরের মূল শিরোনাম লিখুন...'
                }
                className="w-full resize-none rounded-md border border-[#D4D9E2] bg-white px-2.5 py-2 text-[14px] font-medium leading-snug text-[#111318] focus:border-[#B91C1C] focus:outline-none"
              />
            </div>

            <div>
              <FieldLabel meta={`${content.summary.length} অক্ষর`}>
                {isQuoteCutout ? 'বক্তার পদবি / পরিচয়' : 'সংক্ষিপ্ত লেখা (সাব-টেক্সট)'}
              </FieldLabel>
              <textarea
                rows={2}
                value={content.summary}
                onChange={(e) => onUpdateContent({ summary: e.target.value })}
                placeholder={
                  isQuoteCutout
                    ? 'যেমন: আহ্বায়ক, জাতীয় নাগরিক পার্টি'
                    : 'শিরোনামের নিচে ছোট করে বিস্তারিত লিখুন...'
                }
                className="w-full resize-none rounded-md border border-[#D4D9E2] bg-white px-2.5 py-1.5 text-[13px] leading-snug text-[#111318] focus:border-[#B91C1C] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <FieldLabel>তারিখ</FieldLabel>
                <input
                  type="text"
                  value={content.dateText}
                  onChange={(e) => onUpdateContent({ dateText: e.target.value })}
                  className="w-full rounded-md border border-[#D4D9E2] bg-white px-2.5 py-1.5 text-[12px] text-[#111318] focus:border-[#B91C1C] focus:outline-none"
                />
              </div>
              <div>
                <FieldLabel>
                  {isQuoteCutout ? 'বক্তার নাম' : 'প্রতিবেদক / উৎস'}
                </FieldLabel>
                <input
                  type="text"
                  value={content.sourceLabel}
                  onChange={(e) => onUpdateContent({ sourceLabel: e.target.value })}
                  placeholder={isQuoteCutout ? 'বক্তার নাম লিখুন' : 'নিজস্ব প্রতিবেদক'}
                  className="w-full rounded-md border border-[#D4D9E2] bg-white px-2.5 py-1.5 text-[12px] text-[#111318] focus:border-[#B91C1C] focus:outline-none"
                />
              </div>
            </div>

            <SliderField
              label="শিরোনামের ফন্ট সাইজ"
              min={0.78}
              max={1.32}
              step={0.02}
              value={state.headlineScale}
              displayValue={`${Math.round(state.headlineScale * 100)}%`}
              onChange={(headlineScale) => onUpdateState({ headlineScale })}
            />
          </SectionBlock>

          <SectionBlock
            title="নিউজ ছবি ও ফ্রেমিং"
            action={
              <button
                type="button"
                onClick={() =>
                  onUpdateState({ imageZoom: 1, imageOffsetX: 0, imageOffsetY: 0 })
                }
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#5A6270] hover:text-[#111318]"
              >
                <RotateCcw className="h-3 w-3" />
                রিসেট
              </button>
            }
          >
            <UploadBox
              label="খবরের ছবি আপলোড করুন"
              accept="image/*,.jpg,.jpeg,.png,.webp,.gif"
              hint="যেকোনো স্থানে ক্লিক করুন বা ছবি ড্র্যাগ করে ছেড়ে দিন"
              previewUrl={state.imageUrl.startsWith('blob:') ? state.imageUrl : null}
              fileName={
                uploadedPhotoName ||
                (state.imageUrl.startsWith('blob:') ? 'আপলোডকৃত ছবি সক্রিয়' : null)
              }
              onFile={handlePhotoUpload}
              onClear={
                state.imageUrl.startsWith('blob:') ? handleClearUploadedPhoto : undefined
              }
            />

            {/* Dual-Engine Studio Image Tools: BG Removal, Touch-Up Brush & HD Enhance */}
            <div className="space-y-2.5 rounded-md border border-[#E6E9EF] bg-[#F8F9FB] p-2.5">
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <span className="text-[11px] font-medium text-[#4A5260]">ব্যাকগ্রাউন্ড রিমুভ মোড</span>
                  <span className="text-[10px] text-[#6B7380]">
                    {bgEngine === 'studio' ? 'সবচেয়ে নিখুঁত (প্রথমবার লোড হতে সময় লাগে)' : 'দ্রুত ও হালকা (মোবাইলে সেরা)'}
                  </span>
                </div>
                <SegmentedChoice<BgRemoveEngine>
                  value={bgEngine}
                  onChange={setBgEngine}
                  options={[
                    { value: 'fast', label: 'দ্রুত পোর্ট্রেট AI' },
                    { value: 'studio', label: 'নিখুঁত Studio AI' },
                  ]}
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={bgBusy || hdBusy}
                  onClick={() => handleRemoveBackground()}
                  className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[#111318] bg-[#111318] px-2.5 py-2 text-[12px] font-semibold text-white transition-colors hover:bg-[#272D38] disabled:opacity-55"
                >
                  {bgBusy ? (
                    <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
                  ) : bgEngine === 'studio' ? (
                    <Sparkles className="h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <Eraser className="h-3.5 w-3.5 shrink-0" />
                  )}
                  <span className="truncate">ব্যাকগ্রাউন্ড রিমুভ</span>
                </button>
                <button
                  type="button"
                  disabled={hdBusy || bgBusy}
                  onClick={handleEnhanceHD}
                  className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[#CFD5DF] bg-white px-2.5 py-2 text-[12px] font-semibold text-[#111318] transition-colors hover:bg-[#F4F5F7] disabled:opacity-55"
                >
                  {hdBusy ? (
                    <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
                  ) : (
                    <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />
                  )}
                  <span className="truncate">ছবি HD করুন</span>
                </button>
              </div>

              {bgBusy && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-[#4A5260]">
                    <span className="truncate">{bgStage || 'প্রসেস হচ্ছে...'}</span>
                    <span className="ml-2 shrink-0 font-mono tabular-nums">{bgProgress}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E4E7EC]">
                    <div
                      className="h-full bg-[#B91C1C] transition-all duration-150"
                      style={{ width: `${bgProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {bgStatus && !bgBusy && (
                <p
                  className={`rounded px-2 py-1.5 text-[11px] leading-snug ${
                    bgStatus.tone === 'ok'
                      ? 'bg-[#E9F7F1] text-[#0B5D41]'
                      : 'bg-[#FEF3C7] text-[#92400E]'
                  }`}
                >
                  {bgStatus.text}
                </p>
              )}

              {!bgBusy && !hdBusy && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={handleOpenRefine}
                    className="inline-flex items-center gap-1.5 rounded border border-[#CFD5DF] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#111318] transition-colors hover:border-[#B91C1C] hover:text-[#B91C1C]"
                  >
                    <Paintbrush className="h-3 w-3" />
                    ব্রাশ দিয়ে ঠিক করুন
                  </button>

                  {originalImageUrl && (
                    <button
                      type="button"
                      onClick={handleRestoreOriginal}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#5A6270] underline-offset-2 hover:text-[#B91C1C] hover:underline"
                    >
                      <Undo2 className="h-3 w-3" />
                      মূল ছবিতে ফিরুন
                    </button>
                  )}
                </div>
              )}
            </div>

            <div>
              <FieldLabel>স্যাম্পল নিউজ ছবি</FieldLabel>
              <div className="grid grid-cols-4 gap-1.5">
                {SAMPLE_PHOTOS.map((sp) => {
                  const active = state.imageUrl === sp.url;
                  return (
                    <button
                      key={sp.id}
                      type="button"
                      onClick={() => {
                        setUploadedPhotoName(null);
                        setOriginalImageUrl(null);
                        onUpdateState({
                          imageUrl: sp.url,
                          imageZoom: 1,
                          imageOffsetX: 0,
                          imageOffsetY: 0,
                        });
                      }}
                      title={sp.label}
                      className={`overflow-hidden rounded border transition-all ${
                        active
                          ? 'border-[#B91C1C] ring-1 ring-[#B91C1C]'
                          : 'border-[#DCE0E8] hover:border-[#9AA3B2]'
                      }`}
                    >
                      <img
                        src={sp.url}
                        alt={sp.label}
                        referrerPolicy="no-referrer"
                        className="h-11 w-full object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            <SliderField
              label="ছবি জুম"
              min={1}
              max={2.1}
              step={0.05}
              value={state.imageZoom}
              displayValue={`${state.imageZoom.toFixed(2)}×`}
              onChange={(imageZoom) => onUpdateState({ imageZoom })}
            />
            <div className="grid grid-cols-2 gap-3">
              <SliderField
                label="ডান-বাম পজিশন"
                min={-1}
                max={1}
                step={0.05}
                value={state.imageOffsetX}
                displayValue={`${Math.round(state.imageOffsetX * 100)}`}
                onChange={(imageOffsetX) => onUpdateState({ imageOffsetX })}
              />
              <SliderField
                label="উপর-নিচ পজিশন"
                min={-1}
                max={1}
                step={0.05}
                value={state.imageOffsetY}
                displayValue={`${Math.round(state.imageOffsetY * 100)}`}
                onChange={(imageOffsetY) => onUpdateState({ imageOffsetY })}
              />
            </div>
          </SectionBlock>

          <SectionBlock title="কালার, বাংলা ফন্ট ও অপশন">
            <BrandColorControls
              brand={brand}
              onUpdate={onUpdateBrand}
              onFontLoaded={(family) => {
                setFontVersion((v) => v + 1);
                onNotify(`“${family}” ফন্ট কার্ডে যুক্ত হয়েছে।`);
              }}
            />
            <div className="mt-2 space-y-1.5 border-t border-[#ECEFF3] pt-3">
              <ToggleRow
                label="লাইক · কমেন্ট · শেয়ার বার"
                checked={state.showSocialBar}
                onChange={(showSocialBar) => onUpdateState({ showSocialBar })}
              />
              <ToggleRow
                label="ক্যাটাগরি দেখাও"
                checked={state.showCategory}
                onChange={(showCategory) => onUpdateState({ showCategory })}
              />
              <ToggleRow
                label="সংক্ষিপ্ত লেখা দেখাও"
                checked={state.showSummary}
                onChange={(showSummary) => onUpdateState({ showSummary })}
              />
              <ToggleRow
                label="তারিখ দেখাও"
                checked={state.showDate}
                onChange={(showDate) => onUpdateState({ showDate })}
              />
              <ToggleRow
                label="ওয়েব ঠিকানা দেখাও"
                checked={state.showFooterUrl}
                onChange={(showFooterUrl) => onUpdateState({ showFooterUrl })}
              />
            </div>
          </SectionBlock>
        </aside>

        {/* Main Preview Stage + Template Strip */}
        <main className="flex min-w-0 flex-1 flex-col bg-[#ECEEF2] lg:h-full">
          {/* Quiet Canvas Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DFE3EA] bg-[#F5F6F8] px-5 py-2.5">
            <div className="flex items-center gap-3">
              <span className="text-[13px] font-semibold text-[#111318]">
                {PHOTO_TEMPLATES.find((t) => t.id === state.templateId)?.name}
              </span>
              <span className="text-[#CBD2DC]" aria-hidden="true">·</span>
              <span className="font-mono text-[12px] tabular-nums text-[#5A6270]">
                {dims.width}×{dims.height} px
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <SegmentedChoice<PhotoAspectRatio>
                value={state.aspectRatio}
                onChange={(aspectRatio) => onUpdateState({ aspectRatio })}
                options={[
                  { value: '1:1', label: '১:১ স্কয়ার' },
                  { value: '4:5', label: '৪:৫ পোর্ট্রেট' },
                  { value: '16:9', label: '১৬:৯ ব্লগার' },
                ]}
              />
              <SegmentedChoice<'png' | 'jpeg'>
                value={state.exportFormat}
                onChange={(exportFormat) => onUpdateState({ exportFormat })}
                options={[
                  { value: 'png', label: 'PNG' },
                  { value: 'jpeg', label: 'JPG' },
                ]}
              />
              <SegmentedChoice<'1' | '2'>
                value={String(state.exportScale || 2) as '1' | '2'}
                onChange={(v) => onUpdateState({ exportScale: v === '2' ? 2 : 1 })}
                options={[
                  { value: '1', label: '১×' },
                  { value: '2', label: '২× HD' },
                ]}
              />
              <button
                type="button"
                onClick={onSavePreset}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#CFD5DF] bg-white px-3 py-1.5 text-[12px] font-medium text-[#111318] transition-colors hover:bg-[#F4F5F7] whitespace-nowrap shrink-0"
              >
                <Bookmark className="h-3.5 w-3.5" />
                প্রিসেট সেভ
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#B91C1C] px-3.5 py-1.5 text-[12px] font-semibold text-white transition-colors hover:bg-[#991B1B] whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5" />
                ডাউনলোড
              </button>
            </div>
          </div>

          {/* Live Canvas Center */}
          <div className="flex flex-1 items-center justify-center overflow-auto p-6">
            <canvas
              ref={canvasRef}
              width={dims.width}
              height={dims.height}
              className="max-h-[min(60vh,560px)] max-w-full rounded-[4px] bg-white shadow-[0_12px_36px_-12px_rgba(17,19,24,0.28)]"
            />
          </div>

          {/* Template Gallery Strip (10 Templates) */}
          <div className="border-t border-[#DFE3EA] bg-white px-5 py-3">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-[12px] font-semibold text-[#111318]">
                ফটো কার্ড টেমপ্লেট বাছাই করুন ({PHOTO_TEMPLATES.length}টি ডিজাইন)
              </h2>
              <span className="text-[11px] text-[#6B7380]">
                যেকোনো একটি সিলেক্ট করলে আপনার লোগো ও লেখা অটোমেটিক বসে যাবে
              </span>
            </div>
            <div className="studio-scroll flex gap-2.5 overflow-x-auto pb-1">
              {PHOTO_TEMPLATES.map((tpl) => {
                const active = state.templateId === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => selectTemplate(tpl.id)}
                    className={`group flex w-[132px] shrink-0 flex-col rounded-md border p-1.5 text-left transition-all duration-150 focus-visible:outline-2 focus-visible:outline-[#B91C1C] ${
                      active
                        ? 'border-[#B91C1C] bg-[#B91C1C]/[0.04]'
                        : 'border-[#E2E5EB] bg-[#F8F9FB] hover:border-[#9AA3B2] hover:bg-white'
                    }`}
                  >
                    <PhotoTemplateThumb id={tpl.id} primary={brand.primaryColor} />
                    <div className="mt-1.5 flex items-center justify-between gap-1">
                      <span
                        className={`truncate text-[12px] font-semibold ${
                          active ? 'text-[#B91C1C]' : 'text-[#111318]'
                        }`}
                      >
                        {tpl.name}
                      </span>
                    </div>
                    <span className="truncate text-[10px] text-[#6B7380]">
                      {tpl.subtitle}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </main>

        <CutoutRefineModal
          open={refineOpen}
          currentImageUrl={state.imageUrl}
          originalImageUrl={originalImageUrl}
          cropRect={cutoutCropRect}
          onApply={handleApplyRefine}
          onClose={() => setRefineOpen(false)}
        />
      </div>
    );
  }
);

PhotoCardStudio.displayName = 'PhotoCardStudio';
