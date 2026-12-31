import { tools, toolMetadata } from "@/lib/tools";
import { ToolPage } from "@/components/tools/tool-page";
import { ImageCompressor } from "@/components/tools/image-compressor";

export const metadata = toolMetadata(tools.compressImage);

export default function Page() {
  return (
    <ToolPage tool={tools.compressImage}>
      <ImageCompressor />
    </ToolPage>
  );
}
