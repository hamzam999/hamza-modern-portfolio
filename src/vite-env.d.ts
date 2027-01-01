/// <reference types="vite/client" />
declare const __BUILD_YEAR__: number;

interface ImportMetaEnv {
  /** Google Tag Manager container ID, e.g. GTM-XXXXXXX. Optional. */
  readonly VITE_GTM_ID?: string;
  /** Microsoft Clarity project ID. Optional. */
  readonly VITE_CLARITY_ID?: string;
  /** '1' renders the "Switch to the classic version" link (only when both variants are served behind ab-router). Off by default. */
  readonly VITE_AB_SWITCH?: string;
}
