import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
import {
  Bookmark,
  Download,
  FlipHorizontal2,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Scissors,
  Square,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  BrandKit,
  EntranceAnimation,
  NewsContent,
  VideoAspectRatio,
  VideoCardState,
  VideoFilterPreset,
  VideoTemplateId,
} from '../types/studio';
import {
  CATEGORY_QUICK_LIST,
  SAMPLE_PHOTOS,
  VIDEO_DIMENSIONS,
  VIDEO_FILTER_PRESETS,
  VIDEO_TEMPLATES,
} from '../data/presets';
import { loadImageElement, renderVideoFrame } from '../utils/canvasDraw';
import {
  exportCanvasToMp4,
  isWebCodecsMp4Supported,
  seekVideoTo,
} from '../utils/mp4Exporter';
import {
  BrandColorControls,
  FieldLabel,
  SectionBlock,
  SegmentedChoice,
  SliderField,
  ToggleRow,
  UploadBox,
} from './ControlPrimitives';
import { VideoTemplateThumb } from './TemplateThumbnails';

export interface VideoStudioHandle {
  exportVideo: () => void;
}

interface VideoCardStudioProps {
  brand: BrandKit;
  content: NewsContent;
  state: VideoCardState;
  onUpdateBrand: (patch: Partial<BrandKit>) => void;
  onUpdateContent: (patch: Partial<NewsContent>) => void;
  onUpdateState: (patch: Partial<VideoCardState>) => void;
  onSavePreset: () => void;
  onNotify: (msg: string) => void;
}

