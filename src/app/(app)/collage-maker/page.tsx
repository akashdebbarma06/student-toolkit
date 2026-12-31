import { tools, toolMetadata } from "@/lib/tools";
import { ToolPage } from "@/components/tools/tool-page";
import { CollageMaker } from "@/components/tools/collage-maker";

export const metadata = toolMetadata(tools.collage);

export default function Page() {
  return (
    <ToolPage tool={tools.collage}>
      <CollageMaker />
    </ToolPage>
  );
}
