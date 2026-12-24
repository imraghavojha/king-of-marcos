import type { Snapshot } from '../../shared/types.ts';
import type { Recording } from '../../lab/session.ts';

/** One line of the list, as the server keeps it. */
export interface Report {
  id: string; when: string; by: string; mission: string; act: string; note: string; ticks: number; build: string; at: number[]; picture: string | null;
  rule?: string; as?: number; from?: number; tier?: string; size?: string; p95?: number;
}

const send = async <T>(path: string, data: unknown): Promise<T> => {
  const answer = await fetch(`/lab/reports${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Lab': '1' }, body: JSON.stringify(data) });
  if (!answer.ok) throw new Error(`The report server answered ${answer.status}`);
  return answer.json() as Promise<T>;
};
const get = async <T>(path: string): Promise<T> => {
  const answer = await fetch(`/lab/reports${path}`);
  if (!answer.ok) throw new Error(`The report server answered ${answer.status}`);
  return answer.json() as Promise<T>;
};

export const reports = {
  list: () => get<Report[]>(''),
  recording: (id: string) => get<Recording>(`/${id}/recording.json`),
  picture: (r: Report) => (r.picture ? `/lab/reports/${r.id}/${r.picture}` : null),
  save: (report: { meta: Partial<Report>; recording: Recording; state: { snapshot: Snapshot; frames: number[]; events: unknown[] }; picture: string | null }) => send<Report>('', report),
  note: (id: string, note: string) => send<Report>(`/${id}/note`, { note }),
};

/** Must be called right after drawing, while the picture is still on the canvas. */
export function picture(canvas: HTMLCanvasElement): string | null {
  try {
    const small = document.createElement('canvas'), scale = Math.min(1, 1280 / canvas.width);
    small.width = Math.round(canvas.width * scale); small.height = Math.round(canvas.height * scale);
    small.getContext('2d')!.drawImage(canvas, 0, 0, small.width, small.height);
    return small.toDataURL('image/jpeg', 0.85);
  } catch { return null; }
}
