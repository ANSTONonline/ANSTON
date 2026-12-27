import LegalPage from "../components/legal-page";
import { pageTitle } from "../components/info-page";
import { refundPolicy } from "@/lib/legal";

export const generateMetadata = () => pageTitle("refunds");

export default function Page() {
  return <LegalPage doc={refundPolicy} page="refunds" />;
}
