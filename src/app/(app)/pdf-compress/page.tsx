import { tools, toolMetadata } from "@/lib/tools";
import { ToolPage } from "@/components/tools/tool-page";
import { PdfCompress } from "@/components/tools/pdf-tools";

export const metadata = toolMetadata(tools.compressPdf);

export default function Page() {
  return (
    <ToolPage tool={tools.compressPdf}>
      <PdfCompress />
    </ToolPage>
  );
}
