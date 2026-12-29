import {
  BrandKit,
  ColorTheme,
  NewsContent,
  PhotoAspectRatio,
  PhotoCardState,
  PhotoTemplateMeta,
  SamplePhoto,
  SavedPreset,
  VideoAspectRatio,
  VideoCardState,
  VideoFilterPreset,
  VideoTemplateMeta,
} from '../types/studio';

export const SAMPLE_PHOTOS: SamplePhoto[] = [
  {
    id: 'dhaka-bridge',
    label: 'সেতু ও শহর',
    url: '/src/assets/images/news_dhaka_city_1798523755295.jpg',
    sampleCategory: 'বাংলাদেশ',
    sampleHeadline: 'সন্ধ্যায় নতুন সেতুতে আলোকসজ্জা, যান চলাচলে এসেছে নতুন গতি',
    sampleSummary: 'নদীর দুই পাড়ের মানুষের যাতায়াত সহজ হওয়ায় স্থানীয় ব্যবসা ও অর্থনীতিতে ইতিবাচক প্রভাব পড়েছে।',
  },
  {
    id: 'cricket-stadium',
    label: 'ক্রিকেট স্টেডিয়াম',
    url: '/src/assets/images/news_stadium_cricket_1798523755966.jpg',
    sampleCategory: 'খেলাধুলা',
    sampleHeadline: 'রুদ্ধশ্বাস লড়াই শেষে জয়ের হাসি, মাঠে দর্শকদের উল্লাস',
    sampleSummary: 'শেষ ওভারের নাটকীয়তায় অসাধারণ ব্যাটিংয়ে দলকে জয়ের বন্দরে পৌঁছে দিলেন তরুণ ব্যাটার।',
  },
  {
    id: 'newsroom-tech',
    label: 'নিউজরুম ডেস্ক',
    url: '/src/assets/images/news_tech_studio_1798523756469.jpg',
    sampleCategory: 'তথ্যপ্রযুক্তি',
    sampleHeadline: 'ডিজিটাল সাংবাদিকতায় দ্রুতগতির ভিজ্যুয়াল কার্ডের ব্যবহার বাড়ছে',
    sampleSummary: 'সোশ্যাল মিডিয়া ও ব্লগার পোর্টালে পাঠকদের দৃষ্টি আকর্ষণে পরিষ্কার শিরোনাম ও ব্র্যান্ড লোগো এখন অপরিহার্য।',
  },
  {
    id: 'press-portrait',
    label: 'সংবাদ সম্মেলন',
    url: '/src/assets/images/news_press_portrait_1798523755546.jpg',
    sampleCategory: 'মতামত',
    sampleHeadline: 'সত্য ও নির্ভুল তথ্য পৌঁছে দেওয়াই আধুনিক গণমাধ্যমের সবচেয়ে বড় দায়িত্ব',
    sampleSummary: 'ঢাকায় আয়োজিত বার্ষিক সংবাদ সম্মেলনে গণমাধ্যমকর্মীদের প্রতি এমন আহ্বান জানান বিশিষ্ট বক্তা।',
  },
];

