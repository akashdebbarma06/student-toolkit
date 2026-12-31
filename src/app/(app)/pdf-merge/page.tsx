import { tools, toolMetadata } from "@/lib/tools";
import { ToolPage } from "@/components/tools/tool-page";
import { PdfMerge } from "@/components/tools/pdf-tools";

export const metadata = toolMetadata(tools.mergePdf);

export default function Page() {
  return (
    <ToolPage tool={tools.mergePdf}>
      <PdfMerge />
    </ToolPage>
  );
}
