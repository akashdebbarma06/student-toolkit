import { Policy } from "@/components/layout/policy";

export const metadata = {
  title: "Refund and cancellation policy - Student Toolkit",
  description: "How cancellations and unexpected charges are handled for this free service.",
};

export default function Page() {
  return (
    <Policy title="Refund and cancellation policy" sections={[
      [
        "No paid orders",
        "All current tools are free. Student Toolkit takes no payments, orders or subscriptions and ships no physical goods. There is no fee to refund, recurring charge to cancel or refund processing period for these tools.",
      ],
      [
        "Stopping a task",
        "Close the tab to stop using a tool. Remove local drafts by clearing site data. You can delete a saved template separately or close your account from Settings. Deleting an account does not remove files already downloaded.",
      ],
      [
        "Unexpected charges",
        "If a statement shows a charge using our name, contact your bank or payment provider promptly. Email support with the date, amount and a masked transaction reference so we can investigate. Never send card details, passwords, PINs or one-time codes. This policy does not restrict statutory rights.",
      ],
    ]} />
  );
}
