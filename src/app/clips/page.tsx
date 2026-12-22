'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Clapperboard,
  Clock,
  Download,
  Film,
  ImagePlus,
  KeyRound,
  Loader2,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { BrutalSelect } from '@/components/BrutalSelect';
import type { RenderJob } from '@/lib/jobs';

type ClipTaskType = 'simple' | 'creative' | 'manuscript' | 'poetry' | 'anchor';
type AspectRatio = '16:9' | '9:16' | '1:1';
type AgnesDomain = 'com' | 'cn' | 'cn_bak';

const BRUTAL_CARD =
  'rounded-xl border-2 border-zinc-900 bg-white p-3.5 sm:p-5 shadow-[4px_4px_0px_0px_#18181B] sm:shadow-[5px_5px_0px_0px_#18181B]';
const BRUTAL_BTN =
  'inline-flex items-center justify-center gap-2 rounded-lg border-2 border-zinc-900 font-semibold transition-all shadow-[3px_3px_0px_0px_#18181B] hover:-translate-x-[1px] hover:-translate-y-[1px] hover:shadow-[4px_4px_0px_0px_#18181B] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:opacity-50 disabled:pointer-events-none';

const TASK_TYPES: Array<{ id: ClipTaskType; label: string; desc: string }> = [
  { id: 'simple', label: 'Single-Shot Clip', desc: '4–12s 720p text/image-to-video clip' },
  { id: 'creative', label: 'Multi-Shot Story', desc: 'AI splits idea into multi-shot narrated story' },
  { id: 'manuscript', label: 'Manuscript Video', desc: 'Paste script or article -> narrated visual shots' },
  { id: 'poetry', label: 'Poetry Video', desc: 'Verse-by-verse poetic visuals & voiceover' },
  { id: 'anchor', label: 'Digital Anchor', desc: 'Presenter-style narrated broadcast clip' },
];

