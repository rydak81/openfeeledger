import { canonical } from "@/lib/site";
import FeeCalculatorClient from "@/components/FeeCalculatorClient";

export const metadata = canonical("/");
export default function HomePage() {
  return <FeeCalculatorClient />;
}
