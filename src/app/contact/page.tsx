import { Policy } from "@/components/layout/policy";

export const metadata = {
  title: "Contact Student Toolkit - Student Toolkit",
  description: "Support, business details, privacy requests and grievance contact.",
};

export default function Page() {
  return (
    <Policy title="Contact Student Toolkit" sections={[
      [
        "Help with a tool",
        "Tell us the tool name, browser, device and what happened. Leave out student IDs, private files, passwords and payment details. For a privacy request, use your account email where possible and describe the change you need.",
      ],
      [
        "Business details",
        "The legal name of the operator is [AKASH FILLS]. The registered or principal business address in India is [AKASH FILLS]. The support phone number is [AKASH FILLS] and support hours in IST are [AKASH FILLS].",
      ],
      [
        "Grievance contact",
        "The designated contact’s name and role are [AKASH FILLS]. The grievance email and phone number are [AKASH FILLS]. Use the support email below with the subject “Privacy grievance” to raise a concern. The response period is [AKASH FILLS].",
      ],
    ]} />
  );
}
