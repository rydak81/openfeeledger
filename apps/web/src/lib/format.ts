const formatter = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
export const usd = (n: number | null) => (n === null ? "Unknown" : formatter.format(n));
export const pct = (n: number | null) => (n === null ? "—" : n.toFixed(2) + "%");
export function downloadCsv(filename: string, text: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["\uFEFF", text], { type: "text/csv;charset=utf-8" }));
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
