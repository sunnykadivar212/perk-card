import { CTA } from '../components/landing/CTA';
import { DemoSection } from '../components/landing/DemoSection';
import { FAQ } from '../components/landing/FAQ';
import { Features } from '../components/landing/Features';
import { Hero } from '../components/landing/Hero';
import { HowItWorks } from '../components/landing/HowItWorks';
import { Pricing } from '../components/landing/Pricing';
import { Problem } from '../components/landing/Problem';
import { Testimonials } from '../components/landing/Testimonials';
import { Footer } from '../components/layout/Footer';
import { Navbar } from '../components/layout/Navbar';

export default function Landing() {
  return (
    <div className="min-h-screen flex flex-col bg-bg text-ink">
      <Navbar />
      <main className="flex-1">
        <Hero />
        <Problem />
        <HowItWorks />
        <Features />
        <DemoSection />
        <Pricing />
        <Testimonials />
        <FAQ />
        <CTA />
      </main>
      <Footer />
    </div>
  );
}
