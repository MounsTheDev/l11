/** Noms de canaux IPC. Liste blanche unique : jamais de canal dynamique. */
export const IPC = {
  shellGetState: 'l11:shell:get-state',
  shellSetSettings: 'l11:shell:set-settings',
  shellEvent: 'l11:shell:event',

  appLaunch: 'l11:app:launch',

  winMinimize: 'l11:win:minimize',
  winToggleMaximize: 'l11:win:toggle-maximize',
  winClose: 'l11:win:close',
  winCloseWindow: 'l11:win:close-window',
  winSnap: 'l11:win:snap',
  winActivate: 'l11:win:activate',
  winToggle: 'l11:win:toggle',
  winMinimizeAll: 'l11:win:minimize-all',
  winGetContext: 'l11:win:get-context',

  fsHome: 'l11:fs:home',
  fsList: 'l11:fs:list',
} as const;

export type IpcChannel = (typeof IPC)[keyof typeof IPC];
