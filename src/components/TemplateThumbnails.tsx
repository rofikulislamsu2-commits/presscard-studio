import React from 'react';
import { PhotoTemplateId, VideoTemplateId } from '../types/studio';

interface PhotoThumbProps {
  id: PhotoTemplateId;
  primary: string;
}

export const PhotoTemplateThumb: React.FC<PhotoThumbProps> = React.memo(({ id, primary }) => {
  switch (id) {
    case 'news-split-teal':
    case 'news-split-maroon':
    case 'news-split-navy': {
      const panelColor =
        id === 'news-split-teal'
          ? '#035D53'
          : id === 'news-split-maroon'
            ? '#5E0D17'
            : '#0B2850';
      return (
        <div className="relative flex h-14 w-full flex-col overflow-hidden rounded border border-[#DCE0E8] bg-[#F6F8FA]">
          {/* Lower gradient band */}
          <div
            className="absolute inset-x-0 bottom-0 h-[56%]"
            style={{
              background: `linear-gradient(180deg, ${panelColor} 0%, #05090F 150%)`,
            }}
          />
          {/* Top header row */}
          <div className="relative z-10 flex items-center justify-between px-1.5 pt-1">
            <div className="h-1.5 w-6 rounded-sm bg-[#0F172A]" />
            <div className="h-2 w-6 rounded-[2px] border border-[#9AA3B2] bg-white" />
          </div>
          {/* Overlapping white-framed photo */}
          <div className="relative z-10 mx-1.5 mt-1 h-6 rounded-[3px] border border-white bg-[#404A59]" />
          {/* Two-tone centered headline */}
          <div className="relative z-10 mt-1 flex flex-col items-center gap-0.5 px-2">
            <div className="h-1 w-11/12 rounded-sm bg-[#FFE14D]" />
            <div className="h-1 w-2/3 rounded-sm bg-white" />
          </div>
          {/* Bottom social bar */}
          <div className="relative z-10 mt-auto flex items-center justify-between border-t border-white/15 px-1.5 py-0.5">
            <div className="h-1 w-5 rounded-sm bg-white/70" />
            <div className="h-1.5 w-7 rounded-[2px] bg-white/25" />
          </div>
        </div>
      );
    }
    case 'quote-cutout':
      return (
        <div className="relative h-14 w-full overflow-hidden rounded border border-[#D4DAE3] bg-[#F5F7F9] p-1">
          <div className="relative h-full w-full rounded-[4px] border border-[#C6CDD8] bg-white/70 p-1">
            {/* Top-left date + top-right logo */}
            <div className="flex items-center justify-between">
              <div className="h-0.5 w-6 bg-[#475569]" />
              <div className="h-1.5 w-5 rounded-sm bg-[#0F172A]" />
            </div>
            {/* Right-aligned colored quote lines */}
            <div className="mt-1.5 ml-auto flex w-3/5 flex-col items-end gap-0.5">
              <div className="h-1 w-full rounded-sm" style={{ background: primary }} />
              <div className="h-1 w-11/12 rounded-sm" style={{ background: primary }} />
              <div className="h-1 w-3/4 rounded-sm" style={{ background: primary }} />
              <div className="mt-0.5 h-[1px] w-4/5 bg-[#111827]" />
              <div className="h-1 w-7 rounded-sm bg-[#111827]" />
            </div>
          </div>
          {/* Bottom-left overlapping portrait silhouette */}
          <div className="absolute bottom-0 left-1 flex flex-col items-center">
            <div className="h-3.5 w-3.5 rounded-full bg-[#334155]" />
            <div className="-mt-0.5 h-4 w-7 rounded-t-full bg-[#1E3A8A]" />
          </div>
        </div>
      );
    case 'classic-scrim':
      return (
        <div className="relative h-14 w-full overflow-hidden rounded bg-[#272D38]">
          <div className="absolute right-1.5 top-1.5 h-2 w-6 rounded-sm bg-white/90" />
          <div className="absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-black/90 to-transparent" />
          <div className="absolute bottom-2.5 left-1.5 right-3 h-1.5 rounded-sm bg-white" />
          <div className="absolute bottom-1 left-1.5 right-7 h-1 rounded-sm bg-white/60" />
          <div className="absolute inset-x-0 bottom-0 h-1" style={{ background: primary }} />
        </div>
      );
    case 'breaking-frame':
      return (
        <div className="relative h-14 w-full overflow-hidden rounded p-1" style={{ background: primary }}>
          <div className="flex h-full w-full flex-col overflow-hidden rounded-[2px] bg-white">
            <div className="relative h-3/5 bg-[#2A3240]">
              <div className="absolute right-1 top-1 h-1.5 w-4 rounded-sm bg-white/90" />
            </div>
            <div className="relative flex flex-1 flex-col justify-center gap-1 px-1.5">
              <div className="absolute -top-1.5 left-1.5 h-2 w-5 rounded-[2px]" style={{ background: primary }} />
              <div className="h-1.5 w-4/5 rounded-sm bg-[#111318]" />
              <div className="h-1 w-3/5 rounded-sm bg-[#9AA3B2]" />
            </div>
          </div>
        </div>
      );
    case 'editorial-split':
      return (
        <div className="flex h-14 w-full flex-col gap-1 overflow-hidden rounded border border-[#DCE0E8] bg-white p-1.5">
          <div className="flex items-center justify-between border-b border-[#E5E8EE] pb-0.5">
            <div className="h-1.5 w-5 rounded-sm" style={{ background: primary }} />
            <div className="h-1 w-4 rounded-sm bg-[#CBD2DC]" />
          </div>
          <div className="h-5 w-full rounded-[2px] bg-[#2D3645]" />
          <div className="h-1.5 w-11/12 rounded-sm bg-[#111318]" />
          <div className="h-1 w-3/4 rounded-sm bg-[#9AA3B2]" />
        </div>
      );
    case 'quote-card':
      return (
        <div className="relative flex h-14 w-full flex-col justify-between overflow-hidden rounded border border-[#DCE0E8] bg-white p-1.5">
          <div className="absolute inset-x-0 top-0 h-1" style={{ background: primary }} />
          <div className="mt-1 flex items-start gap-1">
            <span className="font-serif text-base leading-none font-bold" style={{ color: primary }}>“</span>
            <div className="mt-1 flex-1 space-y-1">
              <div className="h-1.5 w-full rounded-sm bg-[#111318]" />
              <div className="h-1.5 w-4/5 rounded-sm bg-[#111318]" />
            </div>
          </div>
          <div className="flex items-center gap-1.5 border-t border-[#E5E8EE] pt-1">
            <div className="h-3.5 w-3.5 rounded-full bg-[#2D3645]" style={{ outline: `1.5px solid ${primary}` }} />
            <div className="h-1 w-10 rounded-sm bg-[#9AA3B2]" />
          </div>
        </div>
      );
    case 'cinematic-center':
      return (
        <div className="relative flex h-14 w-full flex-col items-center justify-center gap-1 overflow-hidden rounded bg-[#1C212A] p-2">
          <div className="absolute top-1.5 h-1.5 w-5 rounded-sm bg-white/80" />
          <div className="mt-1.5 h-1.5 w-4 rounded-[2px]" style={{ background: primary }} />
          <div className="h-1.5 w-4/5 rounded-sm bg-white" />
          <div className="h-1 w-3/5 rounded-sm bg-white/60" />
          <div className="h-0.5 w-4 rounded-sm" style={{ background: primary }} />
        </div>
      );
    case 'dual-border':
      return (
        <div className="relative h-14 w-full overflow-hidden rounded border border-[#DCE0E8] bg-white p-1.5">
          <div className="relative mb-1.5 h-6 w-full">
            <div className="absolute inset-0 translate-x-0.5 translate-y-0.5 rounded-[1px]" style={{ background: primary }} />
            <div className="absolute inset-0 rounded-[1px] bg-[#2B3340]" />
          </div>
          <div className="h-1.5 w-4/5 rounded-sm bg-[#111318]" />
          <div className="mt-1 h-1 w-3/5 rounded-sm bg-[#9AA3B2]" />
        </div>
      );
    case 'blog-landscape':
      return (
        <div className="relative flex h-14 w-full overflow-hidden rounded bg-[#0F131A]">
          <div className="absolute inset-x-0 top-0 h-1" style={{ background: primary }} />
          <div className="flex w-3/5 flex-col justify-center gap-1 p-1.5">
            <div className="h-1.5 w-4 rounded-[2px]" style={{ background: primary }} />
            <div className="h-1.5 w-full rounded-sm bg-white" />
            <div className="h-1 w-4/5 rounded-sm bg-white/60" />
          </div>
          <div className="w-2/5 bg-[#334054]" />
        </div>
      );
    case 'bold-masthead':
      return (
        <div className="flex h-14 w-full flex-col gap-1 overflow-hidden rounded p-1.5" style={{ background: primary }}>
          <div className="flex items-center justify-between">
            <div className="h-1.5 w-5 rounded-sm bg-white/90" />
            <div className="h-1.5 w-3 rounded-sm bg-white/40" />
          </div>
          <div className="h-1.5 w-11/12 rounded-sm bg-white" />
          <div className="flex-1 rounded-[2px] bg-[#1F2733]" />
        </div>
      );
    case 'press-white':
      return (
        <div className="flex h-14 w-full flex-col items-center gap-1 overflow-hidden rounded border border-[#D8D3C8] bg-[#F7F5F0] p-1.5">
          <div className="h-1.5 w-6 rounded-sm bg-[#111318]" />
          <div className="h-[1px] w-full bg-[#111318]/40" />
          <div className="h-5 w-full bg-[#2F3744]" />
          <div className="h-1.5 w-4/5 rounded-sm bg-[#111318]" />
          <div className="h-1 w-1/2 rounded-sm bg-[#736F66]" />
        </div>
      );
    case 'diagonal-accent':
      return (
        <div className="relative h-14 w-full overflow-hidden rounded bg-[#2C3545]">
          <div
            className="absolute inset-x-0 bottom-0 h-8"
            style={{
              background: primary,
              clipPath: 'polygon(0 28%, 100% 0, 100% 100%, 0 100%)',
            }}
          />
          <div
            className="absolute inset-x-0 bottom-0 h-7 bg-[#0F1116]"
            style={{
              clipPath: 'polygon(0 28%, 100% 0, 100% 100%, 0 100%)',
            }}
          />
          <div className="absolute bottom-2.5 left-1.5 right-3 h-1.5 rounded-sm bg-white" />
          <div className="absolute bottom-1 left-1.5 right-6 h-1 rounded-sm bg-white/60" />
        </div>
      );
  }
});

