'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Code2,
  Download,
  Film,
  KeyRound,
  Loader2,
  Play,
  RefreshCw,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
  Wand2,
  X,
} from 'lucide-react';
import type { SkillMeta } from '@/lib/skills';
import type { RenderJob } from '@/lib/jobs';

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
  'rounded-xl border-2 border-zinc-900 bg-white p-5 shadow-[5px_5px_0px_0px_#18181B]';
const BRUTAL_BTN =
  'inline-flex items-center justify-center gap-2 rounded-lg border-2 border-zinc-900 font-semibold transition-all shadow-[3px_3px_0px_0px_#18181B] hover:-translate-x-[1px] hover:-translate-y-[1px] hover:shadow-[4px_4px_0px_0px_#18181B] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:opacity-50 disabled:pointer-events-none';

export default function StudioPage() {
  const [prompt, setPrompt] = useState(CUSTOM_SKILL_META.examplePrompt);
  const [lastGeneratedPrompt, setLastGeneratedPrompt] = useState<string>('');
  const [activeSkillId, setActiveSkillId] = useState<string>('custom');
  const [spec, setSpec] = useState<Record<string, unknown>>(() => structuredClone(CUSTOM_SKILL_META.defaults));
  const [customHtml, setCustomHtml] = useState<string | null>(null);
  const [showHtmlEditor, setShowHtmlEditor] = useState(false);

  const [apiKey, setApiKey] = useState('');
  const [showKeyModal, setShowKeyModal] = useState(false);

  const [generating, setGenerating] = useState(false);
  const [genMode, setGenMode] = useState<'gemini' | 'fallback' | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewAudioUrl, setPreviewAudioUrl] = useState<string | null>(null);
  const [audioPreset, setAudioPreset] = useState<string>('auto');
  const [muted, setMuted] = useState<boolean>(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewKey, setPreviewKey] = useState(0);

  const [stageTab, setStageTab] = useState<StageTab>('preview');
  const [activeJob, setActiveJob] = useState<RenderJob | null>(null);
  const [recentJobs, setRecentJobs] = useState<RenderJob[]>([]);

  const pollTimerRef = useRef<NodeJS.Timeout | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  useEffect(() => {
    const savedKey = localStorage.getItem('animationvideo_gemini_key') || '';
    if (savedKey) setApiKey(savedKey);
    fetchJobs();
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
    async (skillId: string, nextSpec: Record<string, unknown>, htmlOverride?: string | null, audioOverride?: string) => {
      setPreviewLoading(true);
      setErrorMsg(null);
      try {
        const res = await fetch('/api/preview', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            skillId,
            spec: { ...nextSpec, audio: audioOverride ?? audioPreset },
            customHtml: skillId === 'custom' ? htmlOverride : undefined,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setErrorMsg(data.error || 'Preview failed');
        } else {
          setPreviewUrl(data.previewUrl);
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
    [audioPreset]
  );

  const generateFromPrompt = useCallback(
    async (promptText: string, skillChoice: string, keyOverride?: string) => {
      if (!promptText.trim()) return;
      setGenerating(true);
      setErrorMsg(null);
      try {
        const res = await fetch('/api/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt: promptText,
            skillId: skillChoice,
            apiKey: (keyOverride ?? apiKey).trim() || undefined,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setErrorMsg(data.error || 'Failed to generate scene');
          return;
        }
        setActiveSkillId(data.skillId);
        setSpec(data.spec);
        setCustomHtml(data.customHtml ?? null);
        setGenMode(data.mode);
        setLastGeneratedPrompt(promptText.trim());
        if (data.warning) {
          setErrorMsg(`Gemini fallback used: ${data.warning}`);
        }
        await refreshPreview(data.skillId, data.spec, data.customHtml ?? null);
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
    [apiKey, refreshPreview]
  );

  useEffect(() => {
    const savedKey = localStorage.getItem('animationvideo_gemini_key') || '';
    generateFromPrompt(CUSTOM_SKILL_META.examplePrompt, 'custom', savedKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleRenderMp4 = async () => {
    setErrorMsg(null);
    let renderSkillId = activeSkillId;
    let renderSpec = spec;
    let renderHtml = customHtml;

    if (prompt.trim() && prompt.trim() !== lastGeneratedPrompt.trim()) {
      const generated = await generateFromPrompt(prompt, 'custom');
      if (generated) {
        renderSkillId = generated.skillId;
        renderSpec = generated.spec;
        renderHtml = generated.customHtml;
      }
    }

    try {
      const res = await fetch('/api/render', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          skillId: renderSkillId,
          prompt,
          spec: { ...renderSpec, audio: audioPreset },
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

  const saveApiKey = (val: string) => {
    setApiKey(val);
    localStorage.setItem('animationvideo_gemini_key', val);
    setShowKeyModal(false);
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
    <div className="min-h-screen bg-[#FFFDF7] text-zinc-950">
      {/* Header (Gitingest-style clean neo-brutalist bar) */}
      <header className="sticky top-0 z-20 border-b-2 border-zinc-900 bg-[#FFFDF7]/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.svg"
              alt="AnimationVideo Logo"
              className="h-10 w-10 rounded-xl border-2 border-zinc-900 shadow-[2px_2px_0px_0px_#18181B]"
            />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-extrabold tracking-tight text-zinc-950">AnimationVideo</h1>
                <span className="rounded-md border border-zinc-900 bg-amber-300 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-zinc-950">
                  Studio
                </span>
              </div>

            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {genMode && (
              <span className="hidden rounded-lg border-2 border-zinc-900 bg-amber-100 px-2.5 py-1 font-mono text-xs font-semibold text-zinc-900 sm:inline-flex">
                {genMode === 'gemini' ? 'Gemini AI' : 'Procedural Engine'}
              </span>
            )}
            <button
              type="button"
              onClick={() => setShowKeyModal(true)}
              className={`${BRUTAL_BTN} bg-white px-3 py-1.5 text-xs text-zinc-950 hover:bg-amber-100`}
            >
              <KeyRound className="h-3.5 w-3.5 text-amber-600" />
              {apiKey ? 'Gemini Key Set' : 'Set Gemini Key'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-8 sm:px-6 lg:grid-cols-12">
        {/* Left Column: Prompt, Audio & Actions */}
        <section className="space-y-6 lg:col-span-7">
          {/* Prompt Box */}
          <div className={BRUTAL_CARD}>
            <label className="mb-2.5 flex items-center gap-2 text-sm font-bold text-zinc-950">
              <Sparkles className="h-4 w-4 text-amber-600" />
              Describe Your Video Prompt
            </label>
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
                    onClick={() => {
                      setPrompt(qp.text);
                      generateFromPrompt(qp.text, 'custom');
                    }}
                    className="rounded-md border-2 border-zinc-900 bg-amber-100 px-2.5 py-1 font-mono text-[11px] font-semibold text-zinc-900 transition hover:bg-amber-200"
                  >
                    {qp.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => generateFromPrompt(prompt, 'custom')}
                disabled={generating || !prompt.trim()}
                className={`${BRUTAL_BTN} bg-amber-400 px-5 py-2.5 text-sm text-zinc-950 hover:bg-amber-300`}
              >
                {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
                {generating ? 'Generating...' : 'Generate Scene'}
              </button>
            </div>
          </div>

          {/* Error Banner */}
          {errorMsg && (
            <div className="rounded-xl border-2 border-zinc-900 bg-rose-100 px-4 py-3 font-mono text-xs font-medium text-rose-950 shadow-[3px_3px_0px_0px_#18181B]">
              {errorMsg}
            </div>
          )}

          {/* Audio Soundtrack Selector */}
          <div className={BRUTAL_CARD}>
            <div className="mb-3 flex items-center justify-between">
              <span className="flex items-center gap-2 text-sm font-bold text-zinc-950">
                <Volume2 className="h-4 w-4 text-amber-600" />
                Audio Soundtrack
              </span>
              <span className="font-mono text-[11px] text-zinc-500">Synced in Preview &amp; MP4</span>
            </div>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {[
                { id: 'auto', label: 'Auto' },
                { id: 'ambient', label: 'Ambient' },
                { id: 'electronic', label: 'Electronic' },
                { id: 'cinematic', label: 'Cinematic' },
                { id: 'retro', label: 'Retro' },
                { id: 'none', label: 'Mute' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setAudioPreset(opt.id);
                    refreshPreview(activeSkillId, spec, customHtml, opt.id);
                  }}
                  className={`rounded-lg border-2 border-zinc-900 px-2.5 py-2 font-mono text-xs font-bold transition ${audioPreset === opt.id
                      ? 'bg-amber-300 text-zinc-950 shadow-[2px_2px_0px_0px_#18181B]'
                      : 'bg-[#FFFDF7] text-zinc-700 hover:bg-amber-100'
                    }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Optional Custom Scene HTML Code Editor */}
          {activeSkillId === 'custom' && customHtml && (
            <div className={BRUTAL_CARD}>
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-zinc-900">Generated Scene Code (HTML5 + GSAP)</span>
                <button
                  type="button"
                  onClick={() => setShowHtmlEditor((v) => !v)}
                  className={`${BRUTAL_BTN} bg-[#FFFDF7] px-3 py-1.5 text-xs text-zinc-950 hover:bg-amber-100`}
                >
                  <Code2 className="h-3.5 w-3.5" />
                  {showHtmlEditor ? 'Hide Code' : 'Edit Code'}
                </button>
              </div>
              {showHtmlEditor && (
                <textarea
                  value={customHtml}
                  onChange={(e) => setCustomHtml(e.target.value)}
                  rows={12}
                  className="mt-3 w-full rounded-lg border-2 border-zinc-900 bg-zinc-950 p-3 font-mono text-xs text-amber-200 focus:outline-none"
                />
              )}
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => refreshPreview(activeSkillId, spec, customHtml)}
              disabled={previewLoading}
              className={`${BRUTAL_BTN} bg-white px-4 py-2.5 text-sm text-zinc-950 hover:bg-amber-100`}
            >
              <RefreshCw className={`h-4 w-4 ${previewLoading ? 'animate-spin' : ''}`} />
              Update Live Preview
            </button>

            <button
              type="button"
              onClick={handleRenderMp4}
              disabled={activeJob?.status === 'running'}
              className={`${BRUTAL_BTN} bg-emerald-400 px-6 py-2.5 text-sm text-zinc-950 hover:bg-emerald-300`}
            >
              {activeJob?.status === 'running' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Film className="h-4 w-4" />
              )}
              {activeJob?.status === 'running' ? 'Rendering MP4...' : 'Render MP4 Video'}
            </button>
          </div>
        </section>

        {/* Right Column: 9:16 Stage + Logs + History */}
        <section className="space-y-6 lg:col-span-5">
          <div className={BRUTAL_CARD}>
            {/* Stage Tabs */}
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex rounded-lg border-2 border-zinc-900 bg-[#FFFDF7] p-1">
                <button
                  type="button"
                  onClick={() => setStageTab('preview')}
                  className={`rounded-md px-3 py-1.5 font-mono text-xs font-bold transition ${stageTab === 'preview' ? 'bg-amber-300 text-zinc-950' : 'text-zinc-600 hover:text-zinc-950'
                    }`}
                >
                  Preview
                </button>
                <button
                  type="button"
                  onClick={() => setStageTab('video')}
                  disabled={!activeJob?.videoUrl}
                  className={`rounded-md px-3 py-1.5 font-mono text-xs font-bold transition disabled:opacity-40 ${stageTab === 'video' ? 'bg-amber-300 text-zinc-950' : 'text-zinc-600 hover:text-zinc-950'
                    }`}
                >
                  MP4 Video
                </button>
                <button
                  type="button"
                  onClick={() => setStageTab('sheet')}
                  disabled={!activeJob?.sheetUrl}
                  className={`rounded-md px-3 py-1.5 font-mono text-xs font-bold transition disabled:opacity-40 ${stageTab === 'sheet' ? 'bg-amber-300 text-zinc-950' : 'text-zinc-600 hover:text-zinc-950'
                    }`}
                >
                  Sheet
                </button>
              </div>

              {stageTab === 'preview' && previewUrl && (
                <div className="flex items-center gap-1.5">
                  {previewAudioUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        const next = !muted;
                        setMuted(next);
                        if (audioRef.current) audioRef.current.muted = next;
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border-2 border-zinc-900 bg-white px-2.5 py-1 font-mono text-xs font-bold text-zinc-900 hover:bg-amber-100"
                    >
                      {muted ? <VolumeX className="h-3 w-3" /> : <Volume2 className="h-3 w-3" />}
                      {muted ? 'Muted' : 'Sound'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      iframeRef.current?.contentWindow?.postMessage('play', '*');
                      if (audioRef.current) {
                        audioRef.current.currentTime = 0;
                        audioRef.current.play().catch(() => { });
                      }
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border-2 border-zinc-900 bg-amber-300 px-2.5 py-1 font-mono text-xs font-bold text-zinc-950 hover:bg-amber-200"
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

            {/* 9:16 Vertical Stage */}
            <div className="flex justify-center">
              {stageTab === 'preview' && (
                <div className="relative h-[576px] w-[324px] overflow-hidden rounded-xl border-2 border-zinc-900 bg-black shadow-[4px_4px_0px_0px_#18181B]">
                  {previewAudioUrl && (
                    <audio
                      ref={audioRef}
                      key={`${previewAudioUrl}-${previewKey}`}
                      src={previewAudioUrl}
                      muted={muted}
                    />
                  )}
                  {previewUrl ? (
                    <iframe
                      ref={iframeRef}
                      key={previewKey}
                      src={previewUrl}
                      title="Live Animation Preview"
                      className="origin-top-left border-0"
                      style={{
                        width: '1080px',
                        height: '1920px',
                        transform: 'scale(0.3)',
                      }}
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center font-mono text-xs text-zinc-400">
                      Loading preview...
                    </div>
                  )}
                </div>
              )}

              {stageTab === 'video' && activeJob?.videoUrl && (
                <div className="relative h-[576px] w-[324px] overflow-hidden rounded-xl border-2 border-zinc-900 bg-black shadow-[4px_4px_0px_0px_#18181B]">
                  <video
                    key={activeJob.videoUrl}
                    src={activeJob.videoUrl}
                    controls
                    loop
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
                  onClick={handleClearJobs}
                  className="inline-flex items-center gap-1 rounded-md border-2 border-zinc-900 bg-rose-100 px-2 py-1 font-mono text-[11px] font-bold text-zinc-950 transition hover:bg-rose-200"
                >
                  <Trash2 className="h-3 w-3" /> Clear
                </button>
              </div>
              <div className="space-y-2">
                {recentJobs.slice(0, 6).map((j) => (
                  <button
                    key={j.id}
                    type="button"
                    onClick={() => {
                      setActiveJob(j);
                      setActiveSkillId(j.skillId);
                      setSpec(j.spec);
                      if (j.videoUrl) setStageTab('video');
                    }}
                    className="flex w-full items-center justify-between rounded-lg border-2 border-zinc-900 bg-[#FFFDF7] px-3 py-2 text-left text-xs transition hover:bg-amber-100"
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

      {/* Gemini API Key Modal */}
      {showKeyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-xl border-2 border-zinc-900 bg-[#FFFDF7] p-6 shadow-[6px_6px_0px_0px_#18181B]">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-zinc-950">Gemini API Key (Optional)</h3>
              <button
                type="button"
                onClick={() => setShowKeyModal(false)}
                className="rounded-md border border-zinc-900 bg-white p-1 text-zinc-900 hover:bg-amber-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mb-3 text-xs text-zinc-600">
              Add your Gemini API key so AI writes a custom HTML5 + GSAP animated scene for every prompt.
              Without a key, the studio uses its built-in procedural scene engine.
            </p>
            <input
              type="password"
              defaultValue={apiKey}
              id="gemini-key-input"
              placeholder="AIza..."
              className="mb-4 w-full rounded-lg border-2 border-zinc-900 bg-white px-3 py-2 font-mono text-sm text-zinc-950 focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => saveApiKey('')}
                className={`${BRUTAL_BTN} bg-white px-3 py-1.5 text-xs text-zinc-900 hover:bg-zinc-100`}
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => {
                  const el = document.getElementById('gemini-key-input') as HTMLInputElement | null;
                  saveApiKey(el?.value || '');
                }}
                className={`${BRUTAL_BTN} bg-amber-400 px-4 py-1.5 text-xs text-zinc-950 hover:bg-amber-300`}
              >
                Save Key
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
