'use client';

import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Code2,
  Layers,
  Plus,
  RefreshCw,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import type { SkillField, SkillMeta } from '@/lib/skills';
import { BrutalSelect } from '@/components/BrutalSelect';
import {
  buildTimelineFromScenes,
  type CameraMotion,
  type FreeformVideoSpec,
  type StoryboardScene,
  type TransitionType,
  type VisualElement,
  type VisualElementType,
} from '@/lib/freeformSpec';

interface SpecEditorProps {
  skill: SkillMeta;
  spec: Record<string, unknown>;
  onChange: (nextSpec: Record<string, unknown>) => void;
  freeformSpec?: FreeformVideoSpec | null;
  onFreeformChange?: (next: FreeformVideoSpec) => void;
  onRegenerateStoryboard?: () => void;
  onRegenerateScene?: (sceneIdx: number) => void;
  onApplyPreview?: () => void;
  busy?: boolean;
}

export function SpecEditor({
  skill,
  spec,
  onChange,
  freeformSpec,
  onFreeformChange,
  onRegenerateStoryboard,
  onRegenerateScene,
  onApplyPreview,
  busy = false,
}: SpecEditorProps) {
  const [jsonMode, setJsonMode] = useState(false);
  const [jsonDraft, setJsonDraft] = useState('');
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [expandedSceneIdx, setExpandedSceneIdx] = useState<number>(0);
  const nextIdRef = useRef(1);

  const isFreeform = Boolean(freeformSpec && onFreeformChange);

  const updateField = (key: string, value: unknown) => {
    onChange({ ...spec, [key]: value });
  };

  const toggleJsonMode = () => {
    if (!jsonMode) {
      setJsonDraft(JSON.stringify(isFreeform ? freeformSpec : spec, null, 2));
      setJsonError(null);
      setJsonMode(true);
    } else {
      setJsonMode(false);
    }
  };

  const handleJsonChange = (text: string) => {
    setJsonDraft(text);
    try {
      const parsed = JSON.parse(text);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        setJsonError(null);
        if (isFreeform && onFreeformChange) {
          onFreeformChange(parsed as FreeformVideoSpec);
        } else {
          onChange(parsed);
        }
      } else {
        setJsonError('Spec must be a JSON object');
      }
    } catch (err) {
      setJsonError(err instanceof Error ? err.message : 'Invalid JSON');
    }
  };

  const syncFreeformScenes = (
    nextScenes: StoryboardScene[],
    overrides?: Partial<FreeformVideoSpec>
  ) => {
    if (!freeformSpec || !onFreeformChange) return;
    const reordered = nextScenes.map((s, idx) => ({ ...s, order: idx + 1 }));
    const totalDur = Number(
      reordered.reduce((sum, s) => sum + Math.max(0.5, Number(s.duration) || 1), 0).toFixed(2)
    );
    const nextVoiceText = overrides?.voiceText ?? freeformSpec.voiceText;
    const nextTimeline = buildTimelineFromScenes(reordered, nextVoiceText, totalDur);
    onFreeformChange({
      ...freeformSpec,
      ...overrides,
      duration: totalDur,
      scenes: reordered,
      timeline: nextTimeline,
    });
  };

  const updateScene = (idx: number, patch: Partial<StoryboardScene>) => {
    if (!freeformSpec) return;
    const next = freeformSpec.scenes.map((sc, i) => (i === idx ? { ...sc, ...patch } : sc));
    syncFreeformScenes(next);
  };

  const moveScene = (idx: number, dir: -1 | 1) => {
    if (!freeformSpec) return;
    const target = idx + dir;
    if (target < 0 || target >= freeformSpec.scenes.length) return;
    const next = [...freeformSpec.scenes];
    const [item] = next.splice(idx, 1);
    next.splice(target, 0, item);
    setExpandedSceneIdx(target);
    syncFreeformScenes(next);
  };

  const addScene = () => {
    if (!freeformSpec) return;
    const last = freeformSpec.scenes[freeformSpec.scenes.length - 1];
    const uid = ++nextIdRef.current;
    const newScene: StoryboardScene = {
      id: `scene_${uid}`,
      order: freeformSpec.scenes.length + 1,
      title: `Scene ${freeformSpec.scenes.length + 1}`,
      description: 'New animated motion beat',
      duration: 2.0,
      bgColor1: last?.bgColor1 || '#09090b',
      bgColor2: last?.bgColor2 || '#1e1b4b',
      accentColor: last?.accentColor || '#fbbf24',
      textColor: '#ffffff',
      fontWeight: '700',
      camera: 'zoom-in',
      transition: 'fade',
      voiceoverSegment: 'Continuing the story.',
      elements: [
        {
          id: `el_${uid}`,
          type: 'shape',
          label: 'Motion Accent',
          x: 0.5,
          y: 0.52,
          size: 0.28,
          color: last?.accentColor || '#fbbf24',
          animation: 'pulse',
        },
      ],
    };
    const next = [...freeformSpec.scenes, newScene];
    setExpandedSceneIdx(next.length - 1);
    syncFreeformScenes(next);
  };

  const removeScene = (idx: number) => {
    if (!freeformSpec || freeformSpec.scenes.length <= 1) return;
    const next = freeformSpec.scenes.filter((_, i) => i !== idx);
    setExpandedSceneIdx(Math.max(0, idx - 1));
    syncFreeformScenes(next);
  };

  const addElement = (sceneIdx: number, type: VisualElementType) => {
    if (!freeformSpec) return;
    const sc = freeformSpec.scenes[sceneIdx];
    const uid = ++nextIdRef.current;
    const el: VisualElement = {
      id: `el_${uid}`,
      type,
      label: type === 'chart' ? 'Growth Bars' : type === 'text' ? 'Headline' : `${type} layer`,
      x: 0.5,
      y: 0.54,
      size: 0.3,
      color: sc.accentColor,
      animation: type === 'chart' ? 'rise' : 'float',
      data: type === 'chart' ? [30, 55, 75, 95] : undefined,
    };
    updateScene(sceneIdx, { elements: [...sc.elements, el] });
  };

  const removeElement = (sceneIdx: number, elId: string) => {
    if (!freeformSpec) return;
    const sc = freeformSpec.scenes[sceneIdx];
    updateScene(sceneIdx, { elements: sc.elements.filter((e) => e.id !== elId) });
  };

  const inputCls =
    'w-full rounded-lg border-2 border-zinc-900 bg-white px-2.5 py-1.5 font-mono text-xs text-zinc-950 focus:outline-none focus:ring-2 focus:ring-amber-400';

  return (
    <div className="rounded-xl border-2 border-zinc-900 bg-[#FFFDF7] p-4 shadow-[4px_4px_0px_0px_#18181B]">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-zinc-950">
            <Layers className="h-4 w-4 text-amber-600" />
            {isFreeform ? 'Storyboard & Scene Editor' : 'Style Scene Parameters'}
          </h3>
          <p className="font-mono text-[11px] text-zinc-600">
            {isFreeform && freeformSpec
              ? `${freeformSpec.scenes.length} scenes · ${freeformSpec.duration}s · ${freeformSpec.aspectRatio} (${freeformSpec.resolution})`
              : `${skill.name} · ${skill.durationSec}s · ${skill.category}`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {isFreeform && onRegenerateStoryboard && (
            <button
              type="button"
              disabled={busy}
              onClick={onRegenerateStoryboard}
              className="inline-flex items-center gap-1 rounded-lg border-2 border-zinc-900 bg-amber-200 px-2.5 py-1 font-mono text-[11px] font-bold text-zinc-950 transition hover:bg-amber-300 disabled:pointer-events-none disabled:opacity-50"
            >
              <RefreshCw className="h-3 w-3" /> Regenerate All
            </button>
          )}
          {onApplyPreview && (
            <button
              type="button"
              disabled={busy}
              onClick={onApplyPreview}
              className="inline-flex items-center gap-1 rounded-lg border-2 border-zinc-900 bg-emerald-300 px-2.5 py-1 font-mono text-[11px] font-bold text-zinc-950 transition hover:bg-emerald-200 disabled:pointer-events-none disabled:opacity-50"
            >
              Sync Preview
            </button>
          )}
          <button
            type="button"
            onClick={toggleJsonMode}
            className="inline-flex items-center gap-1 rounded-lg border-2 border-zinc-900 bg-white px-2.5 py-1 font-mono text-[11px] font-bold text-zinc-950 transition hover:bg-amber-100"
          >
            {jsonMode ? <SlidersHorizontal className="h-3 w-3" /> : <Code2 className="h-3 w-3" />}
            {jsonMode ? 'Editor' : 'JSON'}
          </button>
        </div>
      </div>

      {jsonMode ? (
        <div>
          <textarea
            value={jsonDraft}
            onChange={(e) => handleJsonChange(e.target.value)}
            rows={12}
            className="w-full rounded-lg border-2 border-zinc-900 bg-white p-3 font-mono text-xs text-zinc-950 focus:outline-none focus:ring-2 focus:ring-amber-400"
          />
          {jsonError && <p className="mt-1.5 font-mono text-xs font-bold text-rose-600">{jsonError}</p>}
        </div>
      ) : isFreeform && freeformSpec ? (
        <div className="space-y-3">
          {/* Global Video Title & Subtitle */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-mono text-[11px] font-bold text-zinc-700">
                Video Headline
              </label>
              <input
                type="text"
                value={freeformSpec.title}
                onChange={(e) => syncFreeformScenes(freeformSpec.scenes, { title: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-1 block font-mono text-[11px] font-bold text-zinc-700">
                Subtitle
              </label>
              <input
                type="text"
                value={freeformSpec.subtitle}
                onChange={(e) => syncFreeformScenes(freeformSpec.scenes, { subtitle: e.target.value })}
                className={inputCls}
              />
            </div>
          </div>

          {/* Storyboard Scenes */}
          <div className="max-h-96 space-y-2 overflow-y-auto pr-1">
            {freeformSpec.scenes.map((sc, idx) => {
              const isOpen = expandedSceneIdx === idx;
              return (
                <div
                  key={`${sc.id}-${idx}`}
                  className="rounded-lg border-2 border-zinc-900 bg-white p-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setExpandedSceneIdx(isOpen ? -1 : idx)}
                      className="flex min-w-0 flex-1 items-center gap-2 text-left"
                    >
                      <span className="shrink-0 rounded border border-zinc-900 bg-amber-200 px-1.5 py-0.5 font-mono text-[10px] font-bold text-zinc-950">
                        #{idx + 1} · {sc.duration}s
                      </span>
                      <span className="truncate font-mono text-xs font-extrabold text-zinc-950">
                        {sc.title}
                      </span>
                    </button>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveScene(idx, -1)}
                        title="Move Up"
                        className="rounded border border-zinc-900 bg-[#FFFDF7] p-1 text-zinc-800 hover:bg-amber-100 disabled:opacity-35"
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === freeformSpec.scenes.length - 1}
                        onClick={() => moveScene(idx, 1)}
                        title="Move Down"
                        className="rounded border border-zinc-900 bg-[#FFFDF7] p-1 text-zinc-800 hover:bg-amber-100 disabled:opacity-35"
                      >
                        <ArrowDown className="h-3 w-3" />
                      </button>
                      {onRegenerateScene && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => onRegenerateScene(idx)}
                          title="Regenerate Scene"
                          className="rounded border border-zinc-900 bg-amber-100 p-1 text-zinc-900 hover:bg-amber-200 disabled:opacity-40"
                        >
                          <RefreshCw className="h-3 w-3" />
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={freeformSpec.scenes.length <= 1}
                        onClick={() => removeScene(idx)}
                        title="Delete Scene"
                        className="rounded border border-zinc-900 bg-rose-100 p-1 text-rose-700 hover:bg-rose-200 disabled:opacity-35"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>

                  {isOpen && (
                    <div className="mt-2.5 space-y-2 border-t border-zinc-200 pt-2.5">
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                        <div className="sm:col-span-2">
                          <label className="mb-0.5 block font-mono text-[10px] font-bold text-zinc-600">
                            Scene Title
                          </label>
                          <input
                            type="text"
                            value={sc.title}
                            onChange={(e) => updateScene(idx, { title: e.target.value })}
                            className={inputCls}
                          />
                        </div>
                        <div>
                          <label className="mb-0.5 block font-mono text-[10px] font-bold text-zinc-600">
                            Duration (s)
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={30}
                            step={0.5}
                            value={sc.duration}
                            onChange={(e) =>
                              updateScene(idx, { duration: Math.max(1, Number(e.target.value) || 1) })
                            }
                            className={inputCls}
                          />
                        </div>
                      </div>

                      <div>
                        <label className="mb-0.5 block font-mono text-[10px] font-bold text-zinc-600">
                          Scene Visual Description
                        </label>
                        <textarea
                          rows={2}
                          value={sc.description}
                          onChange={(e) => updateScene(idx, { description: e.target.value })}
                          className={inputCls}
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                        <div>
                          <label className="mb-0.5 block font-mono text-[10px] font-bold text-zinc-600">
                            BG Start
                          </label>
                          <input
                            type="color"
                            value={sc.bgColor1}
                            onChange={(e) => updateScene(idx, { bgColor1: e.target.value })}
                            className="h-8 w-full cursor-pointer rounded border-2 border-zinc-900 bg-white p-0.5"
                          />
                        </div>
                        <div>
                          <label className="mb-0.5 block font-mono text-[10px] font-bold text-zinc-600">
                            BG End
                          </label>
                          <input
                            type="color"
                            value={sc.bgColor2}
                            onChange={(e) => updateScene(idx, { bgColor2: e.target.value })}
                            className="h-8 w-full cursor-pointer rounded border-2 border-zinc-900 bg-white p-0.5"
                          />
                        </div>
                        <div>
                          <label className="mb-0.5 block font-mono text-[10px] font-bold text-zinc-600">
                            Accent
                          </label>
                          <input
                            type="color"
                            value={sc.accentColor}
                            onChange={(e) => updateScene(idx, { accentColor: e.target.value })}
                            className="h-8 w-full cursor-pointer rounded border-2 border-zinc-900 bg-white p-0.5"
                          />
                        </div>
                        <div>
                          <label className="mb-0.5 block font-mono text-[10px] font-bold text-zinc-600">
                            Text
                          </label>
                          <input
                            type="color"
                            value={sc.textColor}
                            onChange={(e) => updateScene(idx, { textColor: e.target.value })}
                            className="h-8 w-full cursor-pointer rounded border-2 border-zinc-900 bg-white p-0.5"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="mb-0.5 block font-mono text-[10px] font-bold text-zinc-600">
                            Camera Motion
                          </label>
                          <BrutalSelect
                            ariaLabel="Camera Motion"
                            value={sc.camera}
                            onChange={(val) => updateScene(idx, { camera: val as CameraMotion })}
                            buttonClassName="h-9 w-full px-2.5 text-xs"
                            menuClassName="w-full min-w-[140px]"
                            options={[
                              { value: 'zoom-in', label: 'Zoom In' },
                              { value: 'zoom-out', label: 'Zoom Out' },
                              { value: 'pan-left', label: 'Pan Left' },
                              { value: 'pan-right', label: 'Pan Right' },
                              { value: 'none', label: 'Static' },
                            ]}
                          />
                        </div>
                        <div>
                          <label className="mb-0.5 block font-mono text-[10px] font-bold text-zinc-600">
                            Transition
                          </label>
                          <BrutalSelect
                            ariaLabel="Transition"
                            value={sc.transition}
                            onChange={(val) => updateScene(idx, { transition: val as TransitionType })}
                            buttonClassName="h-9 w-full px-2.5 text-xs"
                            menuClassName="w-full min-w-[140px]"
                            options={[
                              { value: 'fade', label: 'Fade' },
                              { value: 'wipe', label: 'Wipe' },
                              { value: 'zoom', label: 'Zoom' },
                              { value: 'slide', label: 'Slide' },
                            ]}
                          />
                        </div>
                      </div>

                      {/* Visual Elements */}
                      <div>
                        <div className="mb-1 flex flex-wrap items-center justify-between gap-1">
                          <span className="font-mono text-[10px] font-bold text-zinc-600">
                            Visual Elements ({sc.elements.length})
                          </span>
                          <div className="flex flex-wrap gap-1">
                            {(['shape', 'svg', 'chart', 'particles', 'text'] as VisualElementType[]).map(
                              (t) => (
                                <button
                                  key={t}
                                  type="button"
                                  onClick={() => addElement(idx, t)}
                                  className="inline-flex items-center gap-0.5 rounded border border-zinc-900 bg-[#FFFDF7] px-1.5 py-0.5 font-mono text-[10px] font-bold text-zinc-800 hover:bg-amber-100"
                                >
                                  <Plus className="h-2.5 w-2.5" /> {t}
                                </button>
                              )
                            )}
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {sc.elements.map((el) => (
                            <span
                              key={el.id}
                              className="inline-flex items-center gap-1 rounded-md border border-zinc-900 bg-amber-50 px-2 py-0.5 font-mono text-[10px] font-bold text-zinc-900"
                            >
                              <span>
                                {el.type}: {el.label}
                              </span>
                              <button
                                type="button"
                                onClick={() => removeElement(idx, el.id)}
                                className="text-rose-600 hover:text-rose-800"
                                title="Remove element"
                              >
                                ×
                              </button>
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={addScene}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-zinc-900 bg-white py-2 font-mono text-xs font-bold text-zinc-900 transition hover:bg-amber-100"
          >
            <Plus className="h-3.5 w-3.5" /> Add Scene
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {skill.fields.map((field) => (
            <FieldInput
              key={field.key}
              field={field}
              value={spec[field.key]}
              onChange={(val) => updateField(field.key, val)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function FieldInput({
  field,
  value,
  onChange,
}: {
  field: SkillField;
  value: unknown;
  onChange: (val: unknown) => void;
}) {
  const inputCls =
    'w-full rounded-lg border-2 border-zinc-900 bg-white px-3 py-1.5 font-mono text-xs text-zinc-950 focus:outline-none focus:ring-2 focus:ring-amber-400';

  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between gap-2">
        <label className="font-mono text-xs font-bold text-zinc-900">{field.label}</label>
        <span className="font-mono text-[10px] text-zinc-500">{field.description}</span>
      </div>

      {field.type === 'text' && (
        <input
          type="text"
          value={String(value ?? '')}
          maxLength={field.maxLength}
          onChange={(e) => onChange(e.target.value)}
          className={inputCls}
        />
      )}

      {field.type === 'number' && (
        <input
          type="number"
          value={Number(value ?? 0)}
          min={field.min}
          max={field.max}
          step="any"
          onChange={(e) => onChange(e.target.value === '' ? 0 : Number(e.target.value))}
          className={inputCls}
        />
      )}

      {field.type === 'boolean' && (
        <label className="inline-flex cursor-pointer items-center gap-2 font-mono text-xs font-bold text-zinc-800">
          <input
            type="checkbox"
            checked={Boolean(value)}
            onChange={(e) => onChange(e.target.checked)}
            className="h-4 w-4 rounded border-zinc-900 accent-amber-500"
          />
          {Boolean(value) ? 'Enabled' : 'Disabled'}
        </label>
      )}

      {field.type === 'color' && (
        <div className="flex items-center gap-2">
          <input
            type="color"
            value={/^#[0-9a-fA-F]{6}$/.test(String(value)) ? String(value) : '#ffffff'}
            onChange={(e) => onChange(e.target.value)}
            className="h-8 w-10 cursor-pointer rounded border-2 border-zinc-900 bg-white p-0.5"
          />
          <input
            type="text"
            value={String(value ?? '#ffffff')}
            onChange={(e) => onChange(e.target.value)}
            className={inputCls}
          />
        </div>
      )}

      {field.type === 'select' && (
        <BrutalSelect
          ariaLabel={field.label}
          value={String(value ?? field.options?.[0] ?? '')}
          onChange={(val) => onChange(val)}
          buttonClassName="h-9 w-full px-3 text-xs"
          menuClassName="w-full min-w-[160px]"
          options={(field.options || []).map((opt) => ({ value: opt, label: opt }))}
        />
      )}

      {field.type === 'stringArray' && (
        <textarea
          rows={Math.min(4, Math.max(2, Array.isArray(value) ? value.length : 2))}
          value={Array.isArray(value) ? value.join('\n') : ''}
          onChange={(e) =>
            onChange(
              e.target.value
                .split('\n')
                .map((s) => s)
                .filter((_, idx, arr) => !(idx === arr.length - 1 && arr[idx] === '' && arr.length > (field.min ?? 1)))
            )
          }
          placeholder="One item per line"
          className={inputCls}
        />
      )}

      {field.type === 'numberArray' && (
        <input
          type="text"
          value={Array.isArray(value) ? value.join(', ') : ''}
          onChange={(e) =>
            onChange(
              e.target.value
                .split(',')
                .map((s) => Number(s.trim()))
                .filter((n) => !Number.isNaN(n))
            )
          }
          placeholder="0, 10, 25, 60, 100"
          className={inputCls}
        />
      )}

      {field.type === 'labelPairs' && (
        <div className="space-y-1.5">
          {(Array.isArray(value) ? value : []).map((pair, idx) => {
            const arr = Array.isArray(pair) ? pair : ['', ''];
            return (
              <div key={idx} className="grid grid-cols-2 gap-1.5">
                <input
                  type="text"
                  value={String(arr[0] ?? '')}
                  placeholder={`Layer ${idx + 1} name`}
                  onChange={(e) => {
                    const next = [...(value as string[][])];
                    next[idx] = [e.target.value, String(arr[1] ?? '')];
                    onChange(next);
                  }}
                  className={inputCls}
                />
                <input
                  type="text"
                  value={String(arr[1] ?? '')}
                  placeholder="Note"
                  onChange={(e) => {
                    const next = [...(value as string[][])];
                    next[idx] = [String(arr[0] ?? ''), e.target.value];
                    onChange(next);
                  }}
                  className={inputCls}
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
