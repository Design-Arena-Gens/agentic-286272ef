'use client';
import { useMemo, useState } from 'react';
import { getVideoBlob } from '@/lib/db';
import type { VideoRecord } from '@/lib/types';

export function VideoGrid(props: {
  videos: VideoRecord[];
  onDelete: (id: string) => void;
  onRename: (id: string, name: string) => void;
  onSetTags: (id: string, tags: string[]) => void;
  onAddToCollection: (id: string, collection: string) => void;
  onRemoveFromCollection: (id: string, collection: string) => void;
  collections: string[];
}) {
  const { videos } = props;
  if (videos.length === 0) {
    return <div className="text-sm text-gray-500">No videos yet. Use Upload to add some.</div>;
  }
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
      {videos.map((v) => (
        <VideoCard key={v.id} v={v} {...props} />
      ))}
    </div>
  );
}

function VideoCard({ v, onDelete, onRename, onSetTags, onAddToCollection, onRemoveFromCollection, collections }: any) {
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(v.name);
  const [tagsInput, setTagsInput] = useState(v.tags.join(', '));
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState<string | null>(null);

  async function openViewer() {
    if (url) return setOpen(true);
    const blob = await getVideoBlob(v.id);
    if (!blob) return;
    setUrl(URL.createObjectURL(blob));
    setOpen(true);
  }

  return (
    <div className="rounded border bg-white p-3 shadow-sm">
      <button className="block w-full overflow-hidden rounded bg-black/5" onClick={openViewer}>
        {v.thumbnail ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={v.thumbnail} alt={v.name} className="h-40 w-full object-cover" />
        ) : (
          <div className="flex h-40 items-center justify-center text-sm text-gray-500">No thumbnail</div>
        )}
      </button>
      <div className="mt-2 flex items-center justify-between gap-2">
        {isEditing ? (
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={() => {
              setIsEditing(false);
              if (name.trim() && name.trim() !== v.name) onRename(v.id, name.trim());
            }}
            className="w-full rounded border px-2 py-1 text-sm"
          />
        ) : (
          <div className="font-medium" title={v.name} onDoubleClick={() => setIsEditing(true)}>
            {v.name}
          </div>
        )}
        <div className="text-xs text-gray-500">{formatDuration(v.duration)}</div>
      </div>
      <div className="mt-1 text-xs text-gray-500">{(v.size / (1024 * 1024)).toFixed(1)} MB</div>

      <div className="mt-2 flex flex-wrap gap-1">
        {v.tags.map((t: string) => (
          <span key={t} className="rounded bg-blue-50 px-2 py-0.5 text-xs text-blue-700">#{t}</span>
        ))}
      </div>

      <div className="mt-2 flex items-center gap-2">
        <input
          className="w-full rounded border px-2 py-1 text-xs"
          placeholder="tags, comma-separated"
          value={tagsInput}
          onChange={(e) => setTagsInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') onSetTags(v.id, tagsInput.split(',').map((s: string) => s.trim()).filter(Boolean as unknown as (x: string) => x is string));
          }}
        />
        <button
          className="rounded border px-2 py-1 text-xs hover:bg-gray-50"
          onClick={() => onSetTags(v.id, tagsInput.split(',').map((s: string) => s.trim()).filter(Boolean as unknown as (x: string) => x is string))}
        >
          Save
        </button>
      </div>

      <div className="mt-2 flex items-center justify-between">
        <select
          className="rounded border px-2 py-1 text-xs"
          onChange={(e) => e.target.value && onAddToCollection(v.id, e.target.value)}
          defaultValue=""
        >
          <option value="" disabled>
            Add to collection
          </option>
          {collections.map((c: string) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <button className="rounded border px-2 py-1 text-xs text-red-600 hover:bg-red-50" onClick={() => onDelete(v.id)}>
          Delete
        </button>
      </div>

      {v.collections.length > 0 && (
        <div className="mt-2 text-xs text-gray-600">
          <div className="mb-1 font-medium">Collections</div>
          <div className="flex flex-wrap gap-1">
            {v.collections.map((c: string) => (
              <button
                key={c}
                className="rounded bg-gray-100 px-2 py-0.5 hover:bg-gray-200"
                onClick={() => onRemoveFromCollection(v.id, c)}
                title="Remove from collection"
              >
                {c} ?
              </button>
            ))}
          </div>
        </div>
      )}

      {open && url && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-6" onClick={() => setOpen(false)}>
          <div className="w-full max-w-4xl" onClick={(e) => e.stopPropagation()}>
            <video src={url} controls className="w-full rounded" />
            <div className="mt-2 text-right">
              <button className="rounded bg-white px-3 py-1 text-sm shadow" onClick={() => setOpen(false)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function formatDuration(sec: number) {
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}
