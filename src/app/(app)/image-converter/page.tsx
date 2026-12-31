import { tools, toolMetadata } from "@/lib/tools";
import { ToolPage } from "@/components/tools/tool-page";
import { ImageConverter } from "@/components/tools/image-converter";

export const metadata = toolMetadata(tools.convertImage);

export default function Page() {
  return (
    <ToolPage tool={tools.convertImage}>
      <ImageConverter />
    </ToolPage>
  );
}