export const COLOR_THEMES: ColorTheme[] = [
  {
    id: 'islah-teal',
    name: 'টিল গ্রিন',
    primary: '#035D53',
    surface: '#FFFFFF',
    text: '#111318',
    mutedText: '#4B5563',
    onPrimary: '#FFFFFF',
  },
  {
    id: 'islah-maroon',
    name: 'ডিপ মেরুন',
    primary: '#5E0D17',
    surface: '#FFFFFF',
    text: '#1F1216',
    mutedText: '#5C444B',
    onPrimary: '#FFFFFF',
  },
  {
    id: 'islah-navy',
    name: 'নেভি ব্লু',
    primary: '#0B2850',
    surface: '#FFFFFF',
    text: '#0F172A',
    mutedText: '#475569',
    onPrimary: '#FFFFFF',
  },
  {
    id: 'press-crimson',
    name: 'লাল ব্রেকিং',
    primary: '#B91C1C',
    surface: '#FFFFFF',
    text: '#111318',
    mutedText: '#4B5563',
    onPrimary: '#FFFFFF',
  },
  {
    id: 'bangla-emerald',
    name: 'সবুজ বাংলা',
    primary: '#0F6B46',
    surface: '#FFFFFF',
    text: '#0F1A14',
    mutedText: '#46584E',
    onPrimary: '#FFFFFF',
  },
  {
    id: 'broadcast-navy',
    name: 'নীল ব্রডকাস্ট',
    primary: '#1D4ED8',
    surface: '#0F172A',
    text: '#F8FAFC',
    mutedText: '#CBD5E1',
    onPrimary: '#FFFFFF',
  },
  {
    id: 'editorial-charcoal',
    name: 'চারকোল প্রেস',
    primary: '#18181B',
    surface: '#FBF9F5',
    text: '#18181B',
    mutedText: '#52525B',
    onPrimary: '#FFFFFF',
  },
  {
    id: 'amber-gold',
    name: 'সোনালি এডিটর',
    primary: '#B45309',
    surface: '#141312',
    text: '#FAF8F5',
    mutedText: '#D6D3CD',
    onPrimary: '#FFFFFF',
  },
  {
    id: 'deep-maroon',
    name: 'মেরুন ক্লাসিক',
    primary: '#881337',
    surface: '#FFFFFF',
    text: '#1F1216',
    mutedText: '#5C444B',
    onPrimary: '#FFFFFF',
  },
];

export const PHOTO_TEMPLATES: PhotoTemplateMeta[] = [
  {
    id: 'news-split-teal',
    name: 'টিল নিউজ কার্ড',
    subtitle: 'সবুজ নিচের প্যানেল ও হলুদ শিরোনাম',
    recommendedRatio: '1:1',
    prefersLightSurface: true,
  },
  {
    id: 'news-split-maroon',
    name: 'মেরুন নিউজ কার্ড',
    subtitle: 'মেরুন প্যানেল ও লাইক-শেয়ার বার',
    recommendedRatio: '1:1',
    prefersLightSurface: true,
  },
  {
    id: 'news-split-navy',
    name: 'নেভি নিউজ কার্ড',
    subtitle: 'নেভি ব্লু প্যানেল ও তারিখের বক্স',
    recommendedRatio: '1:1',
    prefersLightSurface: true,
  },
  {
    id: 'quote-cutout',
    name: 'উক্তি ও কাটআউট',
    subtitle: 'ব্যাকগ্রাউন্ড রিমুভ বক্তার ছবি ও উক্তি',
    recommendedRatio: '1:1',
    prefersLightSurface: true,
  },
  {
    id: 'classic-scrim',
    name: 'ক্লাসিক স্ক্রিম',
    subtitle: 'পূর্ণ ছবি ও নিচে গাঢ় শিরোনাম',
    recommendedRatio: '1:1',
    prefersLightSurface: false,
  },
  {
    id: 'breaking-frame',
    name: 'ব্রেকিং ফ্রেম',
    subtitle: 'লাল বর্ডার ও সাদা হেডলাইন বক্স',
    recommendedRatio: '1:1',
    prefersLightSurface: true,
  },
  {
    id: 'editorial-split',
    name: 'ম্যাগাজিন স্প্লিট',
    subtitle: 'উপরে ছবি, নিচে পরিষ্কার লেখা',
    recommendedRatio: '4:5',
    prefersLightSurface: true,
  },
  {
    id: 'quote-card',
    name: 'উদ্ধৃতি কার্ড',
    subtitle: 'বক্তব্য ও গোল বক্তার ছবি',
    recommendedRatio: '1:1',
    prefersLightSurface: true,
  },
  {
    id: 'cinematic-center',
    name: 'সিনেমাটিক সেন্টার',
    subtitle: 'মাঝে সাজানো বড় শিরোনাম',
    recommendedRatio: '4:5',
    prefersLightSurface: false,
  },
  {
    id: 'dual-border',
    name: 'ডুয়েল অ্যাকসেন্ট',
    subtitle: 'চারদিকে ফ্রেম ও কোণে ব্যাজ',
    recommendedRatio: '1:1',
    prefersLightSurface: true,
  },
  {
    id: 'blog-landscape',
    name: 'ব্লগার ব্যানার',
    subtitle: '১৬:৯ পোস্ট থাম্বনেইল ডিজাইন',
    recommendedRatio: '16:9',
    prefersLightSurface: false,
  },
  {
    id: 'bold-masthead',
    name: 'বোল্ড মাস্টহেড',
    subtitle: 'উপরে ব্র্যান্ড বার ও শিরোনাম',
    recommendedRatio: '1:1',
    prefersLightSurface: true,
  },
  {
    id: 'press-white',
    name: 'প্রেস পেপার',
    subtitle: 'হালকা মার্জিন ও সংবাদপত্র লুক',
    recommendedRatio: '4:5',
    prefersLightSurface: true,
  },
  {
    id: 'diagonal-accent',
    name: 'ডায়াগনাল কার্ড',
    subtitle: 'কোণাকুনি আধুনিক কালার ব্যান্ড',
    recommendedRatio: '1:1',
    prefersLightSurface: false,
  },
];

