import { About } from '@/components/sections/About';
import { Build } from '@/components/sections/Build';
import { Contact } from '@/components/sections/Contact';
import { Experience } from '@/components/sections/Experience';
import { Hero } from '@/components/sections/Hero';
import { How } from '@/components/sections/How';
import { Skills } from '@/components/sections/Skills';
import { Work } from '@/components/sections/Work';

export default function Home() {
  return (
    <main id="main" tabIndex={-1} className="home">
      <Hero />
      <About />
      <Build />
      <Work />
      <Skills />
      <How />
      <Experience />
      <Contact />
    </main>
  );
}
