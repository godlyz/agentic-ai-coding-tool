import LegalPage from "./LegalPage";
import type { NativeRouteProps } from "./registry";
export default function PrivacyPage(p: NativeRouteProps) { return <LegalPage {...p} backHref="/" backKey="filterAction" />; }
