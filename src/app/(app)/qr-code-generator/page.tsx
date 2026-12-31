import { tools, toolMetadata } from "@/lib/tools";
import { ToolPage } from "@/components/tools/tool-page";
import { QrGenerator } from "@/components/tools/qr-code-generator";

export const metadata = toolMetadata(tools.qr);

export default function Page() {
  return (
    <ToolPage tool={tools.qr}>
      <QrGenerator />
    </ToolPage>
  );
}
