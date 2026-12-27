import LegalDoc from "@/components/native/LegalDoc";
import type { PageProps } from "@/components/native/HomePage";

export default function PrivacyPage({ content, config }: PageProps) {
  return <LegalDoc content={content} config={config} />;
}
