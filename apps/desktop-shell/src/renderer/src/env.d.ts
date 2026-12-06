import type { L11Bridge } from '@shared/bridge';

declare global {
  interface Window {
    l11: L11Bridge;
  }
}

export {};
