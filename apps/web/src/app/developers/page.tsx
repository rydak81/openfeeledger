import { canonical, origin, repo } from "@/lib/site";
import { ArrowUpRight, Cloud, SquareTerminal, Blocks, ShieldCheck } from "lucide-react";
import { Endpoint } from "@/components/Endpoint";
export const metadata = { ...canonical("/developers"), title: "MCP developer setup | OpenFeeLedger" };
export default function Developers() {
  return (
    <>
      <div className="pageTitle">
        <div>
          <h1>Connect your AI assistant</h1>
          <p>Read-only Model Context Protocol tools for fee and margin estimates.</p>
        </div>
        <a className="btn" href={repo + "#connect-an-ai-assistant"}>
          Setup guide <ArrowUpRight size={16} />
        </a>
      </div>
      <div className="developerGrid">
        <article className="panel">
          <h2>
            <Cloud />
            Streamable HTTP
          </h2>
          <p>
            Enter the MCP URL in a client that supports remote servers. Use a publicly reachable HTTPS
            deployment for hosted assistants.
          </p>
          <Endpoint origin={origin} />
          <p className="privacy">
            <ShieldCheck size={17} />
            This stateless endpoint needs no login. Only submit information you are authorized to share with
            the server and your AI provider. The website calculator and catalog upload run locally without
            calling it.
          </p>
          <h2>
            <SquareTerminal />
            Local stdio
          </h2>
          <p>Clone the repository, run npm ci at the root and point your client at the local script.</p>
          <pre>
            {JSON.stringify(
              {
                mcpServers: {
                  openfeeledger: {
                    command: "node",
                    args: ["/absolute/path/to/openfeeledger/packages/mcp-server/src/server.ts"],
                  },
                },
              },
              null,
              2,
            )}
          </pre>
        </article>
        <article className="panel">
          <h2>
            <Blocks />
            Available tools
          </h2>
          {Object.entries({
            get_fees: "Look up dated fee schedules, category IDs and comparable keys.",
            list_sources:
              "List each marketplace official source URL and verified date. Unpublished fulfillment stays null.",
            calculate_margin: "Estimate one order. Check unconfirmedFields and warnings.",
            compare_marketplaces: "Compare six channels with optional per-channel costs.",
            calculate_target_price:
              "Find a price at or above the current one to meet a target contribution margin.",
            analyze_fee_changes:
              "Estimate Amazon fulfillment changes for up to 100 SKUs per request using your own fees.",
          }).map(([tool, desc]) => (
            <div className="rule" key={tool}>
              <code>{tool}</code>
              <p>{desc}</p>
            </div>
          ))}
          <p>
            Expand a channel on the calculator to see the matching request. All money is in USD. Enter 20 for
            20%.
          </p>
          <p>
            Jewelry comparison example: call <code>compare_marketplaces</code> with{" "}
            <code>{`{"category":"jewelry","salePrice":400}`}</code>. Amazon US and Walmart US use the
            published marginal jewelry schedule, so the referral fee is $57.50 before other costs.
          </p>
          <p>
            Watches comparison example: call <code>compare_marketplaces</code> with{" "}
            <code>{`{"category":"watches","salePrice":2000}`}</code>. Amazon US uses the published marginal
            watches schedule, so the referral fee is $255.00 before other costs.
          </p>
          <p>
            Source lookup example: call <code>list_sources</code> with <code>{`{"marketplace":"etsy"}`}</code>.
            The result includes the official Etsy fees URL and the verified date. An unpublished fulfillment
            default stays null.
          </p>
          <p>
            Related tools:{" "}
            <a className="textLink" href="https://marketplacebeta.com" target="_blank" rel="noreferrer">
              MarketplaceBeta
            </a>{" "}
            and{" "}
            <a className="textLink" href="https://openmakerledger.apps.grok.bot" target="_blank" rel="noreferrer">
              OpenMakerLedger
            </a>
            .
          </p>
        </article>
      </div>
    </>
  );
}
