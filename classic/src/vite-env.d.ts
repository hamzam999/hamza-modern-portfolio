/// <reference types="vite/client" />
declare const __BUILD_YEAR__: number;

interface ImportMetaEnv {
  /** Google Tag Manager container ID, e.g. GTM-XXXXXXX. Optional. */
  readonly VITE_GTM_ID?: string;
  /** Microsoft Clarity project ID. Optional. */
  readonly VITE_CLARITY_ID?: string;
  /** "1" shows the "Try the new version" link that switches to the redesign through the A/B router. Off by default. */
  readonly VITE_AB_SWITCH?: string;
}
