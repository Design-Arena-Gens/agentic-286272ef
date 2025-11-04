"use client";
import { openDB, DBSchema, IDBPDatabase } from 'idb';
import type { VideoRecord, CollectionRecord, SearchOptions } from './types';

interface VideoAgentDB extends DBSchema {
  videos: {
    key: string;
    value: VideoRecord & { blob: Blob };
    indexes: { by_name: string };
  };
  collections: {
    key: string; // name
    value: CollectionRecord;
  };
}

let dbPromise: Promise<IDBPDatabase<VideoAgentDB>> | null = null;

export function initDb() {
  if (!dbPromise) {
    dbPromise = openDB<VideoAgentDB>('video-agent-db', 1, {
      upgrade(db) {
        const videos = db.createObjectStore('videos', { keyPath: 'id' });
        videos.createIndex('by_name', 'name');
        db.createObjectStore('collections', { keyPath: 'name' });
      }
    });
  }
  return dbPromise;
}

function uuid() {
  return crypto.randomUUID();
}

async function getVideoDuration(file: Blob): Promise<number> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.src = url;
    video.onloadedmetadata = () => {
      URL.revokeObjectURL(url);
      resolve(video.duration || 0);
    };
    video.onerror = (e) => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not load video metadata'));
    };
  });
}

async function generateThumbnail(file: Blob): Promise<string | undefined> {
  try {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.src = url;
    video.crossOrigin = 'anonymous';
    await new Promise((res, rej) => {
      video.onloadeddata = () => res(true);
      video.onerror = () => rej(new Error('thumb error'));
    });
    video.currentTime = Math.min(1, (video.duration || 1) / 3);
    await new Promise((res) => (video.onseeked = () => res(true)));
    const canvas = document.createElement('canvas');
    const scale = 240 / video.videoHeight;
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = 240;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    URL.revokeObjectURL(url);
    return canvas.toDataURL('image/jpeg', 0.75);
  } catch {
    return undefined;
  }
}

export async function importFiles(files: File[]) {
  const db = await initDb();
  const added: string[] = [];
  for (const file of files) {
    if (!file.type.startsWith('video/')) continue;
    const id = uuid();
    const duration = await getVideoDuration(file);
    const thumbnail = await generateThumbnail(file);
    const rec: VideoRecord & { blob: Blob } = {
      id,
      name: file.name.replace(/\.[^.]+$/, ''),
      size: file.size,
      duration,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      tags: [],
      collections: [],
      blob: file,
      thumbnail
    };
    await db.put('videos', rec);
    added.push(id);
  }
  return added;
}

export async function listVideos(): Promise<VideoRecord[]> {
  const db = await initDb();
  const all = await db.getAll('videos');
  return all.map(({ blob, ...rest }) => rest);
}

export async function getVideoBlob(id: string): Promise<Blob | null> {
  const db = await initDb();
  const rec = await db.get('videos', id);
  return rec?.blob ?? null;
}

export async function removeVideo(id: string) {
  const db = await initDb();
  await db.delete('videos', id);
}

export async function renameVideo(id: string, name: string) {
  const db = await initDb();
  const rec = await db.get('videos', id);
  if (!rec) return;
  rec.name = name;
  rec.updatedAt = Date.now();
  await db.put('videos', rec);
}

export async function setTags(id: string, tags: string[]) {
  const db = await initDb();
  const rec = await db.get('videos', id);
  if (!rec) return;
  rec.tags = Array.from(new Set(tags.map((t) => t.toLowerCase())));
  rec.updatedAt = Date.now();
  await db.put('videos', rec);
}

export async function addToCollection(id: string, collection: string) {
  const db = await initDb();
  const rec = await db.get('videos', id);
  if (!rec) return;
  if (!rec.collections.includes(collection)) rec.collections.push(collection);
  rec.updatedAt = Date.now();
  await db.put('videos', rec);
}

export async function removeFromCollection(id: string, collection: string) {
  const db = await initDb();
  const rec = await db.get('videos', id);
  if (!rec) return;
  rec.collections = rec.collections.filter((c) => c !== collection);
  rec.updatedAt = Date.now();
  await db.put('videos', rec);
}

export async function listCollections(): Promise<CollectionRecord[]> {
  const db = await initDb();
  return db.getAll('collections');
}

export async function createCollection(name: string) {
  const db = await initDb();
  const rec: CollectionRecord = { name, createdAt: Date.now() };
  await db.put('collections', rec);
}

export function searchVideos(list: VideoRecord[], opts: SearchOptions): VideoRecord[] {
  let out = list;
  if (opts.collection) {
    out = out.filter((v) => v.collections.includes(opts.collection!));
  }
  if (opts.q && opts.q.trim()) {
    const q = opts.q.toLowerCase();
    out = out.filter((v) => v.name.toLowerCase().includes(q) || v.tags.some((t) => t.includes(q)));
  }
  return out.sort((a, b) => b.updatedAt - a.updatedAt);
}