export const VIDEO_TEMPLATES: VideoTemplateMeta[] = [
  {
    id: 'framed-news',
    name: 'ফ্রেমড নিউজ রিল',
    subtitle: 'উপরে লোগো ও নিচে ফিক্সড শিরোনাম',
    recommendedRatio: '1:1',
  },
  {
    id: 'lower-third',
    name: 'টিভি লোয়ার-থার্ড',
    subtitle: 'পূর্ণ ভিডিও ও ব্রেকিং স্ট্রিপ',
    recommendedRatio: '16:9',
  },
  {
    id: 'split-broadcast',
    name: 'স্প্লিট ব্রডকাস্ট',
    subtitle: 'উপরে ভিডিও, নিচে হেডলাইন প্যানেল',
    recommendedRatio: '1:1',
  },
  {
    id: 'reels-vertical',
    name: 'রিলস / শর্টস (৯:১৬)',
    subtitle: 'ফেসবুক রিলস ও ইউটিউব শর্টস',
    recommendedRatio: '9:16',
  },
  {
    id: 'breaking-banner',
    name: 'ব্রেকিং হেডার',
    subtitle: 'উপরে বড় লাল বার ও নিচে টিকার',
    recommendedRatio: '1:1',
  },
];

export const CATEGORY_QUICK_LIST = [
  'ব্রেকিং নিউজ',
  'বাংলাদেশ',
  'আন্তর্জাতিক',
  'খেলাধুলা',
  'তথ্যপ্রযুক্তি',
  'বিনোদন',
  'অর্থনীতি',
  'মতামত',
];

export const PHOTO_DIMENSIONS: Record<PhotoAspectRatio, { width: number; height: number; label: string }> = {
  '1:1': { width: 1080, height: 1080, label: '১:১ স্কয়ার' },
  '4:5': { width: 1080, height: 1350, label: '৪:৫ পোর্ট্রেট' },
  '16:9': { width: 1280, height: 720, label: '১৬:৯ ব্লগার' },
};

export const VIDEO_DIMENSIONS: Record<VideoAspectRatio, { width: number; height: number; label: string; platform: string }> = {
  '16:9': { width: 1280, height: 720, label: '১৬:৯ YouTube', platform: 'YouTube / টিভি / ব্লগার' },
  '9:16': { width: 720, height: 1280, label: '৯:১৬ শর্টস', platform: 'YouTube Shorts / Reels / TikTok' },
  '4:5': { width: 720, height: 900, label: '৪:৫ Instagram', platform: 'Instagram / ফেসবুক পোর্ট্রেট' },
  '1:1': { width: 720, height: 720, label: '১:১ স্কয়ার', platform: 'Instagram / ফেসবুক পোস্ট' },
  '4:3': { width: 960, height: 720, label: '৪:৩ ফেসবুক', platform: 'ফেসবুক / ক্লাসিক ফিড' },
};

export function formatBengaliToday(): string {
  try {
    return new Intl.DateTimeFormat('bn-BD', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date());
  } catch {
    return '২৮ ডিসেম্বর ২০২৬';
  }
}

