'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  Film,
  KeyRound,
  Loader2,
  Mic,
  Play,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
  Wand2,
  X,
} from 'lucide-react';
import { SKILLS, getSkill, type SkillMeta } from '@/lib/skills';
import type { TimelineBeat } from '@/lib/customScene';
import {
  compileFreeformHtml,
  getDimensionsForAspect,
  type AspectRatio,
  type FreeformVideoSpec,
  type GenerationMode,
  type ResolutionPreset,
} from '@/lib/freeformSpec';
import type { RenderJob } from '@/lib/jobs';
import type { ModelOption } from '@/app/api/models/route';
import GitHubStarPopup from '@/components/GitHubStarPopup';
import { SpecEditor } from '@/components/SpecEditor';

type StageTab = 'preview' | 'video' | 'sheet';

const CUSTOM_SKILL_META: SkillMeta = {
  id: 'custom',
  name: 'AI Custom Scene',
  tagline: 'Generates a unique animated scene tailored to your prompt',
  category: '2D',
  durationSec: 5.0,
  three: false,
  examplePrompt: 'A rocket launching from Mars into deep space with glowing stars',
  defaults: {
    title: 'Mission Mars',
    subtitle: 'Into deep space',
    duration: 5.0,
    accent: '#38bdf8',
  },
  fields: [],
  promptGuidance: 'Custom HTML5 Canvas + GSAP scene',
};

const BRUTAL_CARD =
  'rounded-xl border-2 border-zinc-900 bg-white p-3.5 sm:p-5 shadow-[4px_4px_0px_0px_#18181B] sm:shadow-[5px_5px_0px_0px_#18181B]';
const BRUTAL_BTN =
  'inline-flex items-center justify-center gap-2 rounded-lg border-2 border-zinc-900 font-semibold transition-all shadow-[3px_3px_0px_0px_#18181B] hover:-translate-x-[1px] hover:-translate-y-[1px] hover:shadow-[4px_4px_0px_0px_#18181B] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:opacity-50 disabled:pointer-events-none';

