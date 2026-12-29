import { ArrayBufferTarget, Muxer } from 'mp4-muxer';
import { BrandKit, NewsContent, VideoCardState } from '../types/studio';
import { renderVideoFrame } from './canvasDraw';

export interface Mp4ExportOptions {
  width: number;
  height: number;
  brand: BrandKit;
  content: NewsContent;
  state: VideoCardState;
  videoEl: HTMLVideoElement | null;
  videoFile: File | null;
  voiceFile: File | null;
  demoImg: HTMLImageElement | null;
  logoImg: HTMLImageElement | null;
  trimStart: number;
  trimEnd: number;
  clipDuration: number;
  speed: number;
  muted: boolean;
  videoVolume: number;
  voiceVolume: number;
  isCanceled: () => boolean;
  onProgress: (pct: number) => void;
}

export interface Mp4ExportResult {
  blob: Blob;
  posterDataUrl: string;
  durationSec: number;
}

const delay = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));

function withTimeout<T>(promise: Promise<T>, ms: number, fallbackMsg: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error(fallbackMsg)), ms);
    promise.then(
      (val) => {
        window.clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        window.clearTimeout(timer);
        reject(err);
      }
    );
  });
}

export function isWebCodecsMp4Supported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof VideoEncoder !== 'undefined' &&
    typeof VideoFrame !== 'undefined'
  );
}

export async function seekVideoTo(vid: HTMLVideoElement, targetSec: number): Promise<void> {
  const dur = Number.isFinite(vid.duration) && vid.duration > 0 ? vid.duration : Math.max(targetSec, 1);
  const safeTarget = Math.max(0, Math.min(targetSec, Math.max(0, dur - 0.04)));
  if (Math.abs(vid.currentTime - safeTarget) < 0.05 && vid.readyState >= 2) {
    return;
  }
  await new Promise<void>((resolve) => {
    let done = false;
    let timer = 0;
    const finish = () => {
      if (done) return;
      done = true;
      window.clearTimeout(timer);
      vid.removeEventListener('seeked', finish);
      vid.removeEventListener('loadeddata', finish);
      resolve();
    };
    timer = window.setTimeout(finish, 2000);
    vid.addEventListener('seeked', finish, { once: true });
    vid.addEventListener('loadeddata', finish, { once: true });
    try {
      vid.currentTime = safeTarget;
    } catch {
      finish();
    }
  });
}

async function pickSupportedVideoConfig(
  width: number,
  height: number,
  bitrate: number,
  framerate: number
): Promise<VideoEncoderConfig | null> {
  // High & Main profiles FIRST for crisp sharp HD text and gradients (Baseline only as last resort)
  const codecs = ['avc1.640028', 'avc1.4d002a', 'avc1.4d001f', 'avc1.420028', 'avc1.42001f'];
  const accelModes: HardwareAcceleration[] = [
    'prefer-hardware',
    'no-preference',
    'prefer-software',
  ];
  for (const codec of codecs) {
    for (const hardwareAcceleration of accelModes) {
      const cfg: VideoEncoderConfig = {
        codec,
        width,
        height,
        bitrate,
        bitrateMode: 'variable',
        framerate,
        hardwareAcceleration,
        avc: { format: 'avc' },
      };
      try {
        const res = await VideoEncoder.isConfigSupported(cfg);
        if (res.supported) {
          return res.config || cfg;
        }
      } catch {
        // continue probing
      }
    }
  }
  return null;
}

async function pickSupportedAudioConfig(
  sampleRate: number,
  numberOfChannels: number
): Promise<AudioEncoderConfig | null> {
  if (typeof AudioEncoder === 'undefined' || typeof AudioData === 'undefined') {
    return null;
  }
  const cfg: AudioEncoderConfig = {
    codec: 'mp4a.40.2',
    sampleRate,
    numberOfChannels,
    bitrate: 128_000,
  };
  try {
    const res = await AudioEncoder.isConfigSupported(cfg);
    if (res.supported) {
      return res.config || cfg;
    }
  } catch {
    // unsupported
  }
  return null;
}

