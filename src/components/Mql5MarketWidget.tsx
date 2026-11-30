export default function Mql5MarketWidget() {
  return (
    <div className="w-full overflow-hidden rounded-xl border border-border bg-surface">
      <iframe
        style={{ width: "100%", border: 0 }}
        height="520"
        title="MQL5 Market — Top Expert Advisors"
        src="https://www.mql5.com/en/market/widget?mt=5&category=expert&count=28&totalcount=200&fw=html"
        loading="lazy"
      />
      <p className="mt-2 text-center text-xs text-muted-foreground">
        Live from{" "}
        <a
          href="https://www.mql5.com/en/market"
          target="_blank"
          rel="noopener noreferrer"
          className="underline hover:text-foreground"
        >
          MQL5 Programs Market
        </a>{" "}
        — available on Top10EA
      </p>
    </div>
  );
}