export const DEFAULT_BRAND_KIT: BrandKit = {
  siteName: 'দৈনিক বার্তা',
  siteUrl: 'www.dainikbarta.blogspot.com',
  tagline: 'সত্যের পথে নির্ভীক সংবাদ',
  logoDataUrl: null,
  logoBacking: 'none',
  logoScale: 1,
  primaryColor: '#035D53',
  surfaceColor: '#FFFFFF',
  textColor: '#111318',
  onPrimaryColor: '#FFFFFF',
  highlightColor: '#FFE14D',
  fontChoice: 'sans',
  fontFamily: 'Hind Siliguri',
};

export const DEFAULT_NEWS_CONTENT: NewsContent = {
  category: SAMPLE_PHOTOS[0].sampleCategory,
  headline: SAMPLE_PHOTOS[0].sampleHeadline,
  summary: SAMPLE_PHOTOS[0].sampleSummary,
  dateText: formatBengaliToday(),
  sourceLabel: 'নিজস্ব প্রতিবেদক',
  tickerText: 'সর্বশেষ সংবাদ ও ভিডিও আপডেট পেতে আমাদের ব্লগার ওয়েবসাইট ভিজিট করুন',
};

export const DEFAULT_PHOTO_STATE: PhotoCardState = {
  templateId: 'news-split-teal',
  aspectRatio: '1:1',
  imageUrl: SAMPLE_PHOTOS[0].url,
  imageZoom: 1,
  imageOffsetX: 0,
  imageOffsetY: 0,
  headlineScale: 1,
  showDate: true,
  showCategory: true,
  showSummary: false,
  showFooterUrl: true,
  showSocialBar: true,
  logoPosition: 'top-left',
  scrimOpacity: 0.78,
  exportFormat: 'png',
  exportScale: 2,
  hdEnhance: false,
};

export const VIDEO_FILTER_PRESETS: {
  id: VideoFilterPreset;
  label: string;
  brightness: number;
  contrast: number;
  saturation: number;
  extraCss: string;
}[] = [
  { id: 'none', label: 'স্বাভাবিক', brightness: 1, contrast: 1, saturation: 1, extraCss: '' },
  { id: 'vivid', label: 'উজ্জ্বল', brightness: 1.06, contrast: 1.12, saturation: 1.28, extraCss: '' },
  { id: 'news', label: 'নিউজ শার্প', brightness: 1.04, contrast: 1.16, saturation: 1.06, extraCss: '' },
  { id: 'cinematic', label: 'সিনেমাটিক', brightness: 0.96, contrast: 1.22, saturation: 0.88, extraCss: 'sepia(0.12)' },
  { id: 'warm', label: 'উষ্ণ', brightness: 1.04, contrast: 1.05, saturation: 1.15, extraCss: 'sepia(0.24)' },
  { id: 'cool', label: 'শীতল', brightness: 1.02, contrast: 1.08, saturation: 0.94, extraCss: 'hue-rotate(-14deg)' },
  { id: 'bw', label: 'সাদা-কালো', brightness: 1.02, contrast: 1.2, saturation: 0, extraCss: 'grayscale(1)' },
];

export const DEFAULT_VIDEO_STATE: VideoCardState = {
  templateId: 'framed-news',
  aspectRatio: '1:1',
  videoUrl: null,
  videoName: null,
  demoImageUrl: SAMPLE_PHOTOS[1].url,
  videoFit: 'cover',
  headlineScale: 1,
  showDate: true,
  showCategory: true,
  showSummary: true,
  showTicker: true,
  showFooterUrl: true,
  entrance: 'slide-up',
  muted: false,
  logoPosition: 'top-left',
  videoZoom: 1,
  videoOffsetX: 0,
  videoOffsetY: 0,
  videoFlipX: false,
  playbackSpeed: 1,
  filterPreset: 'none',
  brightness: 1,
  contrast: 1,
  saturation: 1,
  trimStart: 0,
  trimEnd: 0,
  videoVolume: 1,
  voiceUrl: null,
  voiceName: null,
  voiceVolume: 1,
};

