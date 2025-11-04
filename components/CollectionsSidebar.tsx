'use client';
import { useState } from 'react';
import type { CollectionRecord } from '@/lib/types';

export function CollectionsSidebar({ collections, active, onSelect, onCreate }: {
  collections: string[];
  active: string | null;
  onSelect: (c: string | null) => void;
  onCreate: (name: string) => void;
}) {
  const [name, setName] = useState('');

  return (
    <div>
      <div className="mb-4 text-lg font-semibold">Collections</div>
      <div className="mb-3 flex flex-col gap-1">
        <button
          className={`text-left rounded px-2 py-1 text-sm ${active === null ? 'bg-gray-900 text-white' : 'hover:bg-gray-100'}`}
          onClick={() => onSelect(null)}
        >
          All videos
        </button>
        {collections.map((c) => (
          <button
            key={c}
            className={`text-left rounded px-2 py-1 text-sm ${active === c ? 'bg-gray-900 text-white' : 'hover:bg-gray-100'}`}
            onClick={() => onSelect(c)}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="mt-4">
        <div className="mb-1 text-sm font-medium">Create collection</div>
        <div className="flex items-center gap-2">
          <input
            className="w-full rounded border px-2 py-1 text-sm"
            placeholder="Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && name.trim()) {
                onCreate(name.trim());
                setName('');
              }
            }}
          />
          <button
            className="rounded border px-2 py-1 text-sm hover:bg-gray-50"
            onClick={() => {
              if (!name.trim()) return;
              onCreate(name.trim());
              setName('');
            }}
          >
            Add
          </button>
        </div>
      </div>

      <div className="mt-6 text-xs text-gray-500">Stored locally in your browser</div>
    </div>
  );
}
