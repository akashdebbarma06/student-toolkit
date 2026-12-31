import { tools, toolMetadata } from "@/lib/tools";
import { ToolPage } from "@/components/tools/tool-page";
import { PdfSplit } from "@/components/tools/pdf-tools";

export const metadata = toolMetadata(tools.splitPdf);

export default function Page() {
  return (
    <ToolPage tool={tools.splitPdf}>
      <PdfSplit />
    </ToolPage>
  );
}
