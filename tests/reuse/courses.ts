import { walking } from './walking.ts';
import { driving, push } from './driving.ts';

const tests = { walking, driving, push };
self.postMessage({ ready: true });
self.onmessage = ({ data }: MessageEvent<{ mode: string; name: keyof typeof tests }>) => {
  self.postMessage(tests[data.name](data.mode));
};
