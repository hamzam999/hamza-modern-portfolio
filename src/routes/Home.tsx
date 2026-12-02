import { About } from '@/components/sections/About';
import { AllProjectsLink } from '@/components/sections/AllProjectsLink';
import { Capabilities } from '@/components/sections/Capabilities';
import { Contact } from '@/components/sections/Contact';
import { Experience } from '@/components/sections/Experience';
import { HeroTrace } from '@/components/sections/HeroTrace';

export default function Home() {
  return (
    <main id="main" tabIndex={-1}>
      <HeroTrace />
      <AllProjectsLink />
      <Capabilities />
      <About />
      <Experience />
      <Contact />
    </main>
  );
}
