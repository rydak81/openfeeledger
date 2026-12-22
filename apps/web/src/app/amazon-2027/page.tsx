import { canonical } from "@/lib/site";
import { amazonNotice } from "@shared/fee-engine/impact";
import Analyzer from "@/components/Analyzer";
import { ArrowUpRight } from "lucide-react";
export const metadata = {
  ...canonical("/amazon-2027"),
  title: "2027 Amazon Margin Impact Analyzer | OpenFeeLedger",
  description:
    "Compare old and new US FBA fulfillment charges across your SKUs, estimate monthly impact and calculate target prices locally.",
};
export default function Page() {
  return (
    <>
      <div className="pageTitle">
        <div>
          <h1>2027 Amazon Margin Impact Analyzer</h1>
          <p>Find SKUs that fall below your margin target when US FBA fees change.</p>
        </div>
        <a className="btn" href={amazonNotice} target="_blank" rel="noreferrer">
          Amazon announcement <ArrowUpRight size={16} />
        </a>
      </div>
      <Analyzer />
    </>
  );
}
