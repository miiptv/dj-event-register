import type { AppData } from '../types';

const GIST_FILENAME = 'dj-register-data.json';

export interface GitHubSyncConfig {
  token: string;
  gistId: string;
  autoSync: boolean;
  lastSyncedAt?: string;
}

const SYNC_CFG_KEY = 'dj_event_github_sync_v1';

export function loadSyncConfig(): GitHubSyncConfig {
  try {
    const raw = localStorage.getItem(SYNC_CFG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as GitHubSyncConfig;
      if (parsed && typeof parsed.token === 'string') {
        return parsed;
      }
    }
  } catch {
    // ignore
  }
  return { token: '', gistId: '', autoSync: true };
}

export function saveSyncConfig(cfg: GitHubSyncConfig): void {
  localStorage.setItem(SYNC_CFG_KEY, JSON.stringify(cfg));
}

export async function createSyncGist(token: string, data: AppData): Promise<string> {
  const res = await fetch('https://api.github.com/gists', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token.trim()}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      description: 'Shree Shyam DJ & Event Register — Auto Cloud Backup',
      public: false,
      files: {
        [GIST_FILENAME]: {
          content: JSON.stringify(data, null, 2),
        },
      },
    }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || `GitHub error ${res.status}`);
  }
  const json = await res.json();
  return json.id as string;
}

export async function pushToGist(token: string, gistId: string, data: AppData): Promise<void> {
  const res = await fetch(`https://api.github.com/gists/${gistId.trim()}`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token.trim()}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      files: {
        [GIST_FILENAME]: {
          content: JSON.stringify(data, null, 2),
        },
      },
    }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || `GitHub sync error ${res.status}`);
  }
}

export async function pullFromGist(token: string, gistId: string): Promise<AppData> {
  const res = await fetch(`https://api.github.com/gists/${gistId.trim()}`, {
    headers: {
      Authorization: `Bearer ${token.trim()}`,
      Accept: 'application/vnd.github+json',
    },
    cache: 'no-store',
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || `GitHub fetch error ${res.status}`);
  }
  const json = await res.json();
  const file = json.files?.[GIST_FILENAME];
  if (!file || !file.content) {
    throw new Error('Sync file not found in this GitHub Gist.');
  }
  const parsed = JSON.parse(file.content) as AppData;
  if (!parsed || !Array.isArray(parsed.parties) || !parsed.settings) {
    throw new Error('Invalid data format in GitHub Gist.');
  }
  return parsed;
}
