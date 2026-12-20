import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import ReactLenis from "lenis/react";
import { Analytics } from "@vercel/analytics/react";
import { ThemeProvider } from "./theme/ThemeProvider";
import { EXPERIENCE_STATION_ENABLED } from "./data/profile";
import { Header } from "./components/Header/Header";
import { HeroSection } from "./components/HeroSection/HeroSection";
import { TrainLoaderView } from "./components/homepage/TrainLoaderView";
import { AboutSection } from "./components/AboutSection/AboutSection";
import { ExperienceSection } from "./components/ExperienceSection/ExperienceSection";
import { EducationSection } from "./components/EducationSection/EducationSection";
import { SkillsSection } from "./components/SkillsSection/SkillsSection";
import { ProjectsSection } from "./components/ProjectsSection/ProjectsSection";
import { ContactSection } from "./components/ContactSection/ContactSection";
import { Footer } from "./components/Footer/Footer";

const JourneyHomepage = lazy(() => import("./components/homepage/JourneyHomepage"));
const TrainPreview = lazy(() => import("./components/three/preview/TrainPreview"));
const SimulationPreview = lazy(
  () => import("./components/three/simulation/SimulationPreview")
);

export type AppRouteMode = "journey" | "standard" | "train" | "simulation";

function getActiveRouteMode(): AppRouteMode {
  if (typeof window === "undefined") return "standard";
  const path = window.location.pathname.replace(/\/+$/, "") || "/";
  const params = new URLSearchParams(window.location.search);
  const previewParam = params.get("preview");
  const viewParam = params.get("view");

  if (path === "/simulation-preview" || previewParam === "simulation") {
    return "simulation";
  }
  if (path === "/train-preview" || previewParam === "train") {
    return "train";
  }
  if (path === "/standard" || viewParam === "standard") {
    return "standard";
  }
  return "journey";
}

function StandardPortfolioView({
  onOpenExpress,
  initialHash,
}: {
  onOpenExpress: () => void;
  initialHash?: string;
}) {
  useEffect(() => {
    if (!initialHash) return;
    const timer = window.setTimeout(() => {
      document.querySelector(initialHash)?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 120);
    return () => window.clearTimeout(timer);
  }, [initialHash]);

  return (
    <div className="bg-bg text-fg min-h-screen relative overflow-x-hidden selection:bg-accent/30">
      <ReactLenis root options={{ smoothWheel: true, duration: 1.1 }}>
        <Header />
        {/* Compact return bar to switch back to RP Developer Express */}
        <div className="fixed bottom-4 right-4 z-40">
          <button
            type="button"
            onClick={onOpenExpress}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#092654] text-white border border-white/20 text-xs font-semibold shadow-lg hover:bg-[#0d3573] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 transition-colors"
          >
            <span className="w-2 h-2 rounded-full bg-teal-400" aria-hidden="true" />
            RP Developer Express (3D)
          </button>
        </div>
        <main className="w-full flex flex-col">
          <HeroSection />
          <AboutSection />
          {EXPERIENCE_STATION_ENABLED && <ExperienceSection />}
          <EducationSection />
          <SkillsSection />
          <ProjectsSection />
          <ContactSection />
        </main>
        <Footer />
      </ReactLenis>
    </div>
  );
}

function App() {
  const [mode, setMode] = useState<AppRouteMode>(getActiveRouteMode);
  const [targetHash, setTargetHash] = useState<string>(() =>
    typeof window !== "undefined" ? window.location.hash : ""
  );

  useEffect(() => {
    const onPopState = () => {
      setTargetHash(window.location.hash);
      setMode(getActiveRouteMode());
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const navigateTo = useCallback((targetPath: "/" | "/standard", hash?: string) => {
    if (typeof window === "undefined") return;
    const current = window.location.pathname.replace(/\/+$/, "") || "/";
    const normalizedHash = hash ? (hash.startsWith("#") ? hash : `#${hash}`) : "";
    const fullTarget = `${targetPath}${normalizedHash}`;
    if (current !== targetPath || window.location.search || window.location.hash !== normalizedHash) {
      window.history.pushState(null, "", fullTarget);
    }
    setTargetHash(normalizedHash);
    if (!normalizedHash) {
      window.scrollTo({ top: 0, behavior: "auto" });
    }
    setMode(targetPath === "/standard" ? "standard" : "journey");
  }, []);

  return (
    <ThemeProvider>
      {mode === "simulation" ? (
        <Suspense
          fallback={
            <div className="min-h-screen bg-bg text-fg flex items-center justify-center mono text-xs uppercase tracking-widest">
              Loading Railway Simulation...
            </div>
          }
        >
          <SimulationPreview
            onOpenStandard={(sectionHash) => navigateTo("/standard", sectionHash)}
          />
        </Suspense>
      ) : mode === "train" ? (
        <Suspense
          fallback={
            <div className="min-h-screen bg-bg text-fg flex items-center justify-center mono text-xs uppercase tracking-widest">
              Loading 3D Train Preview...
            </div>
          }
        >
          <TrainPreview />
        </Suspense>
      ) : mode === "standard" ? (
        <StandardPortfolioView
          onOpenExpress={() => navigateTo("/")}
          initialHash={targetHash}
        />
      ) : (
        <Suspense
          fallback={
            <TrainLoaderView
              progressPercent={12}
              onOpenStandard={() => navigateTo("/standard")}
            />
          }
        >
          <JourneyHomepage
            onOpenStandard={(sectionHash) => navigateTo("/standard", sectionHash)}
          />
        </Suspense>
      )}
      <Analytics />
    </ThemeProvider>
  );
}

export default App;