export const INITIAL_SAVED_PRESETS: SavedPreset[] = [
  {
    id: 'preset-breaking',
    name: 'লাল ব্রেকিং ফ্রেম',
    mode: 'photo',
    templateId: 'breaking-frame',
    aspectRatio: '1:1',
    primaryColor: '#B91C1C',
    surfaceColor: '#FFFFFF',
    textColor: '#111318',
    onPrimaryColor: '#FFFFFF',
    fontChoice: 'sans',
    createdAt: 'ডিফল্ট',
  },
  {
    id: 'preset-editorial',
    name: 'সংবাদপত্র এডিটোরিয়াল',
    mode: 'photo',
    templateId: 'press-white',
    aspectRatio: '4:5',
    primaryColor: '#18181B',
    surfaceColor: '#FBF9F5',
    textColor: '#18181B',
    onPrimaryColor: '#FFFFFF',
    fontChoice: 'serif',
    createdAt: 'ডিফল্ট',
  },
  {
    id: 'preset-video-reels',
    name: 'বাংলা ভিডিও রিলস',
    mode: 'video',
    templateId: 'reels-vertical',
    aspectRatio: '9:16',
    primaryColor: '#0F6B46',
    surfaceColor: '#FFFFFF',
    textColor: '#0F1A14',
    onPrimaryColor: '#FFFFFF',
    fontChoice: 'sans',
    createdAt: 'ডিফল্ট',
  },
];

export function generateBloggerEmbedCss(brand: BrandKit): string {
  const familyName = brand.fontFamily || (brand.fontChoice === 'serif' ? 'Noto Serif Bengali' : 'Hind Siliguri');
  const encodedFont = encodeURIComponent(familyName).replace(/%20/g, '+');
  return `/* ${brand.siteName} — Blogger নিউজ কার্ড ও ব্র্যান্ড স্টাইল */
@import url('https://fonts.googleapis.com/css2?family=${encodedFont}:wght@400;600;700&display=swap');

:root {
  --pc-primary: ${brand.primaryColor};
  --pc-surface: ${brand.surfaceColor};
  --pc-text: ${brand.textColor};
  --pc-on-primary: ${brand.onPrimaryColor};
  --pc-highlight: ${brand.highlightColor || '#FFE14D'};
  --pc-font: '${familyName}', 'Hind Siliguri', sans-serif;
}

.pc-news-card {
  max-width: 720px;
  margin: 24px auto;
  background: var(--pc-surface);
  color: var(--pc-text);
  border: 1px solid rgba(17, 19, 24, 0.12);
  border-top: 6px solid var(--pc-primary);
  font-family: var(--pc-font);
  overflow: hidden;
  border-radius: 6px;
}

.pc-news-card img {
  width: 100%;
  display: block;
  object-fit: cover;
}

.pc-news-card-body {
  padding: 20px 24px;
}

.pc-news-kicker {
  display: inline-block;
  background: var(--pc-primary);
  color: var(--pc-on-primary);
  padding: 4px 12px;
  font-size: 14px;
  font-weight: 700;
  margin-bottom: 10px;
}

.pc-news-title {
  margin: 0 0 8px;
  font-size: 28px;
  line-height: 1.3;
  font-weight: 700;
}

.pc-news-summary {
  margin: 0 0 14px;
  font-size: 16px;
  line-height: 1.6;
  opacity: 0.85;
}

.pc-news-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-top: 1px solid rgba(17, 19, 24, 0.1);
  padding-top: 12px;
  font-size: 13px;
  opacity: 0.75;
}`;
}

export function generateBloggerPostHtml(brand: BrandKit, content: NewsContent): string {
  return `<article class="pc-news-card">
  <!-- এখানে আপনার তৈরি করা ছবির লিংক বসান -->
  <img src="IMAGE_URL_HERE" alt="${content.headline}" />
  <div class="pc-news-card-body">
    <span class="pc-news-kicker">${content.category}</span>
    <h2 class="pc-news-title">${content.headline}</h2>
    <p class="pc-news-summary">${content.summary}</p>
    <div class="pc-news-footer">
      <strong>${brand.siteName}</strong>
      <span>${content.dateText} · ${brand.siteUrl}</span>
    </div>
  </div>
</article>`;
}