function pickRecorderMime(hasAudio: boolean): { mimeType: string; ext: string } {
  if (typeof MediaRecorder === 'undefined') {
    return { mimeType: '', ext: 'mp4' };
  }
  const candidates = hasAudio
    ? [
        { mimeType: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', ext: 'mp4' },
        { mimeType: 'video/mp4;codecs=avc1,mp4a.40.2', ext: 'mp4' },
        { mimeType: 'video/mp4;codecs=avc1', ext: 'mp4' },
        { mimeType: 'video/mp4', ext: 'mp4' },
        { mimeType: 'video/webm;codecs=vp8,opus', ext: 'webm' },
        { mimeType: 'video/webm;codecs=vp9,opus', ext: 'webm' },
        { mimeType: 'video/webm', ext: 'webm' },
      ]
    : [
        { mimeType: 'video/mp4;codecs=avc1.42E01E', ext: 'mp4' },
        { mimeType: 'video/mp4;codecs=avc1', ext: 'mp4' },
        { mimeType: 'video/mp4', ext: 'mp4' },
        { mimeType: 'video/webm;codecs=vp8', ext: 'webm' },
        { mimeType: 'video/webm;codecs=vp9', ext: 'webm' },
        { mimeType: 'video/webm', ext: 'webm' },
      ];
  for (const c of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(c.mimeType)) {
        return c;
      }
    } catch {
      // ignore unsupported query
    }
  }
  return { mimeType: '', ext: 'webm' };
}

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem.toString().padStart(2, '0')}`;
}

export const VideoCardStudio = React.forwardRef<VideoStudioHandle, VideoCardStudioProps>(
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
    const videoRef = useRef<HTMLVideoElement>(null);
    const voiceAudioRef = useRef<HTMLAudioElement>(null);
    const demoImgRef = useRef<HTMLImageElement | null>(null);
    const logoImgRef = useRef<HTMLImageElement | null>(null);
    const stateRef = useRef({ brand, content, state });
    stateRef.current = { brand, content, state };

    const rafRef = useRef<number | null>(null);
    const previewStartRef = useRef<number>(performance.now());
    const recorderRef = useRef<MediaRecorder | null>(null);
    const exportCancelRef = useRef(false);
    const exportTimerRef = useRef<number | null>(null);

    // Voiceover microphone recording refs
    const micRecorderRef = useRef<MediaRecorder | null>(null);
    const micStreamRef = useRef<MediaStream | null>(null);
    const micTimerRef = useRef<number | null>(null);

    // Cached Web Audio graph for dual-track mixing during video export
    const audioCtxRef = useRef<AudioContext | null>(null);
    const videoSourceNodeRef = useRef<{ el: HTMLVideoElement; node: MediaElementAudioSourceNode; gain: GainNode } | null>(null);
    const voiceSourceNodeRef = useRef<{ el: HTMLAudioElement; node: MediaElementAudioSourceNode; gain: GainNode } | null>(null);

    const [isPlaying, setIsPlaying] = useState(true);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(6); // demo default 6s
    const [isExporting, setIsExporting] = useState(false);
    const [exportProgress, setExportProgress] = useState(0);
    const [exportedVideo, setExportedVideo] = useState<{
      url: string;
      filename: string;
      ext: string;
      sizeMb: string;
      posterUrl?: string;
    } | null>(null);
    const [isRecordingVoice, setIsRecordingVoice] = useState(false);
    const [voiceRecordSec, setVoiceRecordSec] = useState(0);
    const exportedUrlRef = useRef<string | null>(null);
    const isUsingWebCodecsRef = useRef(false);
    const videoFileRef = useRef<File | null>(null);
    const voiceFileRef = useRef<File | null>(null);
    const [videoLoadState, setVideoLoadState] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
    const [previewMuted, setPreviewMuted] = useState(true);

    const dims = VIDEO_DIMENSIONS[state.aspectRatio];
    const hasUploadedVideo = Boolean(state.videoUrl);

    const speed = state.playbackSpeed ?? 1;
    const videoZoom = state.videoZoom ?? 1;
    const videoOffsetX = state.videoOffsetX ?? 0;
    const videoOffsetY = state.videoOffsetY ?? 0;
    const videoFlipX = Boolean(state.videoFlipX);
    const filterPreset = state.filterPreset ?? 'none';
    const brightness = state.brightness ?? 1;
    const contrast = state.contrast ?? 1;
    const saturation = state.saturation ?? 1;
    const videoVolume = state.videoVolume ?? 1;
    const voiceVolume = state.voiceVolume ?? 1;
    const trimStart = Math.max(0, Math.min(state.trimStart ?? 0, Math.max(0, duration - 0.5)));
    const rawTrimEnd = state.trimEnd ?? 0;
    const trimEnd = rawTrimEnd > trimStart + 0.5 ? Math.min(rawTrimEnd, duration) : duration;
    const clipDuration = Math.max(0.5, trimEnd - trimStart);

    useEffect(() => {
      let active = true;
      loadImageElement(state.demoImageUrl).then((img) => {
        if (active) demoImgRef.current = img;
      });
      return () => {
        active = false;
      };
    }, [state.demoImageUrl]);

    useEffect(() => {
      let active = true;
      if (!brand.logoDataUrl) {
        logoImgRef.current = null;
        return;
      }
      loadImageElement(brand.logoDataUrl).then((img) => {
        if (active) logoImgRef.current = img;
      });
      return () => {
        active = false;
      };
    }, [brand.logoDataUrl]);

    // Sync playback speed & volume onto live <video> and voiceover <audio>
    // Never zero vid.volume for previewMuted (only use vid.muted!) so MediaRecorder/captureStream always records full audio!
    useEffect(() => {
      const vid = videoRef.current;
      if (vid) {
        vid.playbackRate = speed;
        vid.volume = state.muted ? 0 : Math.max(0, Math.min(1, videoVolume));
      }
      if (videoSourceNodeRef.current) {
        videoSourceNodeRef.current.gain.gain.value = state.muted ? 0 : videoVolume;
      }
    }, [speed, videoVolume, state.muted, state.videoUrl]);

    useEffect(() => {
      const aud = voiceAudioRef.current;
      if (aud) {
        aud.volume = state.muted ? 0 : Math.max(0, Math.min(1, voiceVolume));
      }
      if (voiceSourceNodeRef.current) {
        voiceSourceNodeRef.current.gain.gain.value = state.muted ? 0 : voiceVolume;
      }
    }, [voiceVolume, state.muted, state.voiceUrl]);

    // Explicitly trigger load & muted-safe autoplay whenever a new video URL is attached
    // so Android Chrome always decodes Frame 0 immediately instead of stalling at readyState 0
    useEffect(() => {
      if (!state.videoUrl) {
        setVideoLoadState('idle');
        return;
      }
      setVideoLoadState('loading');
      const vid = videoRef.current;
      if (!vid) return;
      vid.muted = true;
      vid.playsInline = true;
      try {
        vid.load();
      } catch {
        // ignore
      }
      const p = vid.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          // Wait for user interaction; metadata/loadeddata will still paint Frame 0
        });
      }
    }, [state.videoUrl]);

    // Main render loop for live canvas compositing
    useEffect(() => {
      const renderTick = () => {
        if (!isUsingWebCodecsRef.current) {
          const canvas = canvasRef.current;
          if (canvas) {
            const ctx = canvas.getContext('2d');
            if (ctx) {
            const { brand: b, content: c, state: s } = stateRef.current;
            const d = VIDEO_DIMENSIONS[s.aspectRatio];
            const vid = videoRef.current;
            const hasUploaded = Boolean(s.videoUrl);
            const usingVideo = Boolean(hasUploaded && vid && vid.readyState >= 2);
            const curSpeed = s.playbackSpeed ?? 1;
            const ts = Math.max(0, s.trimStart ?? 0);
            const rawTe = s.trimEnd ?? 0;
            const te = usingVideo
              ? rawTe > ts + 0.5
                ? Math.min(rawTe, vid!.duration || 6)
                : vid!.duration || 6
              : rawTe > ts + 0.5
              ? Math.min(rawTe, 6)
              : 6;
            const span = Math.max(0.5, te - ts);

            // Enforce trim loop during live preview
            if (usingVideo && !isExporting && vid) {
              if (vid.currentTime < ts - 0.05 || vid.currentTime >= te - 0.05) {
                vid.currentTime = ts;
                const aud = voiceAudioRef.current;
                if (aud && s.voiceUrl && !aud.paused) {
                  aud.currentTime = 0;
                }
              }
            }

            const elapsed = usingVideo
              ? Math.max(0, vid!.currentTime - ts)
              : hasUploaded
              ? 0
              : (((performance.now() - previewStartRef.current) / 1000) * curSpeed) % span;

            // Never flash the previous demo background image while an uploaded video is loading/seeking
            const mediaSource = usingVideo ? vid! : hasUploaded ? null : demoImgRef.current;

            renderVideoFrame(
              ctx,
              d.width,
              d.height,
              b,
              c,
              s,
              mediaSource,
              logoImgRef.current,
              elapsed,
              !hasUploaded
            );

            if (!hasUploaded && !isExporting && isPlaying) {
              setCurrentTime(ts + elapsed);
            }
          }
          }
        }
        rafRef.current = requestAnimationFrame(renderTick);
      };

      rafRef.current = requestAnimationFrame(renderTick);
      return () => {
        if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      };
    }, [isExporting, isPlaying]);

    // Cleanup on unmount
    useEffect(() => {
      return () => {
        if (exportTimerRef.current) window.clearInterval(exportTimerRef.current);
        if (micTimerRef.current) window.clearInterval(micTimerRef.current);
        if (recorderRef.current && recorderRef.current.state !== 'inactive') {
          recorderRef.current.stop();
        }
        if (micRecorderRef.current && micRecorderRef.current.state !== 'inactive') {
          micRecorderRef.current.stop();
        }
        if (micStreamRef.current) {
          micStreamRef.current.getTracks().forEach((t) => t.stop());
        }
        if (exportedUrlRef.current) {
          URL.revokeObjectURL(exportedUrlRef.current);
          exportedUrlRef.current = null;
        }
      };
    }, []);

    const handleLogoUpload = (file: File) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          onUpdateBrand({ logoDataUrl: reader.result });
          onNotify('লোগো ভিডিও ও ফটো উভয় স্টুডিওতে সিঙ্ক হয়েছে।');
        }
      };
      reader.readAsDataURL(file);
    };

    const handleVideoUpload = (file: File) => {
      const prevUrl = state.videoUrl;
      const url = URL.createObjectURL(file);
      videoFileRef.current = file;
      videoSourceNodeRef.current = null;
      setPreviewMuted(true);
      setVideoLoadState('loading');
      onUpdateState({
        videoUrl: url,
        videoName: file.name,
        trimStart: 0,
        trimEnd: 0,
        videoZoom: 1,
        videoOffsetX: 0,
        videoOffsetY: 0,
      });
      setCurrentTime(0);
      setIsPlaying(true);
      if (prevUrl && prevUrl.startsWith('blob:')) {
        window.setTimeout(() => URL.revokeObjectURL(prevUrl), 500);
      }
      onNotify('ভিডিও লোড হচ্ছে — কিছুক্ষণের মধ্যে প্রিভিউতে দেখা যাবে।');
    };

    const clearVideo = () => {
      if (state.videoUrl && state.videoUrl.startsWith('blob:')) {
        URL.revokeObjectURL(state.videoUrl);
      }
      videoFileRef.current = null;
      videoSourceNodeRef.current = null;
      setVideoLoadState('idle');
      onUpdateState({ videoUrl: null, videoName: null, trimStart: 0, trimEnd: 0 });
      setDuration(6);
      setCurrentTime(0);
      previewStartRef.current = performance.now();
    };

    const handleVoiceUpload = (file: File) => {
      if (state.voiceUrl && state.voiceUrl.startsWith('blob:')) {
        URL.revokeObjectURL(state.voiceUrl);
      }
      voiceFileRef.current = file;
      const url = URL.createObjectURL(file);
      voiceSourceNodeRef.current = null;
      onUpdateState({ voiceUrl: url, voiceName: file.name });
      onNotify('ভয়েস / অডিও যুক্ত হয়েছে — ভিডিওর সাথে মিক্স হয়ে ডাউনলোড হবে।');
    };

    const clearVoice = () => {
      if (state.voiceUrl && state.voiceUrl.startsWith('blob:')) {
        URL.revokeObjectURL(state.voiceUrl);
      }
      voiceFileRef.current = null;
      voiceSourceNodeRef.current = null;
      onUpdateState({ voiceUrl: null, voiceName: null });
    };

    const stopVoiceRecording = () => {
      if (micTimerRef.current) {
        window.clearInterval(micTimerRef.current);
        micTimerRef.current = null;
      }
      if (micRecorderRef.current && micRecorderRef.current.state !== 'inactive') {
        micRecorderRef.current.stop();
      }
      setIsRecordingVoice(false);
    };

    const startVoiceRecording = async () => {
      if (isRecordingVoice) {
        stopVoiceRecording();
        return;
      }
      if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
        onNotify('আপনার ব্রাউজারে মাইক্রোফোন রেকর্ডিং সাপোর্ট করছে না। অডিও ফাইল আপলোড করুন।');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        micStreamRef.current = stream;
        const chunks: BlobPart[] = [];
        const mr = new MediaRecorder(stream);
        micRecorderRef.current = mr;

        mr.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) chunks.push(ev.data);
        };
        mr.onstop = () => {
          stream.getTracks().forEach((t) => t.stop());
          micStreamRef.current = null;
          if (chunks.length > 0) {
            const blob = new Blob(chunks, { type: mr.mimeType || 'audio/webm' });
            const url = URL.createObjectURL(blob);
            if (state.voiceUrl && state.voiceUrl.startsWith('blob:')) {
              URL.revokeObjectURL(state.voiceUrl);
            }
            voiceSourceNodeRef.current = null;
            onUpdateState({ voiceUrl: url, voiceName: 'রেকর্ড করা ভয়েস.webm' });
            onNotify('ভয়েস রেকর্ড সম্পন্ন হয়েছে ও ভিডিওতে যুক্ত হয়েছে!');
          }
          setVoiceRecordSec(0);
        };

        mr.start();
        setIsRecordingVoice(true);
        setVoiceRecordSec(0);
        micTimerRef.current = window.setInterval(() => {
          setVoiceRecordSec((s) => s + 1);
        }, 1000);
      } catch {
        onNotify('মাইক্রোফোন অনুমতি পাওয়া যায়নি। ব্রাউজার সেটিংস থেকে মাইক অনুমতি দিন।');
      }
    };

    const togglePlayPause = () => {
      const vid = videoRef.current;
      const aud = voiceAudioRef.current;
      if (hasUploadedVideo && vid) {
        if (vid.paused) {
          if (vid.currentTime < trimStart || vid.currentTime >= trimEnd - 0.1) {
            vid.currentTime = trimStart;
          }
          vid.muted = Boolean(state.muted);
          setPreviewMuted(Boolean(state.muted));
          vid.play().catch(() => {
            // Fallback to muted playback if browser blocks unmuted play
            vid.muted = true;
            setPreviewMuted(true);
            vid.play().catch(() => {});
          });
          if (aud && state.voiceUrl) {
            aud.currentTime = Math.max(0, vid.currentTime - trimStart);
            aud.play().catch(() => {});
          }
          setIsPlaying(true);
        } else {
          vid.pause();
          if (aud) aud.pause();
          setIsPlaying(false);
        }
      } else {
        setIsPlaying((prev) => {
          const next = !prev;
          if (aud && state.voiceUrl) {
            if (next) {
              aud.play().catch(() => {});
            } else {
              aud.pause();
            }
          }
          return next;
        });
      }
    };

    const handleSeek = (val: number) => {
      const clamped = Math.max(0, Math.min(duration, val));
      const vid = videoRef.current;
      const aud = voiceAudioRef.current;
      if (hasUploadedVideo && vid) {
        vid.currentTime = clamped;
        setCurrentTime(clamped);
      } else {
        previewStartRef.current = performance.now() - Math.max(0, clamped - trimStart) * 1000 / speed;
        setCurrentTime(clamped);
      }
      if (aud && state.voiceUrl) {
        aud.currentTime = Math.max(0, clamped - trimStart);
      }
    };

    const stopExport = (cancel = true) => {
      if (cancel) exportCancelRef.current = true;
      if (exportTimerRef.current) {
        window.clearInterval(exportTimerRef.current);
        exportTimerRef.current = null;
      }
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        try {
          recorderRef.current.stop();
        } catch {
          // ignore already stopped
        }
      }
    };

    const publishExportedBlob = (blob: Blob, finalExt: string, posterUrl?: string) => {
      const url = URL.createObjectURL(blob);
      exportedUrlRef.current = url;
      const safeName = (brand.siteName || 'newsvideo').replace(/\s+/g, '-');
      const filename = `${safeName}-${state.templateId}-${Date.now()}.${finalExt}`;
      const sizeMb = (blob.size / (1024 * 1024)).toFixed(1);

      setExportedVideo({
        url,
        filename,
        ext: finalExt.toUpperCase(),
        sizeMb,
        posterUrl: posterUrl || undefined,
      });

      // Attempt automatic download right away
      try {
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      } catch {
        // User can tap the Save button directly
      }

      onNotify(
        finalExt === 'mp4'
          ? `সরাসরি MP4 ভিডিও তৈরি সম্পন্ন (${sizeMb} MB)!`
          : `ভিডিও তৈরি সম্পন্ন (${sizeMb} MB)! নিচের বাটনে চাপ দিয়ে সেভ করুন।`
      );
    };

    const handleExportVideo = async () => {
      if (isExporting) return;
      const canvas = canvasRef.current;
      if (!canvas) return;

      const vid = videoRef.current;
      const aud = voiceAudioRef.current;
      const exportingUploaded = Boolean(hasUploadedVideo && vid);
      const hasVoiceTrack = Boolean(state.voiceUrl && aud);

      if (exportingUploaded && vid && vid.readyState < 2) {
        onNotify('ভিডিওটি এখনো লোড হচ্ছে। কয়েক সেকেন্ড পর আবার ডাউনলোডে চাপুন।');
        return;
      }

      // Read exact live video duration straight from the <video> element so stale 6s state never clips the export!
      const liveDuration =
        exportingUploaded && vid && Number.isFinite(vid.duration) && vid.duration > 0.5
          ? vid.duration
          : duration;
      if (exportingUploaded && vid && Number.isFinite(vid.duration) && vid.duration > 0.5 && Math.abs(vid.duration - duration) > 0.2) {
        setDuration(vid.duration);
      }
      const actualTrimStart = Math.max(0, Math.min(state.trimStart ?? 0, Math.max(0, liveDuration - 0.5)));
      const actualRawEnd = state.trimEnd ?? 0;
      const actualTrimEnd =
        actualRawEnd > actualTrimStart + 0.5 ? Math.min(actualRawEnd, liveDuration) : liveDuration;
      const actualClipDuration = Math.max(0.5, actualTrimEnd - actualTrimStart);

      // Unlock AudioContext synchronously inside user click gesture so audio export is never blocked!
      if (!state.muted && (exportingUploaded || hasVoiceTrack) && typeof AudioContext !== 'undefined') {
        try {
          if (!audioCtxRef.current) {
            audioCtxRef.current = new AudioContext();
          }
          if (audioCtxRef.current.state === 'suspended') {
            audioCtxRef.current.resume().catch(() => {});
          }
        } catch {
          // ignore
        }
      }

      // Clear previous exported preview blob cleanly
      if (exportedUrlRef.current) {
        URL.revokeObjectURL(exportedUrlRef.current);
        exportedUrlRef.current = null;
      }
      setExportedVideo(null);
      exportCancelRef.current = false;
      setIsExporting(true);
      setExportProgress(0);

      // ── PRIMARY ENGINE: True fast-start High-Profile H.264/AAC MP4 (6-8 Mbps HD) ──
      if (isWebCodecsMp4Supported()) {
        isUsingWebCodecsRef.current = true;
        if (aud) {
          aud.pause();
        }
        try {
          const result = await exportCanvasToMp4({
            width: dims.width,
            height: dims.height,
            brand,
            content,
            state,
            videoEl: exportingUploaded ? vid : null,
            videoFile: videoFileRef.current,
            voiceFile: voiceFileRef.current,
            demoImg: demoImgRef.current,
            logoImg: logoImgRef.current,
            trimStart: actualTrimStart,
            trimEnd: actualTrimEnd,
            clipDuration: actualClipDuration,
            speed,
            muted: Boolean(state.muted),
            videoVolume,
            voiceVolume,
            isCanceled: () => exportCancelRef.current,
            onProgress: (pct) => setExportProgress(pct),
          });
          isUsingWebCodecsRef.current = false;
          setIsExporting(false);
          setExportProgress(0);
          if (exportCancelRef.current) {
            onNotify('ভিডিও এক্সপোর্ট বাতিল করা হয়েছে।');
            return;
          }
          if (result.blob.size < 1000) {
            onNotify('ভিডিও ফাইলটি খালি হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।');
            return;
          }
          publishExportedBlob(result.blob, 'mp4', result.posterDataUrl);
          return;
        } catch (err) {
          isUsingWebCodecsRef.current = false;
          const msg = err instanceof Error ? err.message : '';
          if (msg === 'EXPORT_CANCELED' || exportCancelRef.current) {
            setIsExporting(false);
            setExportProgress(0);
            onNotify('ভিডিও এক্সপোর্ট বাতিল করা হয়েছে।');
            return;
          }
          // Fall through cleanly to MediaRecorder (with live full-volume audio & 6 Mbps HD bitrate)
        }
      }

      // ── FALLBACK ENGINE: MediaRecorder (MP4 preferred, no fragmented timeslice) ──
      if (typeof MediaRecorder === 'undefined' || !canvas.captureStream) {
        setIsExporting(false);
        setExportProgress(0);
        onNotify('আপনার ব্রাউজার ভিডিও রেকর্ডিং সাপোর্ট করে না। অনুগ্রহ করে Chrome বা Edge ব্যবহার করুন।');
        return;
      }

      if (exportingUploaded && vid) {
        vid.loop = false;
        vid.pause();
        vid.playbackRate = speed;
        vid.volume = state.muted ? 0 : Math.max(0, Math.min(1, videoVolume));
        await seekVideoTo(vid, actualTrimStart);
      } else {
        previewStartRef.current = performance.now();
      }
      if (hasVoiceTrack && aud) {
        aud.pause();
        aud.volume = state.muted ? 0 : Math.max(0, Math.min(1, voiceVolume));
        try {
          aud.currentTime = 0;
        } catch {
          // ignore
        }
      }

      let posterDataUrl = '';
      const initCtx = canvas.getContext('2d');
      if (initCtx) {
        const { brand: b, content: c, state: s } = stateRef.current;
        const d = VIDEO_DIMENSIONS[s.aspectRatio];
        renderVideoFrame(
          initCtx,
          d.width,
          d.height,
          b,
          c,
          s,
          exportingUploaded && vid ? vid : demoImgRef.current,
          logoImgRef.current,
          0,
          !exportingUploaded
        );
        try {
          posterDataUrl = canvas.toDataURL('image/jpeg', 0.8);
        } catch {
          posterDataUrl = '';
        }
      }

      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

      const canvasStream = canvas.captureStream(30);
      const tracks: MediaStreamTrack[] = [...canvasStream.getVideoTracks()];
      let activeDest: MediaStreamAudioDestinationNode | null = null;

      let mixedAudioAdded = false;
      if (!state.muted && (exportingUploaded || hasVoiceTrack) && typeof AudioContext !== 'undefined') {
        try {
          if (!audioCtxRef.current) {
            audioCtxRef.current = new AudioContext();
          }
          const actx = audioCtxRef.current;
          if (actx.state === 'suspended') {
            await actx.resume().catch(() => {});
          }
          const dest = actx.createMediaStreamDestination();
          activeDest = dest;

          if (exportingUploaded && vid) {
            if (!videoSourceNodeRef.current || videoSourceNodeRef.current.el !== vid) {
              const node = actx.createMediaElementSource(vid);
              const gain = actx.createGain();
              node.connect(gain);
              gain.connect(actx.destination);
              videoSourceNodeRef.current = { el: vid, node, gain };
            }
            videoSourceNodeRef.current.gain.gain.value = videoVolume;
            videoSourceNodeRef.current.gain.connect(dest);
            mixedAudioAdded = true;
          }

          if (hasVoiceTrack && aud) {
            if (!voiceSourceNodeRef.current || voiceSourceNodeRef.current.el !== aud) {
              const node = actx.createMediaElementSource(aud);
              const gain = actx.createGain();
              node.connect(gain);
              gain.connect(actx.destination);
              voiceSourceNodeRef.current = { el: aud, node, gain };
            }
            voiceSourceNodeRef.current.gain.gain.value = voiceVolume;
            voiceSourceNodeRef.current.gain.connect(dest);
            mixedAudioAdded = true;
          }

          dest.stream.getAudioTracks().forEach((t) => tracks.push(t));
        } catch {
          mixedAudioAdded = false;
        }
      }

      if (!mixedAudioAdded && exportingUploaded && vid) {
        try {
          const cap =
            (vid as HTMLVideoElement & { captureStream?: () => MediaStream; mozCaptureStream?: () => MediaStream })
              .captureStream ||
            (vid as HTMLVideoElement & { mozCaptureStream?: () => MediaStream }).mozCaptureStream;
          if (cap && !state.muted) {
            const vStream = cap.call(vid);
            vStream.getAudioTracks().forEach((t) => tracks.push(t));
          }
        } catch {
          // Proceed video-only if audio capture isn't allowed
        }
      }

      const hasAudioTrack = tracks.some((t) => t.kind === 'audio');
      const { mimeType, ext } = pickRecorderMime(hasAudioTrack);
      const hdVideoBps = dims.width * dims.height > 900_000 ? 8_000_000 : 6_000_000;
      const combinedStream = new MediaStream(tracks);
      const chunks: BlobPart[] = [];
      let recorder: MediaRecorder;
      try {
        recorder = mimeType
          ? new MediaRecorder(combinedStream, {
              mimeType,
              videoBitsPerSecond: hdVideoBps,
              audioBitsPerSecond: 128_000,
            })
          : new MediaRecorder(combinedStream, {
              videoBitsPerSecond: hdVideoBps,
              audioBitsPerSecond: 128_000,
            });
      } catch {
        try {
          recorder = new MediaRecorder(combinedStream, {
            videoBitsPerSecond: hdVideoBps,
            audioBitsPerSecond: 128_000,
          });
        } catch {
          try {
            recorder = new MediaRecorder(combinedStream);
          } catch {
            const videoOnlyStream = new MediaStream(canvasStream.getVideoTracks());
            recorder = new MediaRecorder(videoOnlyStream, { videoBitsPerSecond: hdVideoBps });
          }
        }
      }

      const finalMime = recorder.mimeType || mimeType || 'video/mp4';
      const finalExt = finalMime.includes('mp4') ? 'mp4' : ext || 'webm';
      recorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };

      recorder.onstop = () => {
        if (exportTimerRef.current) {
          window.clearInterval(exportTimerRef.current);
          exportTimerRef.current = null;
        }
        canvasStream.getTracks().forEach((t) => t.stop());
        if (activeDest) {
          try {
            videoSourceNodeRef.current?.gain.disconnect(activeDest);
          } catch {
            // ignore
          }
          try {
            voiceSourceNodeRef.current?.gain.disconnect(activeDest);
          } catch {
            // ignore
          }
        }
        setIsExporting(false);
        setExportProgress(0);
        if (exportingUploaded && vid) {
          vid.loop = true;
          vid.onended = null;
        }
        if (aud) {
          aud.pause();
        }
        if (exportCancelRef.current || chunks.length === 0) {
          onNotify(
            exportCancelRef.current
              ? 'ভিডিও এক্সপোর্ট বাতিল করা হয়েছে।'
              : 'ভিডিও ফাইল তৈরি হয়নি। অনুগ্রহ করে আবার চেষ্টা করুন।'
          );
          return;
        }
        const blob = new Blob(chunks, { type: finalMime });
        if (blob.size < 1000) {
          onNotify('ভিডিও ফাইলটি খালি হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।');
          return;
        }
        publishExportedBlob(blob, finalExt, posterDataUrl);
      };

      try {
        // 1000ms chunks avoid both 250ms over-fragmentation and 0-byte bare start() bugs on Android
        recorder.start(1000);
      } catch {
        onNotify('ভিডিও রেকর্ডিং শুরু হয়নি। অনুগ্রহ করে Chrome ব্রাউজারে আবার চেষ্টা করুন।');
        setIsExporting(false);
        return;
      }

      if (hasVoiceTrack && aud) {
        aud.loop = false;
        aud.play().catch(() => {});
      }

      const wallStarted = performance.now();
      const expectedMs = Math.max(800, (actualClipDuration / speed) * 1000);

      if (exportingUploaded && vid) {
        // Keep video unmuted with full volume whenever user wants sound in the exported file!
        vid.volume = state.muted ? 0 : Math.max(0, Math.min(1, videoVolume));
        vid.muted = Boolean(state.muted);
        try {
          await vid.play();
          setIsPlaying(true);
        } catch {
          if (!mixedAudioAdded) {
            vid.muted = true;
          }
          try {
            await vid.play();
            setIsPlaying(true);
          } catch {
            // keep going cleanly
          }
        }
        vid.onended = () => {
          stopExport(false);
        };
        exportTimerRef.current = window.setInterval(() => {
          const prog = Math.max(0, vid.currentTime - actualTrimStart) / actualClipDuration;
          setExportProgress(Math.min(99, Math.round(prog * 100)));
          const wallElapsed = performance.now() - wallStarted;
          if (
            vid.currentTime >= actualTrimEnd - 0.08 ||
            vid.ended ||
            wallElapsed >= Math.max(12_000, expectedMs + 6000)
          ) {
            vid.pause();
            stopExport(false);
          }
        }, 120);
      } else {
        previewStartRef.current = performance.now();
        exportTimerRef.current = window.setInterval(() => {
          const elapsedMs = performance.now() - wallStarted;
          setExportProgress(Math.min(99, Math.round((elapsedMs / expectedMs) * 100)));
          if (elapsedMs >= expectedMs) {
            stopExport(false);
          }
        }, 120);
      }
    };

    useImperativeHandle(ref, () => ({ exportVideo: handleExportVideo }));

    const selectTemplate = (id: VideoTemplateId) => {
      const meta = VIDEO_TEMPLATES.find((t) => t.id === id);
      if (!meta) return;
      onUpdateState({
        templateId: id,
        aspectRatio: meta.recommendedRatio,
      });
      previewStartRef.current = performance.now();
    };

    return (
      <div className="flex min-h-[calc(100vh-56px)] flex-col lg:h-[calc(100vh-56px)] lg:flex-row">
        {/* Hidden real video & voiceover audio elements powering the canvas compositor */}
        {state.videoUrl && (
          <video
            key={state.videoUrl}
            ref={videoRef}
            src={state.videoUrl}
            preload="auto"
            autoPlay
            loop
            playsInline
            muted={isExporting ? Boolean(state.muted) : Boolean(state.muted || previewMuted)}
            onLoadedMetadata={(e) => {
              const v = e.currentTarget;
              if (Number.isFinite(v.duration) && v.duration > 0) {
                setDuration(v.duration);
              }
              v.playbackRate = speed;
              // Nudge Android Chrome to decode Frame 0 immediately
              if (v.currentTime === 0 && v.readyState < 2) {
                try {
                  v.currentTime = 0.001;
                } catch {
                  // ignore
                }
              }
            }}
            onLoadedData={() => setVideoLoadState('ready')}
            onCanPlay={() => setVideoLoadState('ready')}
            onError={() => {
              setVideoLoadState('error');
              onNotify('এই ভিডিও ফরম্যাটটি ব্রাউজারে লোড হয়নি। অনুগ্রহ করে MP4 (H.264) ভিডিও আপলোড করুন।');
            }}
            onTimeUpdate={(e) => {
              setCurrentTime(e.currentTarget.currentTime);
            }}
            className="pointer-events-none fixed left-0 top-0 h-px w-px opacity-0"
          />
        )}
        {state.voiceUrl && (
          <audio
            key={state.voiceUrl}
            ref={voiceAudioRef}
            src={state.voiceUrl}
            preload="auto"
            playsInline
            className="pointer-events-none fixed left-0 top-0 h-px w-px opacity-0"
          />
        )}

        {/* Left Control Inspector */}
        <aside className="studio-scroll w-full shrink-0 border-b border-[#E2E5EB] bg-white lg:h-full lg:w-[376px] lg:overflow-y-auto lg:border-b-0 lg:border-r">
          <SectionBlock title="ভিডিও আপলোড ও ফ্রেম">
            <UploadBox
              label="ভিডিও আপলোড করুন (MP4/WebM)"
              accept="video/*,.mp4,.webm,.mov"
              hint="যেকোনো স্থানে ক্লিক করুন বা ভিডিও ড্র্যাগ করুন"
              fileName={state.videoName}
              onFile={handleVideoUpload}
              onClear={clearVideo}
            />

            {!hasUploadedVideo && (
              <div>
                <FieldLabel>ডেমো ব্যাকগ্রাউন্ড ছবি</FieldLabel>
                <div className="grid grid-cols-4 gap-1.5">
                  {SAMPLE_PHOTOS.map((sp) => (
                    <button
                      key={sp.id}
                      type="button"
                      onClick={() => onUpdateState({ demoImageUrl: sp.url })}
                      className={`overflow-hidden rounded border ${
                        state.demoImageUrl === sp.url
                          ? 'border-[#B91C1C] ring-1 ring-[#B91C1C]'
                          : 'border-[#DCE0E8]'
                      }`}
                    >
                      <img
                        src={sp.url}
                        alt={sp.label}
                        referrerPolicy="no-referrer"
                        className="h-10 w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <FieldLabel>ভিডিও ফিট মোড</FieldLabel>
                <SegmentedChoice
                  value={state.videoFit}
                  onChange={(videoFit) => onUpdateState({ videoFit })}
                  options={[
                    { value: 'cover', label: 'কভার (পূর্ণ)' },
                    { value: 'contain', label: 'ফিট (সম্পূর্ণ)' },
                  ]}
                />
              </div>
              <div>
                <FieldLabel>এন্ট্রান্স স্টাইল</FieldLabel>
                <select
                  value={state.entrance}
                  onChange={(e) =>
                    onUpdateState({ entrance: e.target.value as EntranceAnimation })
                  }
                  className="w-full rounded-md border border-[#D4D9E2] bg-white px-2.5 py-1.5 text-[12px] text-[#111318] focus:border-[#B91C1C] focus:outline-none"
                >
                  <option value="slide-up">স্লাইড আপ</option>
                  <option value="fade">ফেড ইন</option>
                  <option value="none">স্থির (অ্যানিমেশন ছাড়া)</option>
                </select>
              </div>
            </div>

            <div>
              <FieldLabel meta={`${dims.width}×${dims.height} px`}>ভিডিওর সাইজ / প্ল্যাটফর্ম</FieldLabel>
              <div className="grid grid-cols-2 gap-1.5">
                {(['16:9', '9:16', '4:5', '1:1', '4:3'] as VideoAspectRatio[]).map((ratio) => {
                  const meta = VIDEO_DIMENSIONS[ratio];
                  const active = state.aspectRatio === ratio;
                  return (
                    <button
                      key={ratio}
                      type="button"
                      onClick={() => onUpdateState({ aspectRatio: ratio })}
                      className={`flex flex-col rounded-md border px-2.5 py-1.5 text-left transition-colors ${
                        active
                          ? 'border-[#B91C1C] bg-[#B91C1C]/[0.05] text-[#B91C1C]'
                          : 'border-[#DCE0E8] bg-[#F8F9FB] text-[#111318] hover:border-[#9AA3B2] hover:bg-white'
                      }`}
                    >
                      <span className="text-[12px] font-semibold leading-snug">{meta.label}</span>
                      <span className="truncate text-[10px] text-[#6B7380]">{meta.platform}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </SectionBlock>

          <SectionBlock
            title="ভিডিও জুম, পজিশন ও ফ্লিপ"
            action={
              <button
                type="button"
                onClick={() =>
                  onUpdateState({
                    videoZoom: 1,
                    videoOffsetX: 0,
                    videoOffsetY: 0,
                    videoFlipX: false,
                  })
                }
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#5A6270] hover:text-[#111318]"
              >
                <RotateCcw className="h-3 w-3" />
                রিসেট
              </button>
            }
          >
            <SliderField
              label="জুম ইন / আউট"
              min={1}
              max={2.5}
              step={0.05}
              value={videoZoom}
              displayValue={`${videoZoom.toFixed(2)}×`}
              onChange={(v) => onUpdateState({ videoZoom: v })}
            />
            <div className="grid grid-cols-2 gap-3">
              <SliderField
                label="ডান-বাম সরান"
                min={-1}
                max={1}
                step={0.05}
                value={videoOffsetX}
                displayValue={`${Math.round(videoOffsetX * 100)}`}
                onChange={(v) => onUpdateState({ videoOffsetX: v })}
              />
              <SliderField
                label="উপর-নিচ সরান"
                min={-1}
                max={1}
                step={0.05}
                value={videoOffsetY}
                displayValue={`${Math.round(videoOffsetY * 100)}`}
                onChange={(v) => onUpdateState({ videoOffsetY: v })}
              />
            </div>
            <button
              type="button"
              onClick={() => onUpdateState({ videoFlipX: !videoFlipX })}
              className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-[12px] font-medium transition-colors ${
                videoFlipX
                  ? 'border-[#B91C1C] bg-[#B91C1C]/5 text-[#B91C1C]'
                  : 'border-[#DCE0E8] bg-[#F8F9FB] text-[#111318] hover:border-[#9AA3B2]'
              }`}
            >
              <FlipHorizontal2 className="h-3.5 w-3.5" />
              {videoFlipX ? 'ভিডিও উল্টানো আছে (মিরর)' : 'ডান-বাম উল্টান (ফ্লিপ)'}
            </button>
          </SectionBlock>

          <SectionBlock
            title="কালার ফিল্টার ও উজ্জ্বলতা"
            action={
              <button
                type="button"
                onClick={() =>
                  onUpdateState({
                    filterPreset: 'none',
                    brightness: 1,
                    contrast: 1,
                    saturation: 1,
                  })
                }
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#5A6270] hover:text-[#111318]"
              >
                <RotateCcw className="h-3 w-3" />
                রিসেট
              </button>
            }
          >
            <div className="flex flex-wrap gap-1.5">
              {VIDEO_FILTER_PRESETS.map((preset) => {
                const active = filterPreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      onUpdateState({
                        filterPreset: preset.id as VideoFilterPreset,
                        brightness: preset.brightness,
                        contrast: preset.contrast,
                        saturation: preset.saturation,
                      })
                    }
                    className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      active
                        ? 'border-[#111318] bg-[#111318] text-white'
                        : 'border-[#DCE0E8] bg-[#F8F9FB] text-[#2A303B] hover:border-[#9AA3B2] hover:bg-white'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
            <SliderField
              label="আলো (Brightness)"
              min={0.6}
              max={1.5}
              step={0.02}
              value={brightness}
              displayValue={`${Math.round(brightness * 100)}%`}
              onChange={(v) => onUpdateState({ brightness: v })}
            />
            <div className="grid grid-cols-2 gap-3">
              <SliderField
                label="কনট্রাস্ট"
                min={0.6}
                max={1.5}
                step={0.02}
                value={contrast}
                displayValue={`${Math.round(contrast * 100)}%`}
                onChange={(v) => onUpdateState({ contrast: v })}
              />
              <SliderField
                label="রঙের উজ্জ্বলতা"
                min={0}
                max={2}
                step={0.05}
                value={saturation}
                displayValue={`${Math.round(saturation * 100)}%`}
                onChange={(v) => onUpdateState({ saturation: v })}
              />
            </div>
          </SectionBlock>

          <SectionBlock
            title="স্পিড ও ভিডিও কাটিং (ট্রিম)"
            action={
              <span className="inline-flex items-center gap-1 font-mono text-[11px] tabular-nums text-[#5A6270]">
                <Scissors className="h-3 w-3" />
                {clipDuration.toFixed(1)}s
              </span>
            }
          >
            <div>
              <FieldLabel meta={`${speed.toFixed(2)}×`}>ভিডিও স্পিড (স্লো / ফাস্ট)</FieldLabel>
              <div className="grid grid-cols-6 gap-1">
                {[0.5, 0.75, 1, 1.25, 1.5, 2].map((sp) => {
                  const active = Math.abs(speed - sp) < 0.01;
                  return (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => onUpdateState({ playbackSpeed: sp })}
                      className={`rounded border py-1.5 text-[11px] font-semibold transition-colors ${
                        active
                          ? 'border-[#B91C1C] bg-[#B91C1C] text-white'
                          : 'border-[#DCE0E8] bg-[#F8F9FB] text-[#2A303B] hover:border-[#9AA3B2]'
                      }`}
                    >
                      {sp}×
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2 border-t border-[#ECEFF3] pt-2.5">
              <div className="flex items-center justify-between text-[11px] text-[#4A5260]">
                <span>শুরুর সময়: <strong className="font-mono">{formatTime(trimStart)}</strong></span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateState({
                      trimStart: Math.min(currentTime, Math.max(0, trimEnd - 0.5)),
                    })
                  }
                  className="text-[#B91C1C] underline-offset-2 hover:underline"
                >
                  এখান থেকে শুরু
                </button>
              </div>
              <input
                type="range"
                min={0}
                max={Math.max(0.5, duration - 0.5)}
                step={0.1}
                value={trimStart}
                onChange={(e) => {
                  const next = parseFloat(e.target.value);
                  onUpdateState({ trimStart: Math.min(next, Math.max(0, trimEnd - 0.5)) });
                }}
                className="studio-range w-full"
              />

              <div className="flex items-center justify-between pt-1 text-[11px] text-[#4A5260]">
                <span>শেষের সময়: <strong className="font-mono">{formatTime(trimEnd)}</strong></span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateState({
                      trimEnd: Math.max(currentTime, Math.min(duration, trimStart + 0.5)),
                    })
                  }
                  className="text-[#B91C1C] underline-offset-2 hover:underline"
                >
                  এখানে শেষ
                </button>
              </div>
              <input
                type="range"
                min={0.5}
                max={Math.max(1, duration)}
                step={0.1}
                value={trimEnd}
                onChange={(e) => {
                  const next = parseFloat(e.target.value);
                  onUpdateState({ trimEnd: Math.max(next, Math.min(duration, trimStart + 0.5)) });
                }}
                className="studio-range w-full"
              />

              {(trimStart > 0.05 || (rawTrimEnd > 0 && rawTrimEnd < duration - 0.05)) && (
                <button
                  type="button"
                  onClick={() => onUpdateState({ trimStart: 0, trimEnd: 0 })}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[#5A6270] hover:text-[#B91C1C]"
                >
                  <RotateCcw className="h-3 w-3" />
                  কাটিং রিসেট (পূর্ণ ভিডিও)
                </button>
              )}
            </div>
          </SectionBlock>

          <SectionBlock title="ভয়েস / অডিও ও সাউন্ড মিক্স">
            <UploadBox
              label="ভয়েস / মিউজিক আপলোড (MP3/WAV)"
              accept="audio/*,.mp3,.wav,.m4a,.ogg,.webm"
              hint="নিজের কণ্ঠ বা ব্যাকগ্রাউন্ড মিউজিক যুক্ত করুন"
              fileName={state.voiceName || null}
              onFile={handleVoiceUpload}
              onClear={state.voiceUrl ? clearVoice : undefined}
            />

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={startVoiceRecording}
                className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-md border px-3 py-2 text-[12px] font-semibold transition-colors ${
                  isRecordingVoice
                    ? 'border-[#B91C1C] bg-[#B91C1C] text-white'
                    : 'border-[#111318] bg-[#111318] text-white hover:bg-[#272D38]'
                }`}
              >
                {isRecordingVoice ? (
                  <>
                    <Square className="h-3.5 w-3.5 fill-current" />
                    রেকর্ড থামান ({formatTime(voiceRecordSec)})
                  </>
                ) : (
                  <>
                    <Mic className="h-3.5 w-3.5" />
                    সরাসরি ভয়েস রেকর্ড করুন
                  </>
                )}
              </button>
              {state.voiceUrl && !isRecordingVoice && (
                <button
                  type="button"
                  onClick={clearVoice}
                  aria-label="ভয়েস মুছে ফেলুন"
                  className="rounded-md border border-[#DCE0E8] bg-white p-2 text-[#5A6270] hover:border-[#B91C1C] hover:text-[#B91C1C]"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="space-y-2.5 pt-1">
              <SliderField
                label="মূল ভিডিওর সাউন্ড"
                min={0}
                max={1}
                step={0.05}
                value={videoVolume}
                displayValue={`${Math.round(videoVolume * 100)}%`}
                onChange={(v) => onUpdateState({ videoVolume: v, muted: false })}
              />
              {state.voiceUrl && (
                <SliderField
                  label="যুক্ত করা ভয়েস / মিউজিক"
                  min={0}
                  max={1}
                  step={0.05}
                  value={voiceVolume}
                  displayValue={`${Math.round(voiceVolume * 100)}%`}
                  onChange={(v) => onUpdateState({ voiceVolume: v, muted: false })}
                />
              )}
            </div>
          </SectionBlock>

          <SectionBlock title="লোগো ও ব্র্যান্ড (সিঙ্কড)">
            <UploadBox
              label="ওয়েবসাইটের লোগো আপলোড করুন"
              accept="image/*"
              hint="ফটো ও ভিডিও কার্ডে একসাথে ব্যবহার হবে"
              previewUrl={brand.logoDataUrl}
              fileName={brand.logoDataUrl ? 'আপলোডকৃত লোগো সক্রিয়' : null}
              onFile={handleLogoUpload}
              onClear={() => onUpdateBrand({ logoDataUrl: null })}
            />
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
                <FieldLabel>অবস্থান</FieldLabel>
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

          <SectionBlock title="শিরোনাম, লেখা ও স্ক্রল টিকার">
            <div>
              <FieldLabel>ক্যাটাগরি</FieldLabel>
              <input
                type="text"
                value={content.category}
                onChange={(e) => onUpdateContent({ category: e.target.value })}
                className="w-full rounded-md border border-[#D4D9E2] bg-white px-2.5 py-1.5 text-[13px] text-[#111318] focus:border-[#B91C1C] focus:outline-none"
              />
              <div className="mt-1.5 flex flex-wrap gap-x-2.5 gap-y-1 text-[11px] text-[#5A6270]">
                {CATEGORY_QUICK_LIST.slice(0, 4).map((cat) => (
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
              <FieldLabel>ভিডিও শিরোনাম</FieldLabel>
              <textarea
                rows={2}
                value={content.headline}
                onChange={(e) => onUpdateContent({ headline: e.target.value })}
                className="w-full resize-none rounded-md border border-[#D4D9E2] bg-white px-2.5 py-1.5 text-[13px] font-medium text-[#111318] focus:border-[#B91C1C] focus:outline-none"
              />
            </div>
            <div>
              <FieldLabel>সংক্ষিপ্ত লেখা</FieldLabel>
              <textarea
                rows={2}
                value={content.summary}
                onChange={(e) => onUpdateContent({ summary: e.target.value })}
                className="w-full resize-none rounded-md border border-[#D4D9E2] bg-white px-2.5 py-1.5 text-[13px] text-[#111318] focus:border-[#B91C1C] focus:outline-none"
              />
            </div>
            <div>
              <FieldLabel>নিচের স্ক্রলিং টিকার টেক্সট</FieldLabel>
              <input
                type="text"
                value={content.tickerText}
                onChange={(e) => onUpdateContent({ tickerText: e.target.value })}
                placeholder="চলমান খবরের লেখা..."
                className="w-full rounded-md border border-[#D4D9E2] bg-white px-2.5 py-1.5 text-[12px] text-[#111318] focus:border-[#B91C1C] focus:outline-none"
              />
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

          <SectionBlock title="কালার ও অপশন">
            <BrandColorControls brand={brand} onUpdate={onUpdateBrand} />
            <div className="mt-2 space-y-1.5 border-t border-[#ECEFF3] pt-3">
              <ToggleRow
                label="নিচের ব্রেকিং স্ক্রল টিকার"
                checked={state.showTicker}
                onChange={(showTicker) => onUpdateState({ showTicker })}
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

        {/* Video Preview Stage */}
        <main className="flex min-w-0 flex-1 flex-col bg-[#ECEEF2] lg:h-full">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DFE3EA] bg-[#F5F6F8] px-5 py-2.5">
            <div className="flex items-center gap-3">
              <span className="text-[13px] font-semibold text-[#111318]">
                {VIDEO_TEMPLATES.find((t) => t.id === state.templateId)?.name}
              </span>
              <span className="text-[#CBD2DC]" aria-hidden="true">·</span>
              <span className="font-mono text-[12px] tabular-nums text-[#5A6270]">
                {dims.width}×{dims.height} px
              </span>
              {!hasUploadedVideo && (
                <>
                  <span className="text-[#CBD2DC]" aria-hidden="true">·</span>
                  <span className="text-[12px] text-[#5A6270]">ডেমো প্রিভিউ (৬ সেকেন্ড)</span>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <SegmentedChoice<VideoAspectRatio>
                value={state.aspectRatio}
                onChange={(aspectRatio) => onUpdateState({ aspectRatio })}
                options={[
                  { value: '16:9', label: '১৬:৯ YouTube' },
                  { value: '9:16', label: '৯:১৬ শর্টস' },
                  { value: '4:5', label: '৪:৫ Insta' },
                  { value: '1:1', label: '১:১ স্কয়ার' },
                  { value: '4:3', label: '৪:৩ FB' },
                ]}
              />
              <button
                type="button"
                onClick={onSavePreset}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#CFD5DF] bg-white px-3 py-1.5 text-[12px] font-medium text-[#111318] hover:bg-[#F4F5F7] whitespace-nowrap shrink-0"
              >
                <Bookmark className="h-3.5 w-3.5" />
                প্রিসেট সেভ
              </button>
              {isExporting ? (
                <button
                  type="button"
                  onClick={() => stopExport(true)}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#111318] px-3.5 py-1.5 text-[12px] font-semibold text-white whitespace-nowrap shrink-0"
                >
                  <Square className="h-3.5 w-3.5 fill-current" />
                  বাতিল ({exportProgress}%)
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleExportVideo}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#B91C1C] px-3.5 py-1.5 text-[12px] font-semibold text-white transition-colors hover:bg-[#991B1B] whitespace-nowrap shrink-0"
                >
                  <Download className="h-3.5 w-3.5" />
                  ভিডিও ডাউনলোড
                </button>
              )}
            </div>
          </div>

          {/* Export progress strip */}
          {isExporting && (
            <div className="border-b border-[#DFE3EA] bg-white px-5 py-2">
              <div className="mb-1 flex items-center justify-between text-[12px] font-medium text-[#111318]">
                <span>ভিডিও তৈরি হচ্ছে... অনুগ্রহ করে ট্যাবটি খোলা রাখুন</span>
                <span className="font-mono tabular-nums">{exportProgress}%</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E5E8EE]">
                <div
                  className="h-full bg-[#B91C1C] transition-all duration-150"
                  style={{ width: `${exportProgress}%` }}
                />
              </div>
            </div>
          )}

          {/* Direct 1-tap Save Video Bar (guarantees reliable download on Android Chrome) */}
          {exportedVideo && !isExporting && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#B7E4D0] bg-[#ECFDF5] px-5 py-2.5">
              <div className="flex items-center gap-3 min-w-0">
                <video
                  src={exportedVideo.url}
                  poster={exportedVideo.posterUrl}
                  preload="metadata"
                  controls
                  playsInline
                  className="h-14 w-12 shrink-0 rounded bg-black object-cover ring-1 ring-[#0F6B46]/25"
                />
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-semibold text-[#0B5D41]">
                    {exportedVideo.ext === 'MP4' ? 'MP4 ভিডিও তৈরি সম্পন্ন' : 'ভিডিও তৈরি সম্পন্ন'} ({exportedVideo.ext} · {exportedVideo.sizeMb} MB)
                  </p>
                  <p className="truncate text-[11px] text-[#0F6B46]">
                    সরাসরি গ্যালারিতে সেভ করতে পাশের বাটনে চাপ দিন
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={exportedVideo.url}
                  download={exportedVideo.filename}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#0F6B46] px-3.5 py-2 text-[12px] font-semibold text-white transition-colors hover:bg-[#0B5437] whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" />
                  {exportedVideo.ext === 'MP4' ? 'ভিডিও সেভ (MP4)' : 'ফাইল সেভ করুন'}
                </a>
                <button
                  type="button"
                  aria-label="বন্ধ করুন"
                  onClick={() => {
                    if (exportedUrlRef.current) {
                      URL.revokeObjectURL(exportedUrlRef.current);
                      exportedUrlRef.current = null;
                    }
                    setExportedVideo(null);
                  }}
                  className="rounded p-1.5 text-[#0B5D41] hover:bg-[#0F6B46]/10"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* Live Video Canvas */}
          <div className="flex flex-1 flex-col items-center justify-center gap-3 overflow-auto p-5">
            {hasUploadedVideo && videoLoadState === 'loading' && (
              <div className="rounded-md border border-[#DCE0E8] bg-white px-3.5 py-1.5 text-[12px] font-medium text-[#4A5260]">
                ভিডিও লোড হচ্ছে, অনুগ্রহ করে ১-২ সেকেন্ড অপেক্ষা করুন...
              </div>
            )}
            {hasUploadedVideo && videoLoadState === 'error' && (
              <div className="rounded-md border border-[#F5C2C7] bg-[#FFF1F2] px-3.5 py-1.5 text-[12px] font-medium text-[#B91C1C]">
                ভিডিওটি লোড হয়নি। অনুগ্রহ করে অন্য একটি MP4 ভিডিও আপলোড করুন।
              </div>
            )}
            <canvas
              ref={canvasRef}
              width={dims.width}
              height={dims.height}
              className="max-h-[min(56vh,520px)] max-w-full rounded-[4px] bg-[#0F1116] shadow-[0_12px_36px_-12px_rgba(17,19,24,0.3)]"
            />

            {/* Minimal Playback Controls */}
            <div className="flex w-full max-w-[460px] items-center gap-3 rounded-md border border-[#DCE0E8] bg-white px-3 py-2">
              <button
                type="button"
                aria-label={isPlaying ? 'বিরতি' : 'চালু করুন'}
                onClick={togglePlayPause}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded bg-[#111318] text-white hover:bg-[#2A303B]"
              >
                {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 ml-0.5" />}
              </button>
              <span className="font-mono text-[11px] tabular-nums text-[#5A6270]">
                {formatTime(currentTime)}
              </span>
              <input
                type="range"
                min={0}
                max={Math.max(1, duration)}
                step={0.05}
                value={Math.min(currentTime, duration)}
                onChange={(e) => handleSeek(parseFloat(e.target.value))}
                className="studio-range flex-1"
              />
              <span className="font-mono text-[11px] tabular-nums text-[#5A6270]">
                {formatTime(duration)}
              </span>
              {hasUploadedVideo && (
                <button
                  type="button"
                  aria-label="শব্দ চালু বা বন্ধ"
                  onClick={() => {
                    const currentlySilent = Boolean(state.muted || previewMuted);
                    if (currentlySilent) {
                      setPreviewMuted(false);
                      onUpdateState({ muted: false });
                      if (videoRef.current) {
                        videoRef.current.muted = false;
                        videoRef.current.play().catch(() => {});
                      }
                    } else {
                      setPreviewMuted(true);
                      onUpdateState({ muted: true });
                      if (videoRef.current) videoRef.current.muted = true;
                    }
                  }}
                  className="rounded p-1 text-[#5A6270] hover:bg-[#F0F2F5] hover:text-[#111318]"
                >
                  {state.muted || previewMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                </button>
              )}
            </div>
          </div>

          {/* Video Template Gallery */}
          <div className="border-t border-[#DFE3EA] bg-white px-5 py-3">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-[12px] font-semibold text-[#111318]">
                ভিডিও কার্ড টেমপ্লেট ({VIDEO_TEMPLATES.length}টি ডিজাইন)
              </h2>
              <span className="text-[11px] text-[#6B7380]">
                যে ভিডিওই আপলোড করুন না কেন, একই স্থানে লোগো ও শিরোনাম বসে যাবে
              </span>
            </div>
            <div className="studio-scroll flex gap-2.5 overflow-x-auto pb-1">
              {VIDEO_TEMPLATES.map((tpl) => {
                const active = state.templateId === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => selectTemplate(tpl.id)}
                    className={`flex w-[156px] shrink-0 flex-col rounded-md border p-1.5 text-left transition-all duration-150 focus-visible:outline-2 focus-visible:outline-[#B91C1C] ${
                      active
                        ? 'border-[#B91C1C] bg-[#B91C1C]/[0.04]'
                        : 'border-[#E2E5EB] bg-[#F8F9FB] hover:border-[#9AA3B2] hover:bg-white'
                    }`}
                  >
                    <VideoTemplateThumb id={tpl.id} primary={brand.primaryColor} />
                    <span
                      className={`mt-1.5 truncate text-[12px] font-semibold ${
                        active ? 'text-[#B91C1C]' : 'text-[#111318]'
                      }`}
                    >
                      {tpl.name}
                    </span>
                    <span className="truncate text-[10px] text-[#6B7380]">
                      {tpl.subtitle}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </main>
      </div>
    );
  }
);

VideoCardStudio.displayName = 'VideoCardStudio';
