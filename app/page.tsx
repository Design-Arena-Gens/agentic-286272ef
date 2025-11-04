'use client';

import './globals.css';
import { useEffect, useMemo, useRef, useState } from 'react';
import { initDb, listVideos, importFiles, removeVideo, renameVideo, setTags, listCollections, createCollection, addToCollection, removeFromCollection, searchVideos } from '@/lib/db';
import type { VideoRecord, CollectionRecord } from '@/lib/types';
import { AgentConsole } from '@/components/AgentConsole';
import { VideoGrid } from '@/components/VideoGrid';
import { CollectionsSidebar } from '@/components/CollectionsSidebar';

export default function Page() {
  const [videos, setVideos] = useState<VideoRecord[]>([]);
  const [collections, setCollections] = useState<CollectionRecord[]>([]);
  const [activeCollection, setActiveCollection] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  useEffect(() => {
    initDb().then(async () => {
      const [v, c] = await Promise.all([listVideos(), listCollections()]);
      setVideos(v);
      setCollections(c);
    });
  }, []);

  const filtered = useMemo(() => {
    return searchVideos(videos, { collection: activeCollection ?? undefined, q: query });
  }, [videos, activeCollection, query]);

  async function onUpload(files: FileList | null) {
    if (!files || files.length === 0) return;
    const added = await importFiles(Array.from(files));
    setVideos(await listVideos());
    if (added.length === 0) alert('No new videos imported (maybe duplicates)');
  }

  async function onDelete(id: string) {
    await removeVideo(id);
    setVideos(await listVideos());
  }

  async function onRename(id: string, name: string) {
    await renameVideo(id, name);
    setVideos(await listVideos());
  }

  async function onSetTags(id: string, tags: string[]) {
    await setTags(id, tags);
    setVideos(await listVideos());
  }

  async function refreshCollections() {
    setCollections(await listCollections());
  }

  async function onCreateCollection(name: string) {
    await createCollection(name);
    await refreshCollections();
  }

  async function onAddToCollection(videoId: string, collection: string) {
    await addToCollection(videoId, collection);
    setVideos(await listVideos());
  }

  async function onRemoveFromCollection(videoId: string, collection: string) {
    await removeFromCollection(videoId, collection);
    setVideos(await listVideos());
  }

  return (
    <div className="container-app">
      <aside className="sidebar border-r bg-white p-4">
        <CollectionsSidebar
          collections={collections.map((c) => c.name)}
          active={activeCollection}
          onSelect={setActiveCollection}
          onCreate={onCreateCollection}
        />
      </aside>

      <header className="header flex items-center justify-between gap-4 border-b bg-white p-4">
        <div className="flex items-center gap-3">
          <label className="rounded border bg-gray-50 px-3 py-2 text-sm font-medium cursor-pointer hover:bg-gray-100">
            Upload Videos
            <input type="file" accept="video/*" multiple className="hidden" onChange={(e) => onUpload(e.target.files)} />
          </label>
          <input
            className="w-72 rounded border px-3 py-2 text-sm"
            placeholder="Search by name or tag..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="text-sm text-gray-500">{videos.length} video{videos.length === 1 ? '' : 's'}</div>
      </header>

      <main className="main p-4">
        <VideoGrid
          videos={filtered}
          onDelete={onDelete}
          onRename={onRename}
          onSetTags={onSetTags}
          onAddToCollection={onAddToCollection}
          onRemoveFromCollection={onRemoveFromCollection}
          collections={collections.map((c) => c.name)}
        />
      </main>

      <section className="agent border-t bg-white p-4">
        <AgentConsole
          allVideos={videos}
          collections={collections.map((c) => c.name)}
          setActiveCollection={setActiveCollection}
          onRefresh={async () => {
            setVideos(await listVideos());
            await refreshCollections();
          }}
        />
      </section>
    </div>
  );
}