async function readAndDecodeAudio(
  file: File | null,
  url: string | null,
  decodeCtx: AudioContext
): Promise<AudioBuffer | null> {
  let arr: ArrayBuffer;
  if (file) {
    if (file.size > 45 * 1024 * 1024) {
      throw new Error('AUDIO_TOO_LARGE');
    }
    arr = await file.arrayBuffer();
  } else if (url) {
    const resp = await fetch(url);
    if (!resp.ok) return null;
    arr = await resp.arrayBuffer();
  } else {
    return null;
  }
  if (!arr || arr.byteLength === 0) return null;
  return await withTimeout(decodeCtx.decodeAudioData(arr.slice(0)), 8000, 'AUDIO_DECODE_TIMEOUT');
}

async function mixAudioOffline(opts: {
  videoFile: File | null;
  videoUrl: string | null;
  voiceFile: File | null;
  voiceUrl: string | null;
  trimStart: number;
  clipDuration: number;
  speed: number;
  outputDurationSec: number;
  videoVolume: number;
  voiceVolume: number;
}): Promise<AudioBuffer | null> {
  const sampleRate = 48000;
  const needVideoAudio = Boolean((opts.videoFile || opts.videoUrl) && opts.videoVolume > 0.01);
  const needVoiceAudio = Boolean((opts.voiceFile || opts.voiceUrl) && opts.voiceVolume > 0.01);
  if (!needVideoAudio && !needVoiceAudio) return null;

  const AudioCtxCtor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtxCtor || typeof OfflineAudioContext === 'undefined') return null;

  const decodeCtx = new AudioCtxCtor();
  try {
    const [videoBuf, voiceBuf] = await Promise.all([
      needVideoAudio
        ? readAndDecodeAudio(opts.videoFile, opts.videoUrl, decodeCtx).catch((e) => {
            if (e instanceof Error && e.message === 'AUDIO_TOO_LARGE') throw e;
            return null;
          })
        : Promise.resolve(null),
      needVoiceAudio
        ? readAndDecodeAudio(opts.voiceFile, opts.voiceUrl, decodeCtx).catch(() => null)
        : Promise.resolve(null),
    ]);

    if (!videoBuf && !voiceBuf) return null;

    const totalFrames = Math.max(1024, Math.ceil(opts.outputDurationSec * sampleRate));
    const offline = new OfflineAudioContext(2, totalFrames, sampleRate);

    if (videoBuf) {
      const src = offline.createBufferSource();
      src.buffer = videoBuf;
      src.playbackRate.value = opts.speed;
      const gain = offline.createGain();
      gain.gain.value = Math.max(0, Math.min(1, opts.videoVolume));
      src.connect(gain);
      gain.connect(offline.destination);
      const safeOffset = Math.max(0, Math.min(opts.trimStart, Math.max(0, videoBuf.duration - 0.05)));
      const safeSourceDur = Math.max(0.05, Math.min(opts.clipDuration, videoBuf.duration - safeOffset));
      src.start(0, safeOffset, safeSourceDur);
    }

    if (voiceBuf) {
      const src = offline.createBufferSource();
      src.buffer = voiceBuf;
      const gain = offline.createGain();
      gain.gain.value = Math.max(0, Math.min(1, opts.voiceVolume));
      src.connect(gain);
      gain.connect(offline.destination);
      const maxDur = Math.min(voiceBuf.duration, opts.outputDurationSec);
      src.start(0, 0, Math.max(0.05, maxDur));
    }

    return await withTimeout(offline.startRendering(), 8000, 'AUDIO_MIX_TIMEOUT');
  } finally {
    try {
      await decodeCtx.close();
    } catch {
      // ignore
    }
  }
}

async function encodeAudioBufferToAac(
  buffer: AudioBuffer,
  audioEncoder: AudioEncoder,
  isCanceled: () => boolean
): Promise<void> {
  const sampleRate = buffer.sampleRate;
  const numChannels = Math.min(2, buffer.numberOfChannels);
  const totalFrames = buffer.length;
  const chunkFrames = 1024;
  const left = buffer.getChannelData(0);
  const right = numChannels > 1 ? buffer.getChannelData(1) : left;

  for (let offset = 0; offset < totalFrames; offset += chunkFrames) {
    if (isCanceled()) break;
    while (audioEncoder.encodeQueueSize > 16) {
      if (isCanceled()) break;
      await delay(5);
    }
    const len = Math.min(chunkFrames, totalFrames - offset);
    const planar = new Float32Array(len * numChannels);
    planar.set(left.subarray(offset, offset + len), 0);
    if (numChannels > 1) {
      planar.set(right.subarray(offset, offset + len), len);
    }
    const audioData = new AudioData({
      format: 'f32-planar',
      sampleRate,
      numberOfFrames: len,
      numberOfChannels: numChannels,
      timestamp: Math.round((offset / sampleRate) * 1_000_000),
      data: planar,
    });
    try {
      audioEncoder.encode(audioData);
    } finally {
      audioData.close();
    }
  }
}

