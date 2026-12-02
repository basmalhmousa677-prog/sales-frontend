import { FadeIn } from "@/shared/motion";
import { ForecastView } from "../components/forecast";
import { FeatureGate } from "../components/shared/FeatureGate";
import { getForecast } from "../services";

export async function ForecastPage() {
  const forecast = await getForecast();
  return (
    <FeatureGate feature="sales.forecast">
      <FadeIn>
        <ForecastView forecast={forecast} />
      </FadeIn>
    </FeatureGate>
  );
}
