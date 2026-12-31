import { Policy } from "@/components/layout/policy";

export const metadata = {
  title: "Terms of use - Student Toolkit",
  description: "The terms for using the free Student Toolkit website.",
};

export default function Page() {
  return (
    <Policy title="Terms of use" sections={[
      [
        "What you receive",
        "Student Toolkit provides free online utilities. Results are available through your browser. There is no shipment, subscription or payment. You can use the tools without signing in. An account enables saved profiles and template sync.",
      ],
      [
        "Your coursework",
        "Keep ownership of your own content. Use names, logos, images and documents only with permission. Do not impersonate anyone, forge approval, misuse personal information, disrupt the site or submit unlawful content. If you are under 18, involve a parent or guardian before sharing personal details.",
      ],
      [
        "Check before submitting",
        "Institution names identify editable starting layouts. They do not imply endorsement. Check dates, spellings, page size, image quality and your department’s rules before submission. Keep original files and save a copy of your results. Browser storage can be cleared and services can go offline.",
      ],
      [
        "Ending use and resolving problems",
        "You may stop using the site at any time. Remove saved templates or delete your account in Settings, then clear browser data. Contact us about errors or disputes. These terms preserve your rights under applicable law in India.",
      ],
    ]} />
  );
}
