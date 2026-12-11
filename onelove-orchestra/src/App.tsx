import { useEffect, useState } from 'react';
import { Cursor } from './components/Cursor';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { Shows } from './components/Shows';
import { Songs } from './components/Songs';
import { Band } from './components/Band';
import { Videos } from './components/Videos';
import { Gallery, VibeQuote } from './components/Gallery';
import { Booking } from './components/Booking';
import { Footer } from './components/Footer';
import { Marquee } from './components/Reveal';
import { BackToTop } from './components/Social';
import { useScrollProgress } from './hooks';

export default function App() {
  const { progress, scrolled } = useScrollProgress();
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const id = window.setTimeout(() => setLoaded(true), 60);
    return () => window.clearTimeout(id);
  }, []);

  return (
    <div className={`app ${loaded ? 'is-loaded' : ''}`}>
      <a className="skip" href="#shows">Skip to shows</a>
      <Cursor />
      <Header progress={progress} scrolled={scrolled} />
      <main>
        <Hero />
        <div className="strip">
          <Marquee
            items={['Bob Marley & The Wailers tribute', 'London · est. 2010', 'roots · rock · reggae', 'full 11-piece band', 'backing band for reggae legends']}
            speed={38}
          />
          <Marquee
            items={['one love', 'positive vibration', 'stir it up', 'redemption song', 'simmer down', 'three little birds']}
            speed={48}
            reverse
            variant="outline"
            glyph="diamond"
          />
        </div>
        <Shows />
        <Songs />
        <VibeQuote />
        <Band />
        <Videos />
        <Gallery />
        <Booking />
      </main>
      <Footer />
      <BackToTop visible={progress > 0.06} />
    </div>
  );
}