export default function StudioPage() {
  const [prompt, setPrompt] = useState('');
  const [lastGeneratedPrompt, setLastGeneratedPrompt] = useState<string>('');
  const [generationMode, setGenerationMode] = useState<GenerationMode>('freeform');
  const [selectedStyleId, setSelectedStyleId] = useState<string>('kurzgesagt');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('9:16');
  const [resolution, setResolution] = useState<ResolutionPreset>('1080p');
  const [voiceoverEnabled, setVoiceoverEnabled] = useState<boolean>(true);
  const [backgroundMusicEnabled, setBackgroundMusicEnabled] = useState<boolean>(true);
  const [freeformSpec, setFreeformSpec] = useState<FreeformVideoSpec | null>(null);
  const [showSpecEditor, setShowSpecEditor] = useState<boolean>(false);
  const [activeSkillId, setActiveSkillId] = useState<string>('custom');
  const [spec, setSpec] = useState<Record<string, unknown>>(() => structuredClone(CUSTOM_SKILL_META.defaults));
  const [customHtml, setCustomHtml] = useState<string | null>(null);
  const [timeline, setTimeline] = useState<TimelineBeat[]>([]);
  const [hasClickedGenerate, setHasClickedGenerate] = useState(false);
  const [breakdownCollapsed, setBreakdownCollapsed] = useState(false);

  const [hasGeminiKey, setHasGeminiKey] = useState(false);
  const [maskedGeminiKey, setMaskedGeminiKey] = useState('');
  const [hasNvidiaKey, setHasNvidiaKey] = useState(false);
  const [maskedNvidiaKey, setMaskedNvidiaKey] = useState('');
  const [availableModels, setAvailableModels] = useState<ModelOption[]>([]);
  const [selectedModel, setSelectedModel] = useState<string>('gemini-3-flash-preview');
  const [modelsLoading, setModelsLoading] = useState(false);
  const [modelMenuOpen, setModelMenuOpen] = useState(false);
  const [videoDuration, setVideoDuration] = useState<number>(5);
  const [durationMenuOpen, setDurationMenuOpen] = useState(false);
  const [voiceMenuOpen, setVoiceMenuOpen] = useState(false);
  const [showKeyModal, setShowKeyModal] = useState(false);

  const hasAnyKey = hasGeminiKey || hasNvidiaKey;

  const [generating, setGenerating] = useState(false);
  const [genMode, setGenMode] = useState<'gemini' | 'nvidia' | 'fallback' | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [previewHtml, setPreviewHtml] = useState<string | null>(null);
  const [previewAudioUrl, setPreviewAudioUrl] = useState<string | null>(null);
  const [audioPreset, setAudioPreset] = useState<string>('auto');
  const [voice, setVoice] = useState<string>('en-US-GuyNeural');
  const [voiceText, setVoiceText] = useState<string>('');
  const [showCaptions, setShowCaptions] = useState<boolean>(true);
  const [muted, setMuted] = useState<boolean>(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewKey, setPreviewKey] = useState(0);

  const [stageTab, setStageTab] = useState<StageTab>('preview');
  const [activeJob, setActiveJob] = useState<RenderJob | null>(null);
  const [recentJobs, setRecentJobs] = useState<RenderJob[]>([]);
  const [serverRender, setServerRender] = useState<boolean>(true);
  const [githubStars, setGithubStars] = useState<number | null>(null);

  const pollTimerRef = useRef<NodeJS.Timeout | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const modelMenuRef = useRef<HTMLDivElement | null>(null);
  const durationMenuRef = useRef<HTMLDivElement | null>(null);
  const voiceMenuRef = useRef<HTMLDivElement | null>(null);

  const isVideoGenerating = previewLoading || activeJob?.status === 'running';
  const isBusy = generating || isVideoGenerating;

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (modelMenuRef.current && !modelMenuRef.current.contains(e.target as Node)) {
        setModelMenuOpen(false);
      }
      if (durationMenuRef.current && !durationMenuRef.current.contains(e.target as Node)) {
        setDurationMenuOpen(false);
      }
      if (voiceMenuRef.current && !voiceMenuRef.current.contains(e.target as Node)) {
        setVoiceMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const fetchAvailableModels = useCallback(async () => {
    setModelsLoading(true);
    try {
      const res = await fetch('/api/models');
      if (res.ok) {
        const data = await res.json();
        const list = Array.isArray(data.models) ? (data.models as ModelOption[]) : [];
        setAvailableModels(list);
        const recId =
          typeof data.recommendedModel === 'string'
            ? data.recommendedModel
            : data.recommendedModel?.id;
        if (recId) {
          setSelectedModel(recId);
        } else if (list.length > 0) {
          setSelectedModel(list[0].id);
        }
      } else {
        setAvailableModels([]);
      }
    } catch {
      setAvailableModels([]);
    } finally {
      setModelsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchJobs();
    fetch('/api/key')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          const gKey = Boolean(d.hasGeminiKey ?? d.hasKey);
          const nKey = Boolean(d.hasNvidiaKey);
          setHasGeminiKey(gKey);
          setMaskedGeminiKey(typeof d.maskedGeminiKey === 'string' ? d.maskedGeminiKey : typeof d.maskedKey === 'string' ? d.maskedKey : '');
          setHasNvidiaKey(nKey);
          setMaskedNvidiaKey(typeof d.maskedNvidiaKey === 'string' ? d.maskedNvidiaKey : '');
          if (gKey || nKey) fetchAvailableModels();
        }
      })
      .catch(() => { });
    fetch('/api/capabilities')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && typeof d.serverRender === 'boolean') setServerRender(d.serverRender);
      })
      .catch(() => { });
    fetch('https://api.github.com/repos/paswans05/AnimationVideo')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && typeof d.stargazers_count === 'number') setGithubStars(d.stargazers_count);
      })
      .catch(() => { });
  }, []);

  const fetchJobs = async () => {
    try {
      const res = await fetch('/api/jobs');
      if (res.ok) {
        const data = await res.json();
        setRecentJobs(data.jobs || []);
      }
    } catch {
      // ignore
    }
  };

  const refreshPreview = useCallback(
    async (
      skillId: string,
      nextSpec: Record<string, unknown>,
      htmlOverride?: string | null,
      audioOverride?: string,
      voiceOverride?: string,
      captionsOverride?: boolean,
      voiceTextOverride?: string
    ) => {
      setPreviewLoading(true);
      setErrorMsg(null);
      try {
        const res = await fetch('/api/preview', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            skillId,
            spec: {
              ...nextSpec,
              audio: audioOverride ?? (backgroundMusicEnabled ? audioPreset : 'none'),
              voice: voiceOverride ?? (voiceoverEnabled ? voice : 'none'),
              voiceText: voiceTextOverride ?? (typeof nextSpec.voiceText === 'string' ? nextSpec.voiceText : voiceText),
              showCaptions: captionsOverride ?? showCaptions,
            },
            customHtml: skillId === 'custom' ? htmlOverride : undefined,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setErrorMsg(data.error || 'Preview failed');
        } else {
          setPreviewHtml(data.previewHtml || null);
          setPreviewAudioUrl(data.audioUrl || null);
          setPreviewKey((k) => k + 1);
          setStageTab('preview');
        }
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Preview request failed');
      } finally {
        setPreviewLoading(false);
      }
    },
    [audioPreset, backgroundMusicEnabled, showCaptions, voice, voiceText, voiceoverEnabled]
  );

  const generateFromPrompt = useCallback(
    async (promptText: string, skillChoice: string) => {
      if (!promptText.trim()) return;
      setGenerating(true);
      setErrorMsg(null);
      try {
        const activeModelObj = availableModels.find((m) => m.id === selectedModel);
        const effSkillId = generationMode === 'style' ? selectedStyleId : skillChoice;
        const res = await fetch('/api/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt: promptText,
            skillId: effSkillId,
            generationMode,
            provider: activeModelObj?.provider,
            model: selectedModel,
            duration: videoDuration,
            aspectRatio,
            resolution,
            voiceoverEnabled,
            backgroundMusicEnabled,
            voice,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setErrorMsg(data.error || 'Failed to generate scene');
          return;
        }
        setActiveSkillId(data.skillId);
        setSpec(data.spec);
        if (data.freeformSpec) {
          setFreeformSpec(data.freeformSpec as FreeformVideoSpec);
        } else {
          setFreeformSpec(null);
        }
        if (typeof data.spec?.voiceText === 'string') {
          setVoiceText(data.spec.voiceText);
        }
        setCustomHtml(data.customHtml ?? null);
        setTimeline(Array.isArray(data.timeline) ? data.timeline : []);
        setGenMode(data.mode);
        setLastGeneratedPrompt(promptText.trim());
        setPreviewHtml(null);
        setPreviewAudioUrl(null);
        if (data.warning) {
          setErrorMsg(`AI fallback used: ${data.warning}`);
        }
        return {
          skillId: data.skillId as string,
          spec: data.spec as Record<string, unknown>,
          customHtml: (data.customHtml ?? null) as string | null,
        };
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Generation failed');
      } finally {
        setGenerating(false);
      }
    },
    [
      aspectRatio,
      availableModels,
      backgroundMusicEnabled,
      generationMode,
      resolution,
      selectedModel,
      selectedStyleId,
      videoDuration,
      voice,
      voiceoverEnabled,
    ]
  );

  const handleBrowserExport = async (renderSkillId: string, renderSpec: Record<string, unknown>) => {
    setStageTab('preview');

    let canvas: HTMLCanvasElement | null = null;
    let win: Window | null = null;
    for (let attempt = 0; attempt < 30; attempt++) {
      const iframe = iframeRef.current;
      const doc = iframe?.contentDocument;
      win = iframe?.contentWindow ?? null;
      canvas = (doc?.querySelector('canvas') as HTMLCanvasElement | null) ?? null;
      if (canvas && win && canvas.width > 0) break;
      await new Promise((r) => setTimeout(r, 100));
    }

    if (!canvas || !win) {
      setErrorMsg('Preview canvas did not load in time. Please click Update Live Preview and try again.');
      return;
    }
    if (typeof canvas.captureStream !== 'function') {
      setErrorMsg('Your browser does not support canvas.captureStream() video recording.');
      return;
    }

    const durSec = Number(renderSpec.duration || 5.0);
    const jobId = `cloud_${Date.now()}`;
    setActiveJob({
      id: jobId,
      skillId: renderSkillId,
      prompt,
      status: 'running',
      createdAt: new Date().toISOString(),
      logs: `Recording ${durSec.toFixed(1)}s 1080x1920 video in browser...\n`,
      spec: renderSpec,
    });

    try {
      const videoStream = canvas.captureStream(30);
      let audioCtx: AudioContext | null = null;
      let audioSource: AudioBufferSourceNode | null = null;
      const tracks: MediaStreamTrack[] = [...videoStream.getVideoTracks()];

      if (previewAudioUrl && !muted) {
        try {
          const resp = await fetch(previewAudioUrl);
          const arr = await resp.arrayBuffer();
          audioCtx = new AudioContext();
          const decoded = await audioCtx.decodeAudioData(arr);
          const dest = audioCtx.createMediaStreamDestination();
          audioSource = audioCtx.createBufferSource();
          audioSource.buffer = decoded;
          audioSource.connect(dest);
          tracks.push(...dest.stream.getAudioTracks());
        } catch {
          // continue video-only if audio decode fails
        }
      }

      const combined = new MediaStream(tracks);
      const mimeType =
        ['video/mp4;codecs=avc1,mp4a', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find((m) =>
          MediaRecorder.isTypeSupported(m)
        ) || '';

      const chunks: BlobPart[] = [];
      const recorder = mimeType ? new MediaRecorder(combined, { mimeType, videoBitsPerSecond: 6_000_000 }) : new MediaRecorder(combined);
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };

      const finished = new Promise<Blob>((resolve) => {
        recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType || 'video/webm' }));
      });

      recorder.start();
      win.postMessage('play', '*');
      if (audioSource) audioSource.start(0);

      await new Promise((r) => setTimeout(r, (durSec + 0.15) * 1000));
      recorder.stop();
      if (audioSource) {
        try {
          audioSource.stop();
        } catch {
          // ignore
        }
      }
      if (audioCtx) {
        await audioCtx.close().catch(() => { });
      }

      const blob = await finished;
      const blobUrl = URL.createObjectURL(blob);
      setActiveJob((prev) =>
        prev
          ? {
            ...prev,
            status: 'done',
            finishedAt: new Date().toISOString(),
            videoUrl: blobUrl,
            logs: `${prev.logs}Done! Exported ${(blob.size / (1024 * 1024)).toFixed(2)} MB (${blob.type || 'video/webm'}).`,
          }
          : null
      );
      setStageTab('video');
    } catch (err) {
      setActiveJob((prev) =>
        prev
          ? {
            ...prev,
            status: 'error',
            error: err instanceof Error ? err.message : 'Browser export failed',
            logs: `${prev.logs}Error: ${err instanceof Error ? err.message : 'Export failed'}`,
          }
          : null
      );
    }
  };

  const handleRenderMp4 = async () => {
    setErrorMsg(null);
    let renderSkillId = activeSkillId;
    let renderSpec = spec;
    let renderHtml = customHtml;

    if (prompt.trim() && prompt.trim() !== lastGeneratedPrompt.trim()) {
      setHasClickedGenerate(true);
      const generated = await generateFromPrompt(prompt, 'custom');
      if (generated) {
        renderSkillId = generated.skillId;
        renderSpec = generated.spec;
        renderHtml = generated.customHtml;
      }
    }

    await refreshPreview(renderSkillId, renderSpec, renderHtml);

    if (!serverRender) {
      await handleBrowserExport(renderSkillId, renderSpec);
      return;
    }

    try {
      const res = await fetch('/api/render', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          skillId: renderSkillId,
          prompt,
          spec: {
            ...renderSpec,
            audio: backgroundMusicEnabled ? audioPreset : 'none',
            voice: voiceoverEnabled ? voice : 'none',
            voiceText,
            showCaptions,
          },
          customHtml: renderSkillId === 'custom' ? renderHtml : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Failed to start render');
        return;
      }
      setActiveJob(data.job);
      startPolling(data.job.id);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Render failed');
    }
  };

  const startPolling = (jobId: string) => {
    if (pollTimerRef.current) clearInterval(pollTimerRef.current);
    pollTimerRef.current = setInterval(async () => {
      try {
        const res = await fetch(`/api/jobs/${jobId}`);
        if (!res.ok) return;
        const data = await res.json();
        const job = data.job as RenderJob;
        setActiveJob(job);
        if (job.status === 'done' || job.status === 'error') {
          if (pollTimerRef.current) clearInterval(pollTimerRef.current);
          fetchJobs();
          if (job.status === 'done') {
            setStageTab('video');
          }
        }
      } catch {
        // ignore transient poll error
      }
    }, 1500);
  };

  useEffect(() => {
    return () => {
      if (pollTimerRef.current) clearInterval(pollTimerRef.current);
    };
  }, []);

  const saveApiKey = async (provider: 'gemini' | 'nvidia', val: string) => {
    try {
      const res = await fetch('/api/key', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider, apiKey: val }),
      });
      if (res.ok) {
        const data = await res.json();
        const nextGemini = provider === 'gemini' ? Boolean(data.hasKey) : hasGeminiKey;
        const nextNvidia = provider === 'nvidia' ? Boolean(data.hasKey) : hasNvidiaKey;
        if (provider === 'gemini') {
          setHasGeminiKey(Boolean(data.hasKey));
          setMaskedGeminiKey(typeof data.maskedKey === 'string' ? data.maskedKey : '');
        } else {
          setHasNvidiaKey(Boolean(data.hasKey));
          setMaskedNvidiaKey(typeof data.maskedKey === 'string' ? data.maskedKey : '');
        }
        if (nextGemini || nextNvidia) {
          await fetchAvailableModels();
        } else {
          setAvailableModels([]);
        }
      }
    } catch {
      // ignore
    }
  };

  const handleClearJobs = async () => {
    try {
      const res = await fetch('/api/jobs', { method: 'DELETE' });
      if (res.ok) {
        const data = await res.json();
        const remaining = (data.jobs || []) as RenderJob[];
        setRecentJobs(remaining);
        if (activeJob && activeJob.status !== 'running') {
          setActiveJob(null);
          setStageTab('preview');
        }
      }
    } catch {
      // ignore
    }
  };

  const quickPrompts = [
    { label: 'Mars Rocket', text: 'A rocket launching from Mars into deep space with glowing stars' },
    { label: 'Cyberpunk Rain', text: 'Neon cyberpunk city street at night in rain with flying cars' },
    { label: 'Ocean Waves', text: 'Calm glowing ocean waves under a turquoise sky' },
    { label: 'AI Neural Net', text: 'Future AI neural network connecting glowing quantum nodes' },
    { label: 'Startup Growth', text: 'Startup revenue growth chart rising fast this year' },
  ];

  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-[#FFFDF7] text-zinc-950">
      {/* Header (Fixed at top) */}
      <header className="fixed inset-x-0 top-0 z-40 border-b-2 border-zinc-900 bg-[#FFFDF7]/95 backdrop-blur">
        <div className="relative mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2.5 px-3 py-2.5 sm:gap-3 sm:px-6 sm:py-3">
          <div className="flex items-center">
            <Link href="/" className="inline-flex items-center text-xl font-extrabold tracking-tight text-zinc-950 sm:text-2xl">
              <span>
                Animation<span className="text-amber-500">Video</span>
              </span>
            </Link>
          </div>

          <nav className="order-3 flex w-full items-center justify-center gap-2 md:order-2 md:w-auto lg:absolute lg:left-1/2 lg:-translate-x-1/2">
            <Link
              href="/"
              className="inline-flex h-8 flex-1 items-center justify-center whitespace-nowrap rounded-lg border-2 border-zinc-900 bg-amber-300 px-3 font-mono text-xs font-bold uppercase text-zinc-950 shadow-[2px_2px_0px_0px_#18181B] sm:h-9 sm:flex-none sm:px-3.5"
            >
              Studio
            </Link>
            <Link
              href="/overlay"
              className="inline-flex h-8 flex-1 items-center justify-center whitespace-nowrap rounded-lg border-2 border-zinc-900 bg-white px-3 font-mono text-xs font-bold uppercase text-zinc-950 shadow-[2px_2px_0px_0px_#18181B] transition hover:bg-amber-100 sm:h-9 sm:flex-none sm:px-3.5"
            >
              OBS Overlay
            </Link>
          </nav>

          <div className="order-2 flex items-center justify-end gap-1.5 sm:gap-2 md:order-3">
            <a
              href="https://github.com/paswans05/AnimationVideo"
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-8 items-center justify-center gap-1 whitespace-nowrap rounded-lg border-2 border-zinc-900 bg-white px-2 font-mono text-[11px] font-bold text-zinc-900 shadow-[2px_2px_0px_0px_#18181B] transition hover:bg-amber-100 sm:h-9 sm:gap-1.5 sm:px-3 sm:text-xs"
            >
              <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 shrink-0 fill-current sm:h-4 sm:w-4" aria-hidden="true">
                <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.69-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.05 11.05 0 0 1 5.8 0c2.21-1.49 3.18-1.18 3.18-1.18.63 1.59.23 2.76.11 3.05.74.8 1.19 1.83 1.19 3.09 0 4.42-2.69 5.39-5.26 5.68.41.36.78 1.06.78 2.14 0 1.54-.01 2.79-.01 3.17 0 .31.21.67.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
              </svg>
              <span className="hidden sm:inline">GitHub</span>
              <span className="text-amber-500">★</span>
              <span>
                {githubStars === null
                  ? 'Star'
                  : githubStars >= 1000
                    ? `${(githubStars / 1000).toFixed(1)}k`
                    : githubStars}
              </span>
            </a>
            {genMode && (
              <span className="hidden h-9 items-center justify-center whitespace-nowrap rounded-lg border-2 border-zinc-900 bg-amber-100 px-3 font-mono text-xs font-bold text-zinc-900 shadow-[2px_2px_0px_0px_#18181B] lg:inline-flex">
                {genMode === 'gemini' ? 'Gemini AI' : genMode === 'nvidia' ? 'NVIDIA AI' : 'Procedural'}
              </span>
            )}
            <button
              type="button"
              disabled={isBusy}
              onClick={() => setShowKeyModal(true)}
              className="inline-flex h-8 items-center justify-center gap-1 whitespace-nowrap rounded-lg border-2 border-zinc-900 bg-white px-2 font-mono text-[11px] font-bold text-zinc-950 shadow-[2px_2px_0px_0px_#18181B] transition hover:bg-amber-100 disabled:pointer-events-none disabled:opacity-50 sm:h-9 sm:gap-1.5 sm:px-3 sm:text-xs"
            >
              <KeyRound className="h-3.5 w-3.5 shrink-0 text-amber-600" />
              <span className="sm:hidden">{hasAnyKey ? 'Keys Set' : 'API Keys'}</span>
              <span className="hidden sm:inline">{hasAnyKey ? 'API Keys Set' : 'Set API Keys'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Top Alert Banner for Errors */}
      {errorMsg && (
        <div className="fixed inset-x-0 top-24 z-50 mx-auto w-full max-w-3xl px-3 sm:px-6 md:top-20">
          <div className="flex items-start justify-between gap-3 rounded-xl border-2 border-zinc-900 bg-rose-200 px-4 py-3 font-mono text-xs font-bold text-zinc-950 shadow-[4px_4px_0px_0px_#18181B]">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-700" />
              <span className="break-words">{errorMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => setErrorMsg(null)}
              aria-label="Dismiss alert"
              className="shrink-0 rounded-md border border-zinc-900 bg-white p-1 text-zinc-900 hover:bg-rose-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Main Workspace */}
      <main className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-5 px-3 pb-5 pt-28 sm:gap-6 sm:px-6 sm:pb-8 md:pt-24 lg:grid-cols-12">
        {/* Left Column: Prompt, Audio & Actions */}
        <section className="space-y-6 lg:col-span-7">
          {/* Prompt Box */}
          <div className={BRUTAL_CARD}>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <label className="flex items-center gap-2 text-sm font-bold text-zinc-950">
                <Sparkles className="h-4 w-4 text-amber-600" />
                Describe Your Video Prompt
              </label>
              <div
                className="inline-flex rounded-lg border-2 border-zinc-900 bg-[#FFFDF7] p-0.5 shadow-[2px_2px_0px_0px_#18181B]"
                role="group"
                aria-label="Generation mode"
              >
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => {
                    setGenerationMode('freeform');
                    setActiveSkillId('custom');
                  }}
                  className={`rounded-md px-2.5 py-1 font-mono text-[11px] font-bold transition ${
                    generationMode === 'freeform'
                      ? 'bg-amber-300 text-zinc-950'
                      : 'text-zinc-700 hover:bg-amber-100'
                  }`}
                >
                  Freeform AI
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => {
                    setGenerationMode('style');
                    setFreeformSpec(null);
                    setActiveSkillId(selectedStyleId);
                    const sk = getSkill(selectedStyleId);
                    if (sk) setSpec(structuredClone(sk.defaults));
                  }}
                  className={`rounded-md px-2.5 py-1 font-mono text-[11px] font-bold transition ${
                    generationMode === 'style'
                      ? 'bg-amber-300 text-zinc-950'
                      : 'text-zinc-700 hover:bg-amber-100'
                  }`}
                >
                  Style-Based
                </button>
              </div>
            </div>

            {generationMode === 'style' && (
              <div className="mb-3 rounded-lg border-2 border-zinc-900 bg-amber-50 p-2.5">
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1">
                  <span className="font-mono text-[11px] font-bold uppercase text-zinc-700">
                    Choose Animation Style
                  </span>
                  <span className="font-mono text-[10px] font-semibold text-zinc-600">
                    {getSkill(selectedStyleId)?.tagline}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {SKILLS.map((sk) => {
                    const active = sk.id === selectedStyleId;
                    return (
                      <button
                        key={sk.id}
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          setSelectedStyleId(sk.id);
                          setActiveSkillId(sk.id);
                          setSpec(structuredClone(sk.defaults));
                          if (!prompt.trim()) setPrompt(sk.examplePrompt);
                        }}
                        className={`rounded-md border-2 border-zinc-900 px-2 py-1 font-mono text-[11px] font-bold transition ${
                          active
                            ? 'bg-amber-300 text-zinc-950 shadow-[2px_2px_0px_0px_#18181B]'
                            : 'bg-white text-zinc-800 hover:bg-amber-100'
                        }`}
                      >
                        {sk.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              rows={4}
              placeholder="Describe any scene... e.g. 'A rocket launching from Mars into deep space' or 'Cyberpunk city in neon rain'"
              className="w-full rounded-lg border-2 border-zinc-900 bg-[#FFFDF7] p-3.5 font-mono text-sm text-zinc-950 placeholder:text-zinc-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[11px] font-semibold uppercase text-zinc-500">Try:</span>
                {quickPrompts.map((qp) => (
                  <button
                    key={qp.label}
                    type="button"
                    disabled={isBusy}
                    onClick={() => {
                      setPrompt(qp.text);
                      setHasClickedGenerate(true);
                      generateFromPrompt(qp.text, 'custom');
                    }}
                    className="rounded-md border-2 border-zinc-900 bg-amber-100 px-2.5 py-1 font-mono text-[11px] font-semibold text-zinc-900 transition hover:bg-amber-200 disabled:pointer-events-none disabled:opacity-50"
                  >
                    {qp.label}
                  </button>
                ))}
              </div>

              <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                {generationMode === 'freeform' && (
                  <>
                    <select
                      aria-label="Aspect Ratio"
                      disabled={isBusy}
                      value={aspectRatio}
                      onChange={(e) => setAspectRatio(e.target.value as AspectRatio)}
                      className="h-10 rounded-lg border-2 border-zinc-900 bg-[#FFFDF7] px-2.5 font-mono text-xs font-bold text-zinc-950 shadow-[3px_3px_0px_0px_#18181B]"
                    >
                      <option value="9:16">9:16 Vertical</option>
                      <option value="16:9">16:9 Widescreen</option>
                      <option value="1:1">1:1 Square</option>
                    </select>
                    <select
                      aria-label="Resolution"
                      disabled={isBusy}
                      value={resolution}
                      onChange={(e) => setResolution(e.target.value as ResolutionPreset)}
                      className="h-10 rounded-lg border-2 border-zinc-900 bg-[#FFFDF7] px-2.5 font-mono text-xs font-bold text-zinc-950 shadow-[3px_3px_0px_0px_#18181B]"
                    >
                      <option value="1080p">1080p</option>
                      <option value="720p">720p</option>
                    </select>
                  </>
                )}
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => setVoiceoverEnabled((v) => !v)}
                  className={`h-10 rounded-lg border-2 border-zinc-900 px-2.5 font-mono text-[11px] font-bold shadow-[3px_3px_0px_0px_#18181B] transition ${
                    voiceoverEnabled ? 'bg-emerald-200 text-zinc-950' : 'bg-white text-zinc-600'
                  }`}
                >
                  Voice: {voiceoverEnabled ? 'ON' : 'OFF'}
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => setBackgroundMusicEnabled((v) => !v)}
                  className={`h-10 rounded-lg border-2 border-zinc-900 px-2.5 font-mono text-[11px] font-bold shadow-[3px_3px_0px_0px_#18181B] transition ${
                    backgroundMusicEnabled ? 'bg-amber-200 text-zinc-950' : 'bg-white text-zinc-600'
                  }`}
                >
                  Music: {backgroundMusicEnabled ? 'ON' : 'OFF'}
                </button>
                <div ref={durationMenuRef} className="relative">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => setDurationMenuOpen((v) => !v)}
                    className={`${BRUTAL_BTN} h-10 bg-[#FFFDF7] px-3 text-xs text-zinc-950 hover:bg-amber-100 sm:px-3.5`}
                  >
                    <span className="font-mono text-amber-600">Duration:</span>
                    <span className="font-mono font-bold">{videoDuration}s</span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform ${durationMenuOpen ? 'rotate-180' : ''}`}
                    />
                  </button>

                  {durationMenuOpen && (
                    <div className="absolute left-0 top-full z-30 mt-2 w-36 rounded-xl border-2 border-zinc-900 bg-[#FFFDF7] p-1.5 shadow-[5px_5px_0px_0px_#18181B] sm:left-auto sm:right-0">
                      {[5, 10, 15, 20, 30, 45].map((sec) => {
                        const active = sec === videoDuration;
                        return (
                          <button
                            key={sec}
                            type="button"
                            onClick={() => {
                              setVideoDuration(sec);
                              setDurationMenuOpen(false);
                            }}
                            className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 font-mono text-xs font-bold transition ${active
                              ? 'border-2 border-zinc-900 bg-amber-300 text-zinc-950'
                              : 'border-2 border-transparent text-zinc-800 hover:bg-amber-100'
                              }`}
                          >
                            <span>{sec}s</span>
                            {sec === 5 && (
                              <span className="rounded border border-zinc-900 bg-amber-100 px-1 text-[10px]">
                                Fast
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {hasAnyKey && (
                  <div ref={modelMenuRef} className="relative">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => !modelsLoading && availableModels.length > 0 && setModelMenuOpen((v) => !v)}
                      className={`${BRUTAL_BTN} h-10 bg-[#FFFDF7] px-3.5 text-xs text-zinc-950 hover:bg-amber-100`}
                    >
                      <span className="font-mono text-amber-600">Model:</span>
                      <span className="max-w-[160px] truncate font-mono font-bold">
                        {modelsLoading
                          ? 'Checking...'
                          : availableModels.length > 0
                            ? availableModels.find((m) => m.id === selectedModel)?.displayName || selectedModel
                            : 'No models'}
                      </span>
                      {availableModels.length > 0 && (
                        <ChevronDown
                          className={`h-3.5 w-3.5 transition-transform ${modelMenuOpen ? 'rotate-180' : ''}`}
                        />
                      )}
                    </button>

                    {modelMenuOpen && availableModels.length > 0 && (
                      <div className="absolute left-0 top-full z-30 mt-2 max-h-64 w-72 max-w-[calc(100vw-3rem)] overflow-y-auto rounded-xl border-2 border-zinc-900 bg-[#FFFDF7] p-1.5 shadow-[5px_5px_0px_0px_#18181B] sm:left-auto sm:right-0 sm:w-80">
                        {availableModels.map((m) => {
                          const active = m.id === selectedModel;
                          return (
                            <button
                              key={`${m.provider}-${m.id}`}
                              type="button"
                              onClick={() => {
                                setSelectedModel(m.id);
                                setModelMenuOpen(false);
                              }}
                              className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left font-mono text-xs font-bold transition ${active
                                ? 'border-2 border-zinc-900 bg-amber-300 text-zinc-950'
                                : 'border-2 border-transparent text-zinc-800 hover:bg-amber-100'
                                }`}
                            >
                              <span className="truncate">{m.displayName}</span>
                              <span
                                className={`shrink-0 rounded border border-zinc-900 px-1.5 py-0.5 text-[10px] font-bold text-zinc-950 ${m.provider === 'nvidia'
                                  ? 'bg-lime-200'
                                  : m.badge.includes('Free')
                                    ? 'bg-emerald-200'
                                    : 'bg-sky-200'
                                  }`}
                              >
                                {m.badge}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setHasClickedGenerate(true);
                    generateFromPrompt(prompt, 'custom');
                  }}
                  disabled={isBusy || !prompt.trim()}
                  className={`${BRUTAL_BTN} h-10 w-full bg-amber-400 px-4 text-xs text-zinc-950 hover:bg-amber-300 sm:w-auto`}
                >
                  {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
                  {generating ? 'Generating...' : 'Generate Scene'}
                </button>
              </div>
            </div>
          </div>

          {/* Second-by-Second Scene, Audio & Caption Breakdown (shown right below Generate Scene) */}
          {hasClickedGenerate && timeline.length > 0 && (
            <div className={BRUTAL_CARD}>
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-sm font-bold text-zinc-950">
                  <Clock className="h-4 w-4 text-amber-600" />
                  Generated Breakdown (Second-by-Second)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => {
                      const next = !showCaptions;
                      setShowCaptions(next);
                      if (previewHtml) {
                        refreshPreview(activeSkillId, spec, customHtml, audioPreset, voice, next, voiceText);
                      }
                    }}
                    className={`rounded-md border-2 border-zinc-900 px-2 py-1 font-mono text-[11px] font-bold transition disabled:pointer-events-none disabled:opacity-50 ${showCaptions ? 'bg-emerald-200 text-zinc-950' : 'bg-zinc-200 text-zinc-700'
                      }`}
                  >
                    Captions: {showCaptions ? 'ON' : 'OFF'}
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => setBreakdownCollapsed((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-md border-2 border-zinc-900 bg-[#FFFDF7] px-2 py-1 font-mono text-[11px] font-bold text-zinc-950 transition hover:bg-amber-100 disabled:pointer-events-none disabled:opacity-50"
                  >
                    {breakdownCollapsed ? (
                      <>
                        <ChevronDown className="h-3.5 w-3.5" /> Expand
                      </>
                    ) : (
                      <>
                        <ChevronUp className="h-3.5 w-3.5" /> Minimize
                      </>
                    )}
                  </button>
                </div>
              </div>
              {!breakdownCollapsed && (
                <div className="mt-3 space-y-3">
                  {/* Human Voiceover Selector & Script */}
                  <div className="rounded-lg border-2 border-zinc-900 bg-amber-50 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-zinc-950">
                        <Mic className="h-3.5 w-3.5 text-amber-600" />
                        Human Voiceover
                      </span>

                      <div ref={voiceMenuRef} className="relative">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setVoiceMenuOpen((v) => !v)}
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg border-2 border-zinc-900 bg-white px-2.5 font-mono text-xs font-bold text-zinc-950 shadow-[2px_2px_0px_0px_#18181B] transition hover:bg-amber-100 disabled:pointer-events-none disabled:opacity-50"
                        >
                          <span>
                            {
                              [
                                { id: 'en-US-GuyNeural', label: 'Guy (US)' },
                                { id: 'en-US-JennyNeural', label: 'Jenny (US)' },
                                { id: 'en-IN-PrabhatNeural', label: 'Prabhat (IN)' },
                                { id: 'en-IN-NeerjaNeural', label: 'Neerja (IN)' },
                                { id: 'none', label: 'No Voice' },
                              ].find((v) => v.id === voice)?.label || 'Guy (US)'
                            }
                          </span>
                          <ChevronDown
                            className={`h-3.5 w-3.5 transition-transform ${voiceMenuOpen ? 'rotate-180' : ''}`}
                          />
                        </button>

                        {voiceMenuOpen && (
                          <div className="absolute right-0 top-full z-30 mt-1.5 w-44 rounded-xl border-2 border-zinc-900 bg-[#FFFDF7] p-1.5 shadow-[5px_5px_0px_0px_#18181B]">
                            {[
                              { id: 'en-US-GuyNeural', label: 'Guy (US)' },
                              { id: 'en-US-JennyNeural', label: 'Jenny (US)' },
                              { id: 'en-IN-PrabhatNeural', label: 'Prabhat (IN)' },
                              { id: 'en-IN-NeerjaNeural', label: 'Neerja (IN)' },
                              { id: 'none', label: 'No Voice' },
                            ].map((v) => {
                              const active = v.id === voice;
                              return (
                                <button
                                  key={v.id}
                                  type="button"
                                  onClick={() => {
                                    setVoice(v.id);
                                    setVoiceMenuOpen(false);
                                    if (previewHtml) {
                                      refreshPreview(activeSkillId, spec, customHtml, audioPreset, v.id, showCaptions, voiceText);
                                    }
                                  }}
                                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left font-mono text-xs font-bold transition ${active
                                    ? 'border-2 border-zinc-900 bg-amber-300 text-zinc-950'
                                    : 'border-2 border-transparent text-zinc-800 hover:bg-amber-100'
                                    }`}
                                >
                                  <span>{v.label}</span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Second-by-Second Beats */}
                  <div className="max-h-[420px] space-y-2.5 overflow-y-auto pr-1">
                    {timeline.map((beat, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg border-2 border-zinc-900 bg-[#FFFDF7] p-3 font-mono text-xs"
                      >
                        <div className="mb-2.5 flex items-center justify-between">
                          <span className="inline-block rounded border border-zinc-900 bg-amber-300 px-2 py-0.5 text-[11px] font-bold text-zinc-950">
                            {beat.range}
                          </span>
                          <span className="text-[10px] font-bold uppercase text-zinc-500">Beat {idx + 1}</span>
                        </div>

                        <div className="space-y-2">
                          <div className="flex items-start gap-2">
                            <span className="mt-0.5 w-16 shrink-0 rounded border border-zinc-900 bg-amber-100 px-1.5 py-0.5 text-center text-[10px] font-bold uppercase text-zinc-950">
                              Scene
                            </span>
                            <span className="text-zinc-800">{beat.scene}</span>
                          </div>

                          <div className="flex items-start gap-2">
                            <span className="mt-0.5 w-16 shrink-0 rounded border border-zinc-900 bg-emerald-200 px-1.5 py-0.5 text-center text-[10px] font-bold uppercase text-zinc-950">
                              Voice
                            </span>
                            <span className="text-zinc-800">
                              {voice === 'none'
                                ? 'Background synth only (Voice OFF)'
                                : `${voice.replace('en-US-', '').replace('en-IN-', '')} · ${beat.audio}`}
                            </span>
                          </div>

                          <div className="flex items-start gap-2">
                            <span className="mt-0.5 w-16 shrink-0 rounded border border-zinc-900 bg-sky-200 px-1.5 py-0.5 text-center text-[10px] font-bold uppercase text-zinc-950">
                              Caption
                            </span>
                            <span
                              className={`rounded px-2 py-0.5 ${showCaptions
                                ? 'border border-zinc-900 bg-zinc-950 font-bold text-amber-300'
                                : 'text-zinc-500 line-through'
                                }`}
                            >
                              {beat.caption}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {(hasClickedGenerate || generationMode === 'style') && (
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => setShowSpecEditor((v) => !v)}
                className={`${BRUTAL_BTN} w-full bg-[#FFFDF7] px-4 py-2 font-mono text-xs text-zinc-950 hover:bg-amber-100`}
              >
                {showSpecEditor ? 'Hide Storyboard & Scene Editor' : 'Open Storyboard & Scene Editor'}
              </button>
              {showSpecEditor && (
                <SpecEditor
                  skill={getSkill(activeSkillId) || CUSTOM_SKILL_META}
                  spec={spec}
                  onChange={(nextSpec) => setSpec(nextSpec)}
                  freeformSpec={generationMode === 'freeform' ? freeformSpec : null}
                  onFreeformChange={(nextFf) => {
                    setFreeformSpec(nextFf);
                    setSpec(nextFf as unknown as Record<string, unknown>);
                    setTimeline(nextFf.timeline);
                    setCustomHtml(compileFreeformHtml(nextFf));
                    setAspectRatio(nextFf.aspectRatio);
                    setResolution(nextFf.resolution);
                  }}
                  onRegenerateStoryboard={() => generateFromPrompt(prompt, 'custom')}
                  onRegenerateScene={(idx) => {
                    if (!freeformSpec) return;
                    const sc = freeformSpec.scenes[idx];
                    if (!sc) return;
                    const refreshed = {
                      ...sc,
                      camera: (['zoom-in', 'zoom-out', 'pan-left', 'pan-right'] as const)[
                        (idx + 1) % 4
                      ],
                      transition: (['fade', 'wipe', 'zoom', 'slide'] as const)[(idx + 1) % 4],
                    };
                    const nextScenes = freeformSpec.scenes.map((s, i) => (i === idx ? refreshed : s));
                    const nextFf: FreeformVideoSpec = { ...freeformSpec, scenes: nextScenes };
                    setFreeformSpec(nextFf);
                    setSpec(nextFf as unknown as Record<string, unknown>);
                    setCustomHtml(compileFreeformHtml(nextFf));
                  }}
                  onApplyPreview={() => {
                    const htmlToUse =
                      generationMode === 'freeform' && freeformSpec
                        ? compileFreeformHtml(freeformSpec)
                        : customHtml;
                    if (htmlToUse !== customHtml) setCustomHtml(htmlToUse);
                    refreshPreview(activeSkillId, spec, htmlToUse);
                  }}
                  busy={isBusy}
                />
              )}
            </div>
          )}

        </section>

        {/* Right Column: Actions + 9:16 Stage + Logs + History */}
        <section className="space-y-6 lg:col-span-5">
          {/* Single Generate Button */}
          <div>
            <button
              type="button"
              onClick={handleRenderMp4}
              disabled={isBusy || !prompt.trim()}
              className={`${BRUTAL_BTN} w-full bg-emerald-400 px-5 py-3 text-sm text-zinc-950 hover:bg-emerald-300`}
            >
              {isVideoGenerating ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Film className="h-4 w-4" />
              )}
              {isVideoGenerating ? 'Generating...' : 'Generate Video'}
            </button>
          </div>

          <div className={BRUTAL_CARD}>
            {/* Stage Tabs */}
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex rounded-lg border-2 border-zinc-900 bg-[#FFFDF7] p-1">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => setStageTab('preview')}
                  className={`rounded-md px-3 py-1.5 font-mono text-xs font-bold transition disabled:pointer-events-none disabled:opacity-40 ${stageTab === 'preview' ? 'bg-amber-300 text-zinc-950' : 'text-zinc-600 hover:text-zinc-950'
                    }`}
                >
                  Preview
                </button>
                <button
                  type="button"
                  onClick={() => setStageTab('video')}
                  disabled={isBusy || !activeJob?.videoUrl}
                  className={`rounded-md px-3 py-1.5 font-mono text-xs font-bold transition disabled:pointer-events-none disabled:opacity-40 ${stageTab === 'video' ? 'bg-amber-300 text-zinc-950' : 'text-zinc-600 hover:text-zinc-950'
                    }`}
                >
                  MP4 Video
                </button>
                <button
                  type="button"
                  onClick={() => setStageTab('sheet')}
                  disabled={isBusy || !activeJob?.sheetUrl}
                  className={`rounded-md px-3 py-1.5 font-mono text-xs font-bold transition disabled:pointer-events-none disabled:opacity-40 ${stageTab === 'sheet' ? 'bg-amber-300 text-zinc-950' : 'text-zinc-600 hover:text-zinc-950'
                    }`}
                >
                  Sheet
                </button>
              </div>

              {stageTab === 'preview' && previewHtml && (
                <div className="flex items-center gap-1.5">
                  {previewAudioUrl && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => {
                        const next = !muted;
                        setMuted(next);
                        if (audioRef.current) audioRef.current.muted = next;
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border-2 border-zinc-900 bg-white px-2.5 py-1 font-mono text-xs font-bold text-zinc-900 hover:bg-amber-100 disabled:pointer-events-none disabled:opacity-50"
                    >
                      {muted ? <VolumeX className="h-3 w-3" /> : <Volume2 className="h-3 w-3" />}
                      {muted ? 'Muted' : 'Sound'}
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => {
                      iframeRef.current?.contentWindow?.postMessage('play', '*');
                      if (audioRef.current) {
                        audioRef.current.currentTime = 0;
                        audioRef.current.play().catch(() => { });
                      }
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border-2 border-zinc-900 bg-amber-300 px-2.5 py-1 font-mono text-xs font-bold text-zinc-950 hover:bg-amber-200 disabled:pointer-events-none disabled:opacity-50"
                  >
                    <Play className="h-3 w-3" /> Play
                  </button>
                </div>
              )}

              {stageTab === 'video' && activeJob?.videoUrl && (
                <a
                  href={activeJob.videoUrl}
                  download={`${activeJob.skillId}-${activeJob.id}.mp4`}
                  className={`${BRUTAL_BTN} bg-emerald-400 px-3 py-1 text-xs text-zinc-950 hover:bg-emerald-300`}
                >
                  <Download className="h-3 w-3" /> Download MP4
                </a>
              )}
            </div>

            {/* Dynamic Aspect Ratio Stage (9:16, 16:9, 1:1) */}
            <div className="flex justify-center">
              {stageTab === 'preview' && (() => {
                const activeAspect =
                  generationMode === 'freeform' ? aspectRatio : '9:16';
                const dims = getDimensionsForAspect(activeAspect, resolution);
                const boxCls =
                  activeAspect === '16:9'
                    ? 'h-[198px] w-[352px] sm:h-[252px] sm:w-[448px]'
                    : activeAspect === '1:1'
                      ? 'h-[280px] w-[280px] sm:h-[340px] sm:w-[340px]'
                      : 'h-[480px] w-[270px] sm:h-[576px] sm:w-[324px]';
                const scaleVal =
                  activeAspect === '16:9'
                    ? resolution === '1080p'
                      ? 448 / 1920
                      : 448 / 1280
                    : activeAspect === '1:1'
                      ? resolution === '1080p'
                        ? 340 / 1080
                        : 340 / 720
                      : resolution === '1080p'
                        ? 324 / 1080
                        : 324 / 720;
                return (
                <div className={`relative overflow-hidden rounded-xl border-2 border-zinc-900 bg-black shadow-[4px_4px_0px_0px_#18181B] ${boxCls}`}>
                  {previewAudioUrl && (
                    <audio
                      ref={audioRef}
                      key={`${previewAudioUrl}-${previewKey}`}
                      src={previewAudioUrl}
                      muted={muted}
                    />
                  )}
                  {previewHtml && !previewLoading ? (
                    <iframe
                      ref={iframeRef}
                      key={previewKey}
                      srcDoc={previewHtml}
                      title="Live Animation Preview"
                      className="origin-top-left border-0"
                      style={{
                        width: `${dims.width}px`,
                        height: `${dims.height}px`,
                        transform: `scale(${scaleVal})`,
                      }}
                    />
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center gap-3 bg-[#FFFDF7] p-6 text-center">
                      {previewLoading ? (
                        <Loader2 className="h-7 w-7 animate-spin text-amber-500" />
                      ) : (
                        <Sparkles className="h-7 w-7 text-amber-500" />
                      )}
                      <p className="font-mono text-xs font-bold text-zinc-900">
                        {previewLoading
                          ? 'Building Live Preview...'
                          : hasClickedGenerate && timeline.length > 0
                            ? 'Scene & Breakdown ready! Click Generate to build video.'
                            : 'Enter a prompt & click Generate Scene'}
                      </p>
                    </div>
                  )}
                </div>
                );
              })()}

              {stageTab === 'video' && activeJob?.videoUrl && (
                <div className="relative h-[480px] w-[270px] overflow-hidden rounded-xl border-2 border-zinc-900 bg-black shadow-[4px_4px_0px_0px_#18181B] sm:h-[576px] sm:w-[324px]">
                  <video
                    key={activeJob.videoUrl}
                    src={activeJob.videoUrl}
                    controls
                    className="h-full w-full object-contain"
                  />
                </div>
              )}

              {stageTab === 'sheet' && activeJob?.sheetUrl && (
                <div className="w-full overflow-hidden rounded-xl border-2 border-zinc-900 bg-black p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={activeJob.sheetUrl} alt="Contact sheet" className="w-full rounded" />
                  <p className="mt-2 text-center font-mono text-[11px] text-zinc-300">
                    Red frame marks Instagram Reels safe area
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Render Logs */}
          {activeJob && (
            <div className={BRUTAL_CARD}>
              <div className="mb-2 flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-zinc-900">
                  Render Job: {activeJob.skillId}
                </span>
                <div className="flex items-center gap-2">
                  {activeJob.status === 'error' && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleRenderMp4()}
                      className="rounded border-2 border-zinc-900 bg-amber-300 px-2 py-0.5 font-mono text-[10px] font-bold text-zinc-950 hover:bg-amber-200"
                    >
                      Retry
                    </button>
                  )}
                  <span
                    className={`rounded-md border border-zinc-900 px-2 py-0.5 font-mono text-[11px] font-bold uppercase ${activeJob.status === 'done'
                      ? 'bg-emerald-300 text-zinc-950'
                      : activeJob.status === 'error'
                        ? 'bg-rose-300 text-zinc-950'
                        : 'bg-amber-300 text-zinc-950'
                      }`}
                  >
                    {activeJob.status}
                  </span>
                </div>
              </div>
              <pre className="max-h-36 overflow-y-auto rounded-lg border-2 border-zinc-900 bg-zinc-950 p-2.5 font-mono text-[11px] text-amber-200">
                {activeJob.logs}
              </pre>
            </div>
          )}

          {/* Recent Renders */}
          {recentJobs.length > 0 && (
            <div className={BRUTAL_CARD}>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-zinc-600">
                  Recent Renders
                </h3>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={handleClearJobs}
                  className="inline-flex items-center gap-1 rounded-md border-2 border-zinc-900 bg-rose-100 px-2 py-1 font-mono text-[11px] font-bold text-zinc-950 transition hover:bg-rose-200 disabled:pointer-events-none disabled:opacity-50"
                >
                  <Trash2 className="h-3 w-3" /> Clear
                </button>
              </div>
              <div className="space-y-2">
                {recentJobs.slice(0, 6).map((j) => (
                  <button
                    key={j.id}
                    type="button"
                    disabled={isBusy}
                    onClick={() => {
                      setActiveJob(j);
                      setActiveSkillId(j.skillId);
                      setSpec(j.spec);
                      if (j.videoUrl) setStageTab('video');
                    }}
                    className="flex w-full items-center justify-between rounded-lg border-2 border-zinc-900 bg-[#FFFDF7] px-3 py-2 text-left text-xs transition hover:bg-amber-100 disabled:pointer-events-none disabled:opacity-50"
                  >
                    <div className="min-w-0 pr-2">
                      <span className="font-mono font-bold text-zinc-950">{j.skillId}</span>
                      <p className="truncate text-[11px] text-zinc-600">{j.prompt || 'Custom spec'}</p>
                    </div>
                    <span
                      className={`shrink-0 rounded border border-zinc-900 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${j.status === 'done'
                        ? 'bg-emerald-300 text-zinc-950'
                        : j.status === 'error'
                          ? 'bg-rose-300 text-zinc-950'
                          : 'bg-amber-300 text-zinc-950'
                        }`}
                    >
                      {j.status}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      </main>

      {/* AI API Keys Modal */}
      {showKeyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-xl border-2 border-zinc-900 bg-[#FFFDF7] p-6 shadow-[6px_6px_0px_0px_#18181B]">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-zinc-950">AI API Keys (Optional)</h3>
              <button
                type="button"
                onClick={() => setShowKeyModal(false)}
                className="rounded-md border border-zinc-900 bg-white p-1 text-zinc-900 hover:bg-amber-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mb-4 text-xs text-zinc-600">
              Add your Gemini or NVIDIA NIM API key (stored in httpOnly cookies) so AI writes a custom HTML5 + GSAP animated scene for every prompt.
            </p>

            {/* Gemini API Key */}
            <div className="mb-4 rounded-xl border-2 border-zinc-900 bg-white p-3.5">
              <div className="mb-2 flex items-center justify-between">
                <span className="font-mono text-xs font-extrabold text-zinc-950">Gemini API Key</span>
                {hasGeminiKey && maskedGeminiKey && (
                  <span className="rounded border border-zinc-900 bg-emerald-100 px-2 py-0.5 font-mono text-[10px] font-bold text-zinc-950">
                    {maskedGeminiKey}
                  </span>
                )}
              </div>
              <input
                type="password"
                defaultValue=""
                id="gemini-key-input"
                placeholder={hasGeminiKey ? maskedGeminiKey || 'Saved in cookie' : 'AIza...'}
                className="mb-2.5 w-full rounded-lg border-2 border-zinc-900 bg-[#FFFDF7] px-3 py-1.5 font-mono text-xs text-zinc-950 focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => saveApiKey('gemini', '')}
                  className={`${BRUTAL_BTN} bg-white px-2.5 py-1 text-[11px] text-zinc-900 hover:bg-zinc-100`}
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const el = document.getElementById('gemini-key-input') as HTMLInputElement | null;
                    saveApiKey('gemini', el?.value || '');
                  }}
                  className={`${BRUTAL_BTN} bg-amber-400 px-3 py-1 text-[11px] text-zinc-950 hover:bg-amber-300`}
                >
                  Save Gemini
                </button>
              </div>
            </div>

            {/* NVIDIA API Key */}
            <div className="mb-4 rounded-xl border-2 border-zinc-900 bg-white p-3.5">
              <div className="mb-2 flex items-center justify-between">
                <span className="font-mono text-xs font-extrabold text-zinc-950">NVIDIA API Key</span>
                {hasNvidiaKey && maskedNvidiaKey && (
                  <span className="rounded border border-zinc-900 bg-lime-200 px-2 py-0.5 font-mono text-[10px] font-bold text-zinc-950">
                    {maskedNvidiaKey}
                  </span>
                )}
              </div>
              <input
                type="password"
                defaultValue=""
                id="nvidia-key-input"
                placeholder={hasNvidiaKey ? maskedNvidiaKey || 'Saved in cookie' : 'nvapi-...'}
                className="mb-2.5 w-full rounded-lg border-2 border-zinc-900 bg-[#FFFDF7] px-3 py-1.5 font-mono text-xs text-zinc-950 focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => saveApiKey('nvidia', '')}
                  className={`${BRUTAL_BTN} bg-white px-2.5 py-1 text-[11px] text-zinc-900 hover:bg-zinc-100`}
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const el = document.getElementById('nvidia-key-input') as HTMLInputElement | null;
                    saveApiKey('nvidia', el?.value || '');
                  }}
                  className={`${BRUTAL_BTN} bg-lime-300 px-3 py-1 text-[11px] text-zinc-950 hover:bg-lime-200`}
                >
                  Save NVIDIA
                </button>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setShowKeyModal(false)}
                className={`${BRUTAL_BTN} bg-zinc-900 px-4 py-1.5 text-xs text-white hover:bg-zinc-800`}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
      {/* GitHub Star Support Popup (English & Hindi) */}
      <GitHubStarPopup />

      {/* Footer */}
      <footer className="mt-auto border-t-2 border-zinc-900 bg-[#FFFDF7]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 font-mono text-xs font-bold text-zinc-800 sm:px-6">
          <div className="flex flex-wrap items-center gap-5">
            <Link href="/" className="inline-flex items-center gap-1.5 transition hover:text-amber-600">
              <Film className="h-4 w-4" />
              <span>Studio</span>
            </Link>
            <Link href="/overlay" className="inline-flex items-center gap-1.5 transition hover:text-amber-600">
              <Sparkles className="h-4 w-4" />
              <span>OBS Overlay</span>
            </Link>
            <a
              href="https://github.com/paswans05/AnimationVideo"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 transition hover:text-amber-600"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
                <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.69-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.05 11.05 0 0 1 5.8 0c2.21-1.49 3.18-1.18 3.18-1.18.63 1.59.23 2.76.11 3.05.74.8 1.19 1.83 1.19 3.09 0 4.42-2.69 5.39-5.26 5.68.41.36.78 1.06.78 2.14 0 1.54-.01 2.79-.01 3.17 0 .31.21.67.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
              </svg>
              <span>GitHub</span>
            </a>
            <a
              href="https://github.com/paswans05/AnimationVideo/blob/main/CHANGELOG.md"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 transition hover:text-amber-600"
            >
              <Clock className="h-4 w-4" />
              <span>Changelog</span>
            </a>
          </div>
          <span className="text-[11px] font-medium text-zinc-600">
            © 2026 AnimationVideo · MIT License (Sanjay Paswan)
          </span>
        </div>
      </footer>
    </div>
  );
}