export async function exportCanvasToMp4(opts: Mp4ExportOptions): Promise<Mp4ExportResult> {
  const { width, height, brand, content, state, videoEl, demoImg, logoImg, speed } = opts;
  const evenW = width % 2 === 0 ? width : width - 1;
  const evenH = height % 2 === 0 ? height : height - 1;
  const exportingUploaded = Boolean(state.videoUrl && videoEl);
  const outputDurationSec = Math.max(0.6, opts.clipDuration / Math.max(0.25, speed));
  const fps = 30;
  // High crisp bitrate so Bengali headlines and news footage look HD, never blurry
  const bitrate = evenW * evenH > 900_000 ? 8_000_000 : 6_000_000;

  opts.onProgress(2);

  const videoConfig = await pickSupportedVideoConfig(evenW, evenH, bitrate, fps);
  if (!videoConfig) {
    throw new Error('VIDEO_ENCODER_UNSUPPORTED');
  }

  // Never silently drop audio: if user wants sound and offline decode fails,
  // throw so MediaRecorder captures real live audio directly from the <video>/<audio> elements!
  const wantsAudio =
    !opts.muted &&
    ((exportingUploaded && opts.videoVolume > 0.01) ||
      (Boolean(state.voiceUrl) && opts.voiceVolume > 0.01));

  let mixedAudio: AudioBuffer | null = null;
  if (wantsAudio) {
    opts.onProgress(5);
    mixedAudio = await mixAudioOffline({
      videoFile: exportingUploaded ? opts.videoFile : null,
      videoUrl: exportingUploaded ? state.videoUrl : null,
      voiceFile: opts.voiceFile,
      voiceUrl: state.voiceUrl || null,
      trimStart: opts.trimStart,
      clipDuration: opts.clipDuration,
      speed,
      outputDurationSec,
      videoVolume: opts.videoVolume,
      voiceVolume: opts.voiceVolume,
    });
    if (!mixedAudio) {
      throw new Error('AUDIO_DECODE_FAILED');
    }
  }

  let audioConfig: AudioEncoderConfig | null = null;
  if (mixedAudio) {
    audioConfig = await pickSupportedAudioConfig(mixedAudio.sampleRate, 2);
    if (!audioConfig) {
      throw new Error('AUDIO_ENCODER_UNSUPPORTED');
    }
  }

  opts.onProgress(8);

  const target = new ArrayBufferTarget();
  const muxer = new Muxer({
    target,
    video: {
      codec: 'avc',
      width: evenW,
      height: evenH,
    },
    ...(audioConfig && mixedAudio
      ? {
          audio: {
            codec: 'aac',
            sampleRate: mixedAudio.sampleRate,
            numberOfChannels: 2,
          },
        }
      : {}),
    fastStart: 'in-memory',
    firstTimestampBehavior: 'offset',
  });

  let encoderError: Error | null = null;

  const videoEncoder = new VideoEncoder({
    output: (chunk, meta) => {
      muxer.addVideoChunk(chunk, meta);
    },
    error: (err) => {
      encoderError = err instanceof Error ? err : new Error(String(err));
    },
  });
  videoEncoder.configure(videoConfig);

  let audioEncoder: AudioEncoder | null = null;
  if (audioConfig && mixedAudio) {
    audioEncoder = new AudioEncoder({
      output: (chunk, meta) => {
        muxer.addAudioChunk(chunk, meta);
      },
      error: (err) => {
        encoderError = err instanceof Error ? err : new Error(String(err));
      },
    });
    audioEncoder.configure(audioConfig);
  }

  const offCanvas = document.createElement('canvas');
  offCanvas.width = evenW;
  offCanvas.height = evenH;
  const ctx = offCanvas.getContext('2d', { alpha: false });
  if (!ctx) {
    throw new Error('CANVAS_CONTEXT_FAILED');
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const encodeCurrentCanvas = (timestampUs: number, durationUs: number, keyFrame: boolean) => {
    const vf = new VideoFrame(offCanvas, { timestamp: timestampUs, duration: durationUs });
    try {
      videoEncoder.encode(vf, { keyFrame });
    } finally {
      vf.close();
    }
  };

  let posterDataUrl = '';
  const totalOutUs = Math.round(outputDurationSec * 1_000_000);
  const frameDurationUs = Math.round(1_000_000 / fps);
  let lastTsUs = 0;
  let encodedFrames = 0;

  try {
    if (exportingUploaded && videoEl) {
      const prevMuted = videoEl.muted;
      const prevLoop = videoEl.loop;
      videoEl.muted = true;
      videoEl.loop = false;
      videoEl.playsInline = true;
      videoEl.pause();
      videoEl.playbackRate = speed;

      await seekVideoTo(videoEl, opts.trimStart);

      renderVideoFrame(ctx, evenW, evenH, brand, content, state, videoEl, logoImg, 0, false);
      try {
        posterDataUrl = offCanvas.toDataURL('image/jpeg', 0.85);
      } catch {
        posterDataUrl = '';
      }
      encodeCurrentCanvas(0, frameDurationUs, true);
      encodedFrames = 1;
      let frameIndex = 1;
      let lastKeyUs = 0;

      const rVfcSupported =
        typeof (videoEl as HTMLVideoElement & { requestVideoFrameCallback?: unknown })
          .requestVideoFrameCallback === 'function';

      await new Promise<void>((resolve) => {
        let finished = false;
        let heartbeatTimer = 0;
        let vfcHandle = 0;
        let stallTimer = 0;

        const finish = () => {
          if (finished) return;
          finished = true;
          if (heartbeatTimer) window.clearInterval(heartbeatTimer);
          if (stallTimer) window.clearTimeout(stallTimer);
          const v = videoEl as HTMLVideoElement & { cancelVideoFrameCallback?: (h: number) => void };
          if (vfcHandle && typeof v.cancelVideoFrameCallback === 'function') {
            try {
              v.cancelVideoFrameCallback(vfcHandle);
            } catch {
              // ignore
            }
          }
          videoEl.onended = null;
          try {
            videoEl.pause();
          } catch {
            // ignore
          }
          videoEl.muted = prevMuted;
          videoEl.loop = prevLoop;
          resolve();
        };

        const captureStep = (mediaTimeSec: number) => {
          if (finished) return;
          if (opts.isCanceled() || encoderError) {
            finish();
            return;
          }
          if (videoEl.readyState < 2) return;
          const srcElapsed = Math.max(0, mediaTimeSec - opts.trimStart);
          const outElapsedSec = srcElapsed / Math.max(0.25, speed);
          const targetTsUs = Math.round(outElapsedSec * 1_000_000);

          if (mediaTimeSec >= opts.trimEnd - 0.05 || targetTsUs >= totalOutUs - 20_000) {
            if (targetTsUs > lastTsUs + 12_000 && videoEncoder.encodeQueueSize < 16) {
              renderVideoFrame(
                ctx,
                evenW,
                evenH,
                brand,
                content,
                state,
                videoEl,
                logoImg,
                Math.max(0, opts.clipDuration),
                false
              );
              const finalTs = Math.min(totalOutUs, Math.max(lastTsUs + 16_000, targetTsUs));
              encodeCurrentCanvas(finalTs, frameDurationUs, finalTs - lastKeyUs >= 1_000_000);
              lastTsUs = finalTs;
              encodedFrames += 1;
            }
            opts.onProgress(93);
            finish();
            return;
          }

          if (targetTsUs <= lastTsUs + 24_000 || videoEncoder.encodeQueueSize > 12) {
            return;
          }

          renderVideoFrame(ctx, evenW, evenH, brand, content, state, videoEl, logoImg, srcElapsed, false);
          const deltaUs = Math.max(16_000, Math.min(200_000, targetTsUs - lastTsUs));
          const isKey = targetTsUs - lastKeyUs >= 1_000_000 || frameIndex % 30 === 0;
          encodeCurrentCanvas(targetTsUs, deltaUs, isKey);
          if (isKey) lastKeyUs = targetTsUs;
          lastTsUs = targetTsUs;
          frameIndex += 1;
          encodedFrames += 1;

          const pct = Math.min(92, 8 + Math.round((targetTsUs / totalOutUs) * 84));
          opts.onProgress(pct);
        };

        videoEl.onended = () => {
          captureStep(Math.max(videoEl.currentTime, opts.trimEnd));
          finish();
        };

        // Generous stall timeout so healthy exports are never truncated early
        stallTimer = window.setTimeout(finish, Math.max(15_000, outputDurationSec * 1000 * 2.5));

        if (rVfcSupported) {
          const v = videoEl as HTMLVideoElement & {
            requestVideoFrameCallback: (cb: (now: number, meta: { mediaTime: number }) => void) => number;
          };
          const onFrame = (_now: number, meta: { mediaTime: number }) => {
            if (finished) return;
            captureStep(meta.mediaTime);
            if (!finished) {
              vfcHandle = v.requestVideoFrameCallback(onFrame);
            }
          };
          vfcHandle = v.requestVideoFrameCallback(onFrame);
        }

        heartbeatTimer = window.setInterval(() => {
          if (finished) return;
          if (opts.isCanceled() || encoderError) {
            finish();
            return;
          }
          if (videoEl.ended || videoEl.currentTime >= opts.trimEnd - 0.05) {
            captureStep(Math.max(videoEl.currentTime, opts.trimEnd));
            finish();
            return;
          }
          captureStep(videoEl.currentTime);
        }, 35);

        videoEl.play().catch(() => {
          finish();
        });
      });

      const encodedDurationSec = lastTsUs / 1_000_000;
      if (
        !opts.isCanceled() &&
        !encoderError &&
        (encodedFrames < 5 || (outputDurationSec > 1.5 && encodedDurationSec < outputDurationSec * 0.78))
      ) {
        throw new Error('TRUNCATED_EXPORT');
      }
    } else {
      const totalFrames = Math.max(15, Math.round(outputDurationSec * fps));
      for (let i = 0; i < totalFrames; i++) {
        if (opts.isCanceled() || encoderError) break;
        while (videoEncoder.encodeQueueSize > 8) {
          if (opts.isCanceled() || encoderError) break;
          await delay(8);
        }
        const outSec = i / fps;
        const elapsedSec = outSec * speed;
        renderVideoFrame(ctx, evenW, evenH, brand, content, state, demoImg, logoImg, elapsedSec, true);
        if (i === 0) {
          try {
            posterDataUrl = offCanvas.toDataURL('image/jpeg', 0.85);
          } catch {
            posterDataUrl = '';
          }
        }
        const tsUs = Math.round(outSec * 1_000_000);
        encodeCurrentCanvas(tsUs, frameDurationUs, i % fps === 0);
        lastTsUs = tsUs;
        encodedFrames += 1;
        if (i % 3 === 0 || i === totalFrames - 1) {
          opts.onProgress(Math.min(92, 8 + Math.round(((i + 1) / totalFrames) * 84)));
          await delay(0);
        }
      }
    }

    if (opts.isCanceled()) {
      throw new Error('EXPORT_CANCELED');
    }
    if (encoderError) {
      throw encoderError;
    }

    if (audioEncoder && mixedAudio) {
      opts.onProgress(95);
      await encodeAudioBufferToAac(mixedAudio, audioEncoder, opts.isCanceled);
      await withTimeout(audioEncoder.flush(), 8000, 'AUDIO_FLUSH_TIMEOUT');
    }

    opts.onProgress(98);
    await withTimeout(videoEncoder.flush(), 8000, 'VIDEO_FLUSH_TIMEOUT');

    if (encoderError) {
      throw encoderError;
    }

    muxer.finalize();
    const blob = new Blob([target.buffer], { type: 'video/mp4' });
    opts.onProgress(100);

    return {
      blob,
      posterDataUrl,
      durationSec: Math.max(lastTsUs / 1_000_000, outputDurationSec),
    };
  } finally {
    try {
      if (videoEncoder.state !== 'closed') videoEncoder.close();
    } catch {
      // ignore
    }
    try {
      if (audioEncoder && audioEncoder.state !== 'closed') audioEncoder.close();
    } catch {
      // ignore
    }
  }
}
