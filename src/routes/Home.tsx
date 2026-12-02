import { Build } from '@/components/sections/Build';
import { Contact } from '@/components/sections/Contact';
import { Hero } from '@/components/sections/Hero';
import { How } from '@/components/sections/How';
import { Proof } from '@/components/sections/Proof';
import { Work } from '@/components/sections/Work';

export default function Home() {
  return (
    <main id="main" tabIndex={-1} className="home">
      <Hero />
      <Build />
      <Work />
      <How />
      <Proof />
      <Contact />
    </main>
  );
}