interface VideoThumbProps {
  id: VideoTemplateId;
  primary: string;
}

export const VideoTemplateThumb: React.FC<VideoThumbProps> = React.memo(({ id, primary }) => {
  switch (id) {
    case 'framed-news':
      return (
        <div className="flex h-14 w-full flex-col overflow-hidden rounded border border-[#DCE0E8] bg-white">
          <div className="flex h-2.5 items-center justify-between border-b border-[#E5E8EE] px-1.5">
            <div className="h-1 w-4 rounded-sm" style={{ background: primary }} />
            <div className="h-1 w-2.5 rounded-sm bg-[#CBD2DC]" />
          </div>
          <div className="relative flex-1 bg-[#262E3B]">
            <div className="absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/85" />
          </div>
          <div className="space-y-0.5 px-1.5 py-1">
            <div className="h-1 w-4/5 rounded-sm bg-[#111318]" />
            <div className="h-1 w-1/2 rounded-sm bg-[#9AA3B2]" />
          </div>
          <div className="h-1.5 w-full" style={{ background: primary }} />
        </div>
      );
    case 'lower-third':
      return (
        <div className="relative h-14 w-full overflow-hidden rounded bg-[#232A36]">
          <div className="absolute left-1.5 top-1.5 h-1.5 w-5 rounded-sm bg-white/85" />
          <div className="absolute inset-x-1.5 bottom-2.5 flex h-4 overflow-hidden rounded-[2px] bg-white/95">
            <div className="h-full w-1" style={{ background: primary }} />
            <div className="flex flex-1 flex-col justify-center gap-0.5 px-1">
              <div className="h-1 w-4/5 rounded-sm bg-[#111318]" />
              <div className="h-0.5 w-3/5 rounded-sm bg-[#8A93A2]" />
            </div>
          </div>
          <div className="absolute inset-x-0 bottom-0 h-1.5" style={{ background: primary }} />
        </div>
      );
    case 'split-broadcast':
      return (
        <div className="flex h-14 w-full flex-col overflow-hidden rounded" style={{ background: primary }}>
          <div className="relative h-7 bg-[#252C38]">
            <div className="absolute right-1 top-1 h-1.5 w-4 rounded-sm bg-white/85" />
          </div>
          <div className="flex flex-1 flex-col justify-center gap-1 px-1.5">
            <div className="h-1.5 w-4/5 rounded-sm bg-white" />
            <div className="h-1 w-3/5 rounded-sm bg-white/70" />
          </div>
        </div>
      );
    case 'reels-vertical':
      return (
        <div className="flex h-14 w-full items-center justify-center rounded bg-[#141720] p-1">
          <div className="flex h-full w-8 flex-col items-center gap-0.5 rounded-[2px] bg-[#0D1016] p-0.5">
            <div className="h-1 w-4 rounded-sm bg-white/80" />
            <div className="h-1 w-6 rounded-sm bg-white" />
            <div className="w-full flex-1 rounded-[2px] border" style={{ borderColor: primary, background: '#2A3342' }} />
            <div className="h-1 w-5 rounded-sm" style={{ background: primary }} />
          </div>
        </div>
      );
    case 'breaking-banner':
      return (
        <div className="flex h-14 w-full flex-col overflow-hidden rounded">
          <div className="space-y-0.5 p-1.5" style={{ background: primary }}>
            <div className="h-1 w-4 rounded-sm bg-white/80" />
            <div className="h-1.5 w-11/12 rounded-sm bg-white" />
          </div>
          <div className="relative flex-1 bg-[#252D3A]">
            <div className="absolute bottom-1 left-1.5 right-4 h-1 rounded-sm bg-white/80" />
          </div>
          <div className="h-1.5 w-full bg-[#0D0F14]" />
        </div>
      );
  }
});
