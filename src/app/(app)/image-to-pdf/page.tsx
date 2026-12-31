import { tools, toolMetadata } from "@/lib/tools";
import { ToolPage } from "@/components/tools/tool-page";
import { ImageToPdf } from "@/components/tools/image-to-pdf";

export const metadata = toolMetadata(tools.imagePdf);

export default function Page() {
  return (
    <ToolPage tool={tools.imagePdf}>
      <ImageToPdf />
    </ToolPage>
  );
}
