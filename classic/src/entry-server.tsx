import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import { App } from './App';
import { useEagerRoutes } from './routes/lazyRoutes';
import ArcadeRoute from './routes/Arcade';
import InterviewRoute from './routes/InterviewFramework';
import ProjectRoute from './routes/ProjectPage';
import { registerPack } from './i18n/packs';
import { pack as ar } from './content/i18n/pack.ar';
import { pack as de } from './content/i18n/pack.de';
import { pack as es } from './content/i18n/pack.es';
import { pack as fr } from './content/i18n/pack.fr';
import './content/i18n/en.register';
import './content/i18n/en.register.late';
import { llmsEn } from './content/i18n/llms.en';
import { llms as llmsAr } from './content/i18n/llms.ar';
import { llms as llmsDe } from './content/i18n/llms.de';
import { llms as llmsEs } from './content/i18n/llms.es';
import { llms as llmsFr } from './content/i18n/llms.fr';

useEagerRoutes({ Arcade: ArcadeRoute, InterviewFramework: InterviewRoute, ProjectPage: ProjectRoute });

// The server renders every language, so all packs are registered up front.
registerPack('ar', ar);
registerPack('de', de);
registerPack('es', es);
registerPack('fr', fr);

export function render(url: string): string {
  return renderToString(
    <StaticRouter location={url}>
      <App />
    </StaticRouter>,
  );
}

/** Labels for the generated text files, by language (SEO build only). */
export const LLMS = { en: llmsEn, ar: llmsAr, de: llmsDe, es: llmsEs, fr: llmsFr };
export { getAllRoutes, getRouteMeta, getAlternates, englishRoutes } from './seo/meta';
export { LOCALES, NATIVE_NAME, dirOf, splitPath, localePath } from './i18n/locales';
export { packOr } from './i18n/packs';
export { localizeProject, localizeExperiences, localizeBranches, localizeProfile, localizeEarlier } from './i18n/localize';
export { getJsonLd, heroImage, fullPageImages } from './seo/jsonld';
export { SITE_URL, SITE_NAME } from './seo/site';
export { ARCADE_UPDATED, CONTENT_UPDATED, INTERVIEW_UPDATED, PROJECTS_UPDATED } from './seo/dates';
export { PROJECTS, EARLIER_WORK } from './content/projects';
export { PROFILE } from './content/profile';
export { EXPERIENCES } from './content/experience';
export { SKILL_BRANCHES } from './content/skills';
export { CATEGORY_LABEL } from './types/content';
