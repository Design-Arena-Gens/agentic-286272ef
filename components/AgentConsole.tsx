'use client';
import { useMemo, useState } from 'react';
import { addToCollection, createCollection, listVideos, removeFromCollection, removeVideo, renameVideo, setTags } from '@/lib/db';
import type { VideoRecord } from '@/lib/types';

function parseDuration(text: string): number | null {
  const m = text.match(/(\d+(?:\.\d+)?)\s*(h|hr|hrs|hour|hours|m|min|mins|minute|minutes|s|sec|secs|second|seconds)/i);
  if (!m) return null;
  const n = parseFloat(m[1]);
  const unit = m[2].toLowerCase();
  if (unit.startsWith('h')) return n * 3600;
  if (unit.startsWith('m')) return n * 60;
  return n;
}

export function AgentConsole({ allVideos, collections, setActiveCollection, onRefresh }: {
  allVideos: VideoRecord[];
  collections: string[];
  setActiveCollection: (c: string | null) => void;
  onRefresh: () => Promise<void>;
}) {
  const [input, setInput] = useState('');
  const [log, setLog] = useState<string[]>([ 'Try: "rename video trip to hawaii to hawaii 2024"', 'Try: "tag video hawaii 2024 as travel, vlog"', 'Try: "create collection long"', 'Try: "move videos longer than 2 minutes to long"' ]);

  async function exec(cmd: string) {
    const text = cmd.trim();
    if (!text) return;
    const lower = text.toLowerCase();
    const vByName = (name: string) => allVideos.find((v) => v.name.toLowerCase() === name.toLowerCase());

    const logAdd = (s: string) => setLog((prev) => [s, ...prev].slice(0, 100));

    // create collection
    let m = lower.match(/^create\s+collection\s+(.+)$/);
    if (m) {
      const name = m[1].trim();
      await createCollection(name);
      await onRefresh();
      logAdd(`Created collection "${name}"`);
      setInput('');
      return;
    }

    // rename video X to Y
    m = lower.match(/^rename\s+video\s+(.+?)\s+to\s+(.+)$/);
    if (m) {
      const from = m[1].trim();
      const to = m[2].trim();
      const v = vByName(from);
      if (!v) return logAdd(`Video "${from}" not found`);
      await renameVideo(v.id, to);
      await onRefresh();
      logAdd(`Renamed "${from}" to "${to}"`);
      setInput('');
      return;
    }

    // delete video X
    m = lower.match(/^delete\s+video\s+(.+)$/);
    if (m) {
      const name = m[1].trim();
      const v = vByName(name);
      if (!v) return logAdd(`Video "${name}" not found`);
      await removeVideo(v.id);
      await onRefresh();
      logAdd(`Deleted "${name}"`);
      setInput('');
      return;
    }

    // tag video X as tag1, tag2
    m = lower.match(/^tag\s+video\s+(.+?)\s+as\s+(.+)$/);
    if (m) {
      const name = m[1].trim();
      const tags = m[2].split(',').map((s) => s.trim()).filter(Boolean);
      const v = vByName(name);
      if (!v) return logAdd(`Video "${name}" not found`);
      await setTags(v.id, Array.from(new Set([...(v.tags || []), ...tags])));
      await onRefresh();
      logAdd(`Tagged "${name}" with ${tags.join(', ')}`);
      setInput('');
      return;
    }

    // add X to collection Y
    m = lower.match(/^add\s+video\s+(.+?)\s+to\s+collection\s+(.+)$/);
    if (m) {
      const name = m[1].trim();
      const col = m[2].trim();
      const v = vByName(name);
      if (!v) return logAdd(`Video "${name}" not found`);
      await addToCollection(v.id, col);
      await onRefresh();
      logAdd(`Added "${name}" to collection "${col}"`);
      setInput('');
      return;
    }

    // move videos longer than 2 minutes to X
    m = lower.match(/^move\s+videos\s+longer\s+than\s+(.+?)\s+to\s+(.+)$/);
    if (m) {
      const durText = m[1];
      const target = m[2].trim();
      const secs = parseDuration(durText);
      if (!secs) return logAdd('Could not parse duration');
      const toMove = allVideos.filter((v) => v.duration > secs);
      for (const v of toMove) {
        await addToCollection(v.id, target);
      }
      await onRefresh();
      logAdd(`Moved ${toMove.length} video(s) longer than ${durText} to "${target}"`);
      setInput('');
      return;
    }

    // show collection X
    m = lower.match(/^show\s+collection\s+(.+)$/);
    if (m) {
      const c = m[1].trim();
      setActiveCollection(c);
      logAdd(`Showing collection "${c}"`);
      setInput('');
      return;
    }

    // list videos
    if (lower === 'list videos') {
      const names = allVideos.map((v) => v.name).join(', ');
      logAdd(`Videos: ${names || '(none)'}`);
      setInput('');
      return;
    }

    logAdd('Unknown command. Examples: "rename video X to Y", "tag video X as a, b", "create collection X", "move videos longer than 2 minutes to X"');
  }

  return (
    <div>
      <div className="mb-2 text-sm font-medium">Agent Console</div>
      <div className="flex items-center gap-2">
        <input
          className="w-full rounded border px-3 py-2 text-sm"
          placeholder="Type a command..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void exec(input);
          }}
        />
        <button className="rounded border px-3 py-2 text-sm hover:bg-gray-50" onClick={() => exec(input)}>Run</button>
      </div>
      <div className="mt-3 max-h-40 overflow-auto rounded border bg-gray-50 p-2 text-xs text-gray-700">
        {log.map((l, i) => (
          <div key={i} className="py-0.5">{l}</div>
        ))}
      </div>
    </div>
  );
}
