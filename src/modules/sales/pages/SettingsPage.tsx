import { FadeIn } from "@/shared/motion";
import { SettingsView } from "../components/settings";
import { getSettings } from "../services";

export async function SettingsPage() {
  const { settings, priceList } = await getSettings();
  return (
    <FadeIn>
      <SettingsView settings={settings} priceList={priceList} />
    </FadeIn>
  );
}
