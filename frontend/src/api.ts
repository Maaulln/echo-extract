export type JobStatus =
  | "queued"
  | "downloading"
  | "processing"
  | "done"
  | "error"
  | "duplicate";

export interface Job {
  id: string;
  url: string;
  quality: string;
  status: JobStatus;
  title: string;
  error: string;
  percent: number;
  speed: string;
  eta: string;
  filename: string;
  created_at: number;
}

export interface Track {
  name: string;
  title: string;
  artist: string | null;
  size: number;
  modified: number;
  cover: boolean;
}

export const API = {
  async tracks(): Promise<Track[]> {
    const res = await fetch("/api/tracks");
    if (!res.ok) throw new Error("failed to load library");
    return res.json();
  },

  async submit(url: string, quality: string): Promise<Job> {
    const res = await fetch("/api/download", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url, quality }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => null);
      throw new Error(err?.detail ?? "Could not start download");
    }
    return res.json();
  },

  async jobs(): Promise<Job[]> {
    const res = await fetch("/api/jobs");
    if (!res.ok) throw new Error("failed to load jobs");
    return res.json();
  },
};

export const streamUrl = (name: string) => `/api/tracks/${encodeURIComponent(name)}/stream`;
export const fileUrl = (name: string) => `/api/tracks/${encodeURIComponent(name)}/file`;
export const coverUrl = (name: string) => `/api/tracks/${encodeURIComponent(name)}/cover`;
