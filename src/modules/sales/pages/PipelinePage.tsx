import { FadeIn } from "@/shared/motion";
import { PipelineBoard } from "../components/pipeline";
import { getPipelineData } from "../services";

export async function PipelinePage() {
  const data = await getPipelineData();
  return (
    <FadeIn>
      <PipelineBoard data={data} />
    </FadeIn>
  );
}