export default function ClipsPage() {
  const [taskType, setTaskType] = useState<ClipTaskType>('simple');
  const [prompt, setPrompt] = useState('');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('16:9');
  const [shotDuration, setShotDuration] = useState<number>(5);
  const [shotCount, setShotCount] = useState<number>(3);
  const [model, setModel] = useState<string>('agnes-video-2.5-flash');
  const [voice, setVoice] = useState<string>('en-US-GuyNeural');
  const [captionsEnabled, setCaptionsEnabled] = useState<boolean>(true);
  const [musicEnabled, setMusicEnabled] = useState<boolean>(true);
  const [referenceImage, setReferenceImage] = useState<string>('');
  const [refImageName, setRefImageName] = useState<string>('');

  const [hasAgnesKey, setHasAgnesKey] = useState(false);
  const [maskedAgnesKey, setMaskedAgnesKey] = useState('');
  const [agnesDomain, setAgnesDomain] = useState<AgnesDomain>('com');
  const [showKeyModal, setShowKeyModal] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeJob, setActiveJob] = useState<RenderJob | null>(null);
  const [recentJobs, setRecentJobs] = useState<RenderJob[]>([]);
  const [stageTab, setStageTab] = useState<'video' | 'sheet'>('video');
  const [githubStars, setGithubStars] = useState<number | null>(null);

  const pollRef = useRef<NodeJS.Timeout | null>(null);

  const isBusy = submitting || activeJob?.status === 'running';

  const fetchClipsJobs = async () => {
    try {
      const res = await fetch('/api/jobs');
      if (res.ok) {
        const data = await res.json();
        const all = (data.jobs || []) as RenderJob[];
        setRecentJobs(all.filter((j) => j.skillId.startsWith('clips-')));
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    fetch('/api/jobs')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          const all = (d.jobs || []) as RenderJob[];
          setRecentJobs(all.filter((j) => j.skillId.startsWith('clips-')));
        }
      })
      .catch(() => {});
    fetch('/api/key')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setHasAgnesKey(Boolean(d.hasAgnesKey));
          setMaskedAgnesKey(typeof d.maskedAgnesKey === 'string' ? d.maskedAgnesKey : '');
          if (d.agnesDomain === 'cn' || d.agnesDomain === 'cn_bak' || d.agnesDomain === 'com') {
            setAgnesDomain(d.agnesDomain);
          }
        }
      })
      .catch(() => {});
    fetch('https://api.github.com/repos/paswans05/AnimationVideo')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && typeof d.stargazers_count === 'number') setGithubStars(d.stargazers_count);
      })
      .catch(() => {});
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  const startPolling = (jobId: string) => {
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = setInterval(async () => {
      try {
        const res = await fetch(`/api/jobs/${jobId}`);
        if (!res.ok) return;
        const data = await res.json();
        const job = data.job as RenderJob;
        setActiveJob(job);
        if (job.status === 'done' || job.status === 'error') {
          if (pollRef.current) clearInterval(pollRef.current);
          fetchClipsJobs();
          if (job.videoUrl) setStageTab('video');
        }
      } catch {
        // ignore
      }
    }, 1500);
  };

  const saveAgnesKey = async (apiKey: string) => {
    try {
      const res = await fetch('/api/key', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider: 'agnes', apiKey, domain: agnesDomain }),
      });
      if (res.ok) {
        const data = await res.json();
        setHasAgnesKey(Boolean(data.hasKey));
        setMaskedAgnesKey(typeof data.maskedKey === 'string' ? data.maskedKey : '');
      }
    } catch {
      // ignore
    }
    setShowKeyModal(false);
  };

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setRefImageName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setReferenceImage(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleGenerateClip = async () => {
    if (!prompt.trim()) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/clips', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          taskType,
          prompt,
          aspectRatio,
          shotDuration,
          shotCount: taskType === 'simple' ? 1 : shotCount,
          model,
          voice,
          voiceoverEnabled: voice !== 'none',
          backgroundMusicEnabled: musicEnabled,
          captionsEnabled,
          referenceImage: referenceImage || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Failed to start clip generation');
        return;
      }
      setActiveJob(data.job);
      startPolling(data.job.id);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to start clip generation');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClearClips = async () => {
    try {
      const res = await fetch('/api/jobs', { method: 'DELETE' });
      if (res.ok) {
        setRecentJobs([]);
        if (activeJob && activeJob.status !== 'running') {
          setActiveJob(null);
        }
      }
    } catch {
      // ignore
    }
  };

  const activeAspect = (activeJob?.spec?.aspectRatio as AspectRatio | undefined) || aspectRatio;
  const videoBoxCls =
    activeAspect === '16:9'
      ? 'h-[198px] w-[352px] sm:h-[252px] sm:w-[448px]'
      : activeAspect === '1:1'
        ? 'h-[280px] w-[280px] sm:h-[340px] sm:w-[340px]'
        : 'h-[480px] w-[270px] sm:h-[576px] sm:w-[324px]';

  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-[#FFFDF7] text-zinc-950">
      {/* Fixed Header */}
      <header className="fixed inset-x-0 top-0 z-40 border-b-2 border-zinc-900 bg-[#FFFDF7]/95 backdrop-blur">
        <div className="relative mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2.5 px-3 py-2.5 sm:gap-3 sm:px-6 sm:py-3">
          <div className="flex items-center">
            <Link
              href="/"
              className="inline-flex items-center text-xl font-extrabold tracking-tight text-zinc-950 sm:text-2xl"
            >
              <span>
                Animation<span className="text-amber-500">Video</span>
              </span>
            </Link>
          </div>

          <nav className="order-3 flex w-full items-center justify-center gap-2 md:order-2 md:w-auto lg:absolute lg:left-1/2 lg:-translate-x-1/2">
            <Link
              href="/"
              className="inline-flex h-8 flex-1 items-center justify-center whitespace-nowrap rounded-lg border-2 border-zinc-900 bg-white px-3 font-mono text-xs font-bold uppercase text-zinc-950 shadow-[2px_2px_0px_0px_#18181B] transition hover:bg-amber-100 sm:h-9 sm:flex-none sm:px-3.5"
            >
              Studio
            </Link>
            <Link
              href="/clips"
              className="inline-flex h-8 flex-1 items-center justify-center whitespace-nowrap rounded-lg border-2 border-zinc-900 bg-amber-300 px-3 font-mono text-xs font-bold uppercase text-zinc-950 shadow-[2px_2px_0px_0px_#18181B] sm:h-9 sm:flex-none sm:px-3.5"
            >
              Clips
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
              <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 fill-current" aria-hidden="true">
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

            <button
              type="button"
              disabled={isBusy}
              onClick={() => setShowKeyModal(true)}
              className="inline-flex h-8 items-center justify-center gap-1 whitespace-nowrap rounded-lg border-2 border-zinc-900 bg-white px-2 font-mono text-[11px] font-bold text-zinc-950 shadow-[2px_2px_0px_0px_#18181B] transition hover:bg-amber-100 disabled:pointer-events-none disabled:opacity-50 sm:h-9 sm:gap-1.5 sm:px-3 sm:text-xs"
            >
              <KeyRound className="h-3.5 w-3.5 shrink-0 text-amber-600" />
              <span>{hasAgnesKey ? 'Agnes Key Set' : 'Set Agnes Key'}</span>
            </button>
          </div>
        </div>
      </header>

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
              className="rounded border border-zinc-900 bg-white p-0.5 text-zinc-900 hover:bg-rose-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      <main className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-6 px-3 pb-10 pt-28 sm:px-6 sm:pt-32 md:pt-24 lg:grid-cols-12">
        {/* Left Column: Agnes Video Generator Controls */}
        <section className="space-y-5 lg:col-span-7">
          <div className={BRUTAL_CARD}>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Clapperboard className="h-4 w-4 text-amber-600" />
                <h1 className="text-sm font-extrabold text-zinc-950">
                  AI Video Clips (Agnes Video Engine)
                </h1>
              </div>
              <span className="rounded-md border border-zinc-900 bg-amber-100 px-2 py-0.5 font-mono text-[10px] font-bold text-zinc-900">
                {hasAgnesKey ? 'Agnes Cloud 720p' : 'Local Clip Engine'}
              </span>
            </div>

            {/* 5 Task Types matching lcy362/agnes-video-generator */}
            <div className="mb-3 flex flex-wrap gap-1.5">
              {TASK_TYPES.map((t) => {
                const active = taskType === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    disabled={isBusy}
                    onClick={() => setTaskType(t.id)}
                    className={`rounded-md border-2 border-zinc-900 px-2.5 py-1 font-mono text-[11px] font-bold transition ${
                      active
                        ? 'bg-amber-300 text-zinc-950 shadow-[2px_2px_0px_0px_#18181B]'
                        : 'bg-[#FFFDF7] text-zinc-800 hover:bg-amber-100'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
            <p className="mb-3 font-mono text-[11px] text-zinc-600">
              {TASK_TYPES.find((t) => t.id === taskType)?.desc}
            </p>

            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              rows={4}
              placeholder={
                taskType === 'manuscript'
                  ? 'Paste your script or story lines (each sentence becomes a narrated shot)...'
                  : taskType === 'poetry'
                    ? 'Enter your poem verses (one verse per line)...'
                    : 'Describe your video clip or multi-shot story...'
              }
              className="w-full rounded-lg border-2 border-zinc-900 bg-[#FFFDF7] p-3.5 font-mono text-sm text-zinc-950 placeholder:text-zinc-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400"
            />

            {/* Optional Reference Image (Image-to-Video) */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border-2 border-zinc-900 bg-amber-50 px-3 py-2">
              <div className="flex items-center gap-2 font-mono text-xs font-bold text-zinc-900">
                <ImagePlus className="h-4 w-4 text-amber-600" />
                <span>Reference Image (Image-to-Video):</span>
                {refImageName && (
                  <span className="rounded border border-zinc-900 bg-white px-1.5 py-0.5 text-[10px]">
                    {refImageName}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                {referenceImage && (
                  <button
                    type="button"
                    onClick={() => {
                      setReferenceImage('');
                      setRefImageName('');
                    }}
                    className="rounded border border-zinc-900 bg-rose-100 px-2 py-1 font-mono text-[10px] font-bold text-zinc-950 hover:bg-rose-200"
                  >
                    Remove
                  </button>
                )}
                <label className="cursor-pointer rounded-md border-2 border-zinc-900 bg-white px-2.5 py-1 font-mono text-[11px] font-bold text-zinc-950 hover:bg-amber-100">
                  Upload Image
                  <input type="file" accept="image/*" onChange={handleImagePick} className="hidden" />
                </label>
              </div>
            </div>

            {/* Clip Controls */}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <BrutalSelect
                ariaLabel="Agnes Model"
                prefix="Model:"
                disabled={isBusy}
                value={model}
                onChange={setModel}
                menuClassName="w-56"
                options={[
                  { value: 'agnes-video-2.5-flash', label: 'Agnes 2.5 Flash', badge: 'Free' },
                  { value: 'agnes-video-3.0-preview', label: 'Agnes 3.0 Preview', badge: 'Beta' },
                ]}
              />

              <BrutalSelect
                ariaLabel="Aspect Ratio"
                prefix="Ratio:"
                disabled={isBusy}
                value={aspectRatio}
                onChange={(v) => setAspectRatio(v as AspectRatio)}
                menuClassName="w-40"
                options={[
                  { value: '16:9', label: '16:9', badge: 'Wide' },
                  { value: '9:16', label: '9:16', badge: 'Reels' },
                  { value: '1:1', label: '1:1', badge: 'Square' },
                ]}
              />

              <BrutalSelect
                ariaLabel="Shot Duration"
                prefix="Clip:"
                disabled={isBusy}
                value={String(shotDuration)}
                onChange={(v) => setShotDuration(Number(v))}
                menuClassName="w-36"
                options={[
                  { value: '4', label: '4s' },
                  { value: '5', label: '5s', badge: 'Fast' },
                  { value: '8', label: '8s' },
                  { value: '12', label: '12s' },
                ]}
              />

              {taskType !== 'simple' && (
                <BrutalSelect
                  ariaLabel="Shot Count"
                  prefix="Shots:"
                  disabled={isBusy}
                  value={String(shotCount)}
                  onChange={(v) => setShotCount(Number(v))}
                  menuClassName="w-32"
                  options={[
                    { value: '2', label: '2 shots' },
                    { value: '3', label: '3 shots' },
                    { value: '4', label: '4 shots' },
                    { value: '5', label: '5 shots' },
                    { value: '6', label: '6 shots' },
                  ]}
                />
              )}

              <BrutalSelect
                ariaLabel="Voiceover"
                prefix="Voice:"
                disabled={isBusy}
                value={voice}
                onChange={setVoice}
                menuClassName="w-44"
                options={[
                  { value: 'en-US-GuyNeural', label: 'Guy (US)' },
                  { value: 'en-US-JennyNeural', label: 'Jenny (US)' },
                  { value: 'en-IN-PrabhatNeural', label: 'Prabhat (IN)' },
                  { value: 'en-IN-NeerjaNeural', label: 'Neerja (IN)' },
                  { value: 'none', label: 'No Voice' },
                ]}
              />

              <button
                type="button"
                disabled={isBusy}
                onClick={() => setCaptionsEnabled((v) => !v)}
                className={`h-10 rounded-lg border-2 border-zinc-900 px-2.5 font-mono text-[11px] font-bold shadow-[3px_3px_0px_0px_#18181B] transition ${
                  captionsEnabled ? 'bg-emerald-200 text-zinc-950' : 'bg-white text-zinc-600'
                }`}
              >
                Captions: {captionsEnabled ? 'ON' : 'OFF'}
              </button>

              <button
                type="button"
                disabled={isBusy}
                onClick={() => setMusicEnabled((v) => !v)}
                className={`h-10 rounded-lg border-2 border-zinc-900 px-2.5 font-mono text-[11px] font-bold shadow-[3px_3px_0px_0px_#18181B] transition ${
                  musicEnabled ? 'bg-amber-200 text-zinc-950' : 'bg-white text-zinc-600'
                }`}
              >
                Music: {musicEnabled ? 'ON' : 'OFF'}
              </button>
            </div>
          </div>
        </section>

        {/* Right Column: Generate Button + Video Stage + Logs + Recent Clips */}
        <section className="space-y-6 lg:col-span-5">
          <button
            type="button"
            onClick={handleGenerateClip}
            disabled={isBusy || !prompt.trim()}
            className={`${BRUTAL_BTN} w-full bg-emerald-400 px-5 py-3 text-sm text-zinc-950 hover:bg-emerald-300`}
          >
            {isBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Film className="h-4 w-4" />}
            {isBusy ? 'Generating Clip...' : 'Generate Clip'}
          </button>

          <div className={BRUTAL_CARD}>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex rounded-lg border-2 border-zinc-900 bg-[#FFFDF7] p-1">
                <button
                  type="button"
                  disabled={!activeJob?.videoUrl}
                  onClick={() => setStageTab('video')}
                  className={`rounded-md px-3 py-1.5 font-mono text-xs font-bold transition disabled:pointer-events-none disabled:opacity-40 ${
                    stageTab === 'video' ? 'bg-amber-300 text-zinc-950' : 'text-zinc-600 hover:text-zinc-950'
                  }`}
                >
                  MP4 Video
                </button>
                <button
                  type="button"
                  disabled={!activeJob?.sheetUrl}
                  onClick={() => setStageTab('sheet')}
                  className={`rounded-md px-3 py-1.5 font-mono text-xs font-bold transition disabled:pointer-events-none disabled:opacity-40 ${
                    stageTab === 'sheet' ? 'bg-amber-300 text-zinc-950' : 'text-zinc-600 hover:text-zinc-950'
                  }`}
                >
                  Sheet
                </button>
              </div>

              {activeJob?.videoUrl && (
                <a
                  href={activeJob.videoUrl}
                  download={`${activeJob.skillId}-${activeJob.id}.mp4`}
                  className={`${BRUTAL_BTN} bg-emerald-400 px-3 py-1 text-xs text-zinc-950 hover:bg-emerald-300`}
                >
                  <Download className="h-3 w-3" /> Download MP4
                </a>
              )}
            </div>

            <div className="flex justify-center">
              {stageTab === 'video' && activeJob?.videoUrl ? (
                <div
                  className={`relative overflow-hidden rounded-xl border-2 border-zinc-900 bg-black shadow-[4px_4px_0px_0px_#18181B] ${videoBoxCls}`}
                >
                  <video
                    key={activeJob.videoUrl}
                    src={activeJob.videoUrl}
                    controls
                    className="h-full w-full object-contain"
                  />
                </div>
              ) : stageTab === 'sheet' && activeJob?.sheetUrl ? (
                <div className="w-full overflow-hidden rounded-xl border-2 border-zinc-900 bg-black p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={activeJob.sheetUrl} alt="Clip contact sheet" className="w-full rounded" />
                </div>
              ) : (
                <div
                  className={`flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-zinc-900 bg-[#FFFDF7] p-6 text-center shadow-[4px_4px_0px_0px_#18181B] ${videoBoxCls}`}
                >
                  {isBusy ? (
                    <Loader2 className="h-7 w-7 animate-spin text-amber-500" />
                  ) : (
                    <Sparkles className="h-7 w-7 text-amber-500" />
                  )}
                  <p className="font-mono text-xs font-bold text-zinc-900">
                    {isBusy
                      ? 'Rendering clip shots & syncing audio...'
                      : 'Enter a prompt and click Generate Clip'}
                  </p>
                </div>
              )}
            </div>
          </div>

          {activeJob && (
            <div className={BRUTAL_CARD}>
              <div className="mb-2 flex items-center justify-between">
                <span className="truncate font-mono text-xs font-bold text-zinc-900">
                  Clip Job: {String(activeJob.spec?.title || activeJob.skillId)}
                </span>
                <div className="flex items-center gap-2">
                  {activeJob.status === 'error' && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={handleGenerateClip}
                      className="rounded border-2 border-zinc-900 bg-amber-300 px-2 py-0.5 font-mono text-[10px] font-bold text-zinc-950 hover:bg-amber-200"
                    >
                      Retry
                    </button>
                  )}
                  <span
                    className={`rounded-md border border-zinc-900 px-2 py-0.5 font-mono text-[11px] font-bold uppercase ${
                      activeJob.status === 'done'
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

          {recentJobs.length > 0 && (
            <div className={BRUTAL_CARD}>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-zinc-600">
                  Recent Clips
                </h3>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={handleClearClips}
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
                      if (j.videoUrl) setStageTab('video');
                    }}
                    className="flex w-full items-center justify-between rounded-lg border-2 border-zinc-900 bg-[#FFFDF7] px-3 py-2 text-left text-xs transition hover:bg-amber-100 disabled:pointer-events-none disabled:opacity-50"
                  >
                    <div className="min-w-0 pr-2">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate font-mono font-bold text-zinc-950">
                          {String(j.spec?.title || j.skillId)}
                        </span>
                        <span className="shrink-0 rounded border border-zinc-900 bg-amber-100 px-1 font-mono text-[9px] font-bold text-zinc-800">
                          {String(j.spec?.aspectRatio || '16:9')} · {Number(j.spec?.duration || 5)}s
                        </span>
                      </div>
                      <p className="truncate text-[11px] text-zinc-600">{j.prompt}</p>
                    </div>
                    <span
                      className={`shrink-0 rounded border border-zinc-900 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                        j.status === 'done'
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

      {/* Agnes API Key Modal */}
      {showKeyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-xl border-2 border-zinc-900 bg-[#FFFDF7] p-6 shadow-[6px_6px_0px_0px_#18181B]">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-zinc-950">Agnes AI API Key (Optional)</h3>
              <button
                type="button"
                onClick={() => setShowKeyModal(false)}
                className="rounded-md border border-zinc-900 bg-white p-1 text-zinc-900 hover:bg-amber-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mb-4 text-xs text-zinc-600">
              Add your free Agnes AI API key (from platform.agnes-ai.com) for 720p AI cloud video clips.
              Without a key, Clips automatically uses the built-in local motion engine.
            </p>
            <div className="mb-3">
              <label className="mb-1 block font-mono text-xs font-bold text-zinc-900">
                API Endpoint Region
              </label>
              <BrutalSelect
                ariaLabel="Agnes Domain"
                value={agnesDomain}
                onChange={(v) => setAgnesDomain(v as AgnesDomain)}
                buttonClassName="h-9 w-full px-3 text-xs"
                menuClassName="w-full"
                options={[
                  { value: 'com', label: 'apihub.agnes-ai.com (Global)' },
                  { value: 'cn', label: 'api.agnes-ai.cn (CN)' },
                  { value: 'cn_bak', label: 'apihub.agnes-ai.cn (Backup)' },
                ]}
              />
            </div>
            <div className="mb-4 rounded-xl border-2 border-zinc-900 bg-white p-3.5">
              <div className="mb-2 flex items-center justify-between">
                <span className="font-mono text-xs font-extrabold text-zinc-950">Agnes API Key</span>
                {hasAgnesKey && maskedAgnesKey && (
                  <span className="rounded border border-zinc-900 bg-emerald-100 px-2 py-0.5 font-mono text-[10px] font-bold text-zinc-950">
                    {maskedAgnesKey}
                  </span>
                )}
              </div>
              <input
                type="password"
                defaultValue=""
                id="agnes-key-input"
                placeholder={hasAgnesKey ? maskedAgnesKey || 'Saved in cookie' : 'sk-...'}
                className="mb-2.5 w-full rounded-lg border-2 border-zinc-900 bg-[#FFFDF7] px-3 py-1.5 font-mono text-xs text-zinc-950 focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => saveAgnesKey('')}
                  className={`${BRUTAL_BTN} bg-white px-2.5 py-1 text-[11px] text-zinc-900 hover:bg-zinc-100`}
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const el = document.getElementById('agnes-key-input') as HTMLInputElement | null;
                    saveAgnesKey(el?.value || '');
                  }}
                  className={`${BRUTAL_BTN} bg-amber-400 px-3 py-1 text-[11px] text-zinc-950 hover:bg-amber-300`}
                >
                  Save Agnes Key
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="mt-auto border-t-2 border-zinc-900 bg-[#FFFDF7]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 font-mono text-xs font-bold text-zinc-800 sm:px-6">
          <div className="flex flex-wrap items-center gap-5">
            <Link href="/" className="inline-flex items-center gap-1.5 transition hover:text-amber-600">
              <Film className="h-4 w-4" />
              <span>Studio</span>
            </Link>
            <Link href="/clips" className="inline-flex items-center gap-1.5 text-amber-600">
              <Clapperboard className="h-4 w-4" />
              <span>Clips</span>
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
