'use client';

import React, { useState } from 'react';
import { Code2, SlidersHorizontal } from 'lucide-react';
import type { SkillField, SkillMeta } from '@/lib/skills';

interface SpecEditorProps {
  skill: SkillMeta;
  spec: Record<string, unknown>;
  onChange: (nextSpec: Record<string, unknown>) => void;
}

export function SpecEditor({ skill, spec, onChange }: SpecEditorProps) {
  const [jsonMode, setJsonMode] = useState(false);
  const [jsonDraft, setJsonDraft] = useState('');
  const [jsonError, setJsonError] = useState<string | null>(null);

  const updateField = (key: string, value: unknown) => {
    onChange({ ...spec, [key]: value });
  };

  const toggleJsonMode = () => {
    if (!jsonMode) {
      setJsonDraft(JSON.stringify(spec, null, 2));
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
        onChange(parsed);
      } else {
        setJsonError('Spec must be a JSON object');
      }
    } catch (err) {
      setJsonError(err instanceof Error ? err.message : 'Invalid JSON');
    }
  };

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-zinc-100">Scene Parameters</h3>
          <p className="text-xs text-zinc-400">{skill.name} · {skill.durationSec}s · {skill.category}</p>
        </div>
        <button
          type="button"
          onClick={toggleJsonMode}
          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800 px-2.5 py-1 text-xs font-medium text-zinc-200 hover:bg-zinc-700"
        >
          {jsonMode ? <SlidersHorizontal className="h-3.5 w-3.5" /> : <Code2 className="h-3.5 w-3.5" />}
          {jsonMode ? 'Form' : 'JSON'}
        </button>
      </div>

      {jsonMode ? (
        <div>
          <textarea
            value={jsonDraft}
            onChange={(e) => handleJsonChange(e.target.value)}
            rows={12}
            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 p-3 font-mono text-xs text-zinc-100 focus:border-violet-500 focus:outline-none"
          />
          {jsonError && <p className="mt-1.5 text-xs text-rose-400">{jsonError}</p>}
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
    'w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-sm text-zinc-100 focus:border-violet-500 focus:outline-none';

  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between gap-2">
        <label className="text-xs font-medium text-zinc-300">{field.label}</label>
        <span className="text-[11px] text-zinc-500">{field.description}</span>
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
        <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-zinc-300">
          <input
            type="checkbox"
            checked={Boolean(value)}
            onChange={(e) => onChange(e.target.checked)}
            className="h-4 w-4 rounded border-zinc-600 bg-zinc-950 text-violet-500 focus:ring-violet-500"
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
            className="h-8 w-10 cursor-pointer rounded border border-zinc-700 bg-zinc-950 p-0.5"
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
        <select
          value={String(value ?? field.options?.[0] ?? '')}
          onChange={(e) => onChange(e.target.value)}
          className={inputCls}
        >
          {field.options?.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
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
          className={`${inputCls} font-mono text-xs`}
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
          className={`${inputCls} font-mono text-xs`}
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
