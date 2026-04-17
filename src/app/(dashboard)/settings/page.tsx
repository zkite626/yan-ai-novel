import { getCommonModels } from "@/lib/providers/factory";
import { getModelSettings } from "@/lib/server/model-settings-service";

import { ModelSettingsPanel } from "@/components/model-settings-panel";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const settings = await getModelSettings();
  const commonModels = getCommonModels();
  
  const noiseBg = `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)' opacity='0.04'/%3E%3C/svg%3E")`;

  return (
    <main 
      className="relative flex min-h-full w-full flex-col px-4 py-8 pb-24 text-foreground bg-background"
      style={{ backgroundImage: noiseBg }}
    >
      <div className="mx-auto w-full max-w-4xl">
        <section className="relative overflow-hidden rounded-2xl border border-stone-200/60 bg-white/70 p-6 shadow-sm backdrop-blur-md">
          {/* Subtle top glare */}
          <div className="absolute top-0 inset-x-0 h-12 bg-gradient-to-b from-stone-50/50 to-transparent pointer-events-none" />
          
          <div className="relative z-10 flex flex-col gap-6">
            <ModelSettingsPanel initialSettings={settings} commonModels={commonModels} />
          </div>
        </section>
      </div>
    </main>
  );
}
