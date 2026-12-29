export type WorkspaceTab = 'photo' | 'video' | 'brand';

export type PhotoAspectRatio = '1:1' | '4:5' | '16:9';
export type VideoAspectRatio = '16:9' | '9:16' | '4:5' | '1:1' | '4:3';

export type FontChoice = 'sans' | 'serif';

export type LogoBacking = 'none' | 'white' | 'dark';

export type PhotoTemplateId =
  | 'news-split-teal'
  | 'news-split-maroon'
  | 'news-split-navy'
  | 'quote-cutout'
  | 'classic-scrim'
  | 'breaking-frame'
  | 'editorial-split'
  | 'quote-card'
  | 'cinematic-center'
  | 'dual-border'
  | 'blog-landscape'
  | 'bold-masthead'
  | 'press-white'
  | 'diagonal-accent';

export type VideoTemplateId =
  | 'framed-news'
  | 'lower-third'
  | 'split-broadcast'
  | 'reels-vertical'
  | 'breaking-banner';

export type EntranceAnimation = 'none' | 'slide-up' | 'fade';

export type VideoFitMode = 'cover' | 'contain';

export type VideoFilterPreset =
  | 'none'
  | 'vivid'
  | 'cinematic'
  | 'bw'
  | 'warm'
  | 'cool'
  | 'news';

export interface ColorTheme {
  id: string;
  name: string;
  primary: string;
  surface: string;
  text: string;
  mutedText: string;
  onPrimary: string;
}

export interface BrandKit {
  siteName: string;
  siteUrl: string;
  tagline: string;
  logoDataUrl: string | null;
  logoBacking: LogoBacking;
  logoScale: number; // 0.6 to 1.6
  primaryColor: string;
  surfaceColor: string;
  textColor: string;
  onPrimaryColor: string;
  highlightColor: string;
  fontChoice: FontChoice;
  fontFamily: string;
}

export interface NewsContent {
  category: string;
  headline: string;
  summary: string;
  dateText: string;
  sourceLabel: string;
  tickerText: string;
}

export interface PhotoCardState {
  templateId: PhotoTemplateId;
  aspectRatio: PhotoAspectRatio;
  imageUrl: string;
  imageZoom: number; // 1 to 2.2
  imageOffsetX: number; // -1 to 1
  imageOffsetY: number; // -1 to 1
  headlineScale: number; // 0.75 to 1.35
  showDate: boolean;
  showCategory: boolean;
  showSummary: boolean;
  showFooterUrl: boolean;
  showSocialBar: boolean;
  logoPosition: 'top-right' | 'top-left';
  scrimOpacity: number; // 0.3 to 0.95
  exportFormat: 'png' | 'jpeg';
  exportScale: 1 | 2;
  hdEnhance: boolean;
}

export interface VideoCardState {
  templateId: VideoTemplateId;
  aspectRatio: VideoAspectRatio;
  videoUrl: string | null;
  videoName: string | null;
  demoImageUrl: string;
  videoFit: VideoFitMode;
  headlineScale: number; // 0.75 to 1.35
  showDate: boolean;
  showCategory: boolean;
  showSummary: boolean;
  showTicker: boolean;
  showFooterUrl: boolean;
  entrance: EntranceAnimation;
  muted: boolean;
  logoPosition: 'top-right' | 'top-left';
  // Video editing controls (defaulted gracefully for saved state)
  videoZoom?: number; // 1 to 2.5
  videoOffsetX?: number; // -1 to 1
  videoOffsetY?: number; // -1 to 1
  videoFlipX?: boolean;
  playbackSpeed?: number; // 0.5 to 2
  filterPreset?: VideoFilterPreset;
  brightness?: number; // 0.6 to 1.5
  contrast?: number; // 0.6 to 1.5
  saturation?: number; // 0 to 2
  trimStart?: number; // seconds
  trimEnd?: number; // seconds (0 = full duration)
  videoVolume?: number; // 0 to 1
  voiceUrl?: string | null;
  voiceName?: string | null;
  voiceVolume?: number; // 0 to 1
}

export interface SavedPreset {
  id: string;
  name: string;
  mode: 'photo' | 'video';
  templateId: PhotoTemplateId | VideoTemplateId;
  aspectRatio: PhotoAspectRatio | VideoAspectRatio;
  primaryColor: string;
  surfaceColor: string;
  textColor: string;
  onPrimaryColor: string;
  highlightColor?: string;
  fontChoice: FontChoice;
  fontFamily?: string;
  createdAt: string;
}

export interface PhotoTemplateMeta {
  id: PhotoTemplateId;
  name: string;
  subtitle: string;
  recommendedRatio: PhotoAspectRatio;
  prefersLightSurface: boolean;
}

export interface VideoTemplateMeta {
  id: VideoTemplateId;
  name: string;
  subtitle: string;
  recommendedRatio: VideoAspectRatio;
}

export interface SamplePhoto {
  id: string;
  label: string;
  url: string;
  sampleCategory: string;
  sampleHeadline: string;
  sampleSummary: string;
}
