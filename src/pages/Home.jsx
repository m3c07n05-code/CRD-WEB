import { WORK_CONFIGS } from '@/lib/crd-work-store';
import HeroCarousel from '@/components/home/HeroCarousel';
import WorkProcessSection from '@/components/crd/WorkProcessSection';

export default function Home() {
  return (
    <div className="bg-background min-h-screen">
      {/* Top Visual Hero Banner (WORK 1-9 Cartoon Artwork & Quick Stage Controls) */}
      <HeroCarousel workSlides={WORK_CONFIGS} />

      {/* Operational Workspace: Cooperative Overview Dashboard, WORK 1-9 Grid, Workspace & Gemini AI */}
      <WorkProcessSection />
    </div>
  );
}
