import { Navbar } from '@/features/landing/sections/Navbar';
import { Hero } from '@/features/landing/sections/Hero';
import { HowItWorks } from '@/features/landing/sections/HowItWorks';
import { HarvardFormat } from '@/features/landing/sections/HarvardFormat';
import { Faq } from '@/features/landing/sections/Faq';
import { FinalCta } from '@/features/landing/sections/FinalCta';
import { Footer } from '@/features/landing/sections/Footer';
import { faqJsonLd } from '@/features/landing/seo/faqJsonLd';
import { MotionProvider } from '@/features/landing/components/MotionProvider';
import { TrackVisit } from '@/features/landing/components/TrackVisit';

export default function LandingPage() {
  return (
    <MotionProvider>
      <TrackVisit />
      <Navbar />
      <main id="contenido">
        <Hero />
        <HowItWorks />
        <HarvardFormat />
        <Faq />
        <FinalCta />
      </main>
      <Footer />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
    </MotionProvider>
  );
}
