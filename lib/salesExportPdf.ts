import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';
import { format } from 'date-fns';
import { formatLong } from '@/lib/calendar';
import { formatPesos } from '@/lib/money';
import {
  currentMonthKey,
  monthLabel,
  type MonthlySales,
} from '@/lib/salesExport';
import type { StorePermit } from '@/types/storePermits.types';

export interface SalesExportInput {
  storeName: string;
  rows: MonthlySales[];
  permits: StorePermit[];
  now?: Date;
}

const escapeHtml = (v: string) =>
  v
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/** Monthly cash sales plus the permits on file; no photos, no utang, and no claim of being an official receipt. */
export function buildSalesExportHtml({
  storeName,
  rows,
  permits,
  now = new Date(),
}: SalesExportInput): string {
  const first = rows[0];
  const last = rows[rows.length - 1];
  const period = first && last ? `${monthLabel(first.month)} to ${monthLabel(last.month)}` : '';
  const partial = last?.month === currentMonthKey(now);
  const total = rows.reduce((s, r) => s + r.total, 0);
  const count = rows.reduce((s, r) => s + r.count, 0);

  const salesRows = rows
    .map(
      (r) => `<tr>
        <td>${escapeHtml(monthLabel(r.month))}${r.month === currentMonthKey(now) ? ' (so far)' : ''}</td>
        <td class="num">${r.count}</td>
        <td class="num">${formatPesos(r.total)}</td>
      </tr>`,
    )
    .join('');

  const permitRows = permits
    .map(
      (p) => `<tr>
        <td>${escapeHtml(p.name)}</td>
        <td>${p.permitNumber ? escapeHtml(p.permitNumber) : '--'}</td>
        <td>${p.expiresOn ? escapeHtml(formatLong(p.expiresOn) ?? p.expiresOn) : '--'}</td>
      </tr>`,
    )
    .join('');

  return `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>Sales Summary - ${escapeHtml(storeName)}</title>
    <style>
      body { font-family: Arial, sans-serif; color: #111; margin: 0; padding: 24px; font-size: 13px; }
      h1 { font-size: 20px; margin: 0 0 4px 0; }
      h2 { font-size: 15px; margin: 22px 0 6px 0; }
      .meta { color: #444; margin-bottom: 8px; }
      table { width: 100%; border-collapse: collapse; }
      th { text-align: left; font-size: 11px; border-bottom: 2px solid #111; padding: 6px 4px; }
      td { padding: 6px 4px; border-bottom: 1px solid #ccc; }
      .num { text-align: right; white-space: nowrap; }
      .total td { font-weight: bold; border-top: 2px solid #111; border-bottom: none; }
      .note { margin-top: 14px; font-size: 11px; color: #444; }
    </style>
  </head>
  <body>
    <h1>${escapeHtml(storeName)}</h1>
    <div class="meta">Monthly sales summary, ${escapeHtml(period)}<br />Prepared ${format(now, 'MMMM d, yyyy')}</div>
    <table>
      <thead><tr><th>Month</th><th class="num">Sales count</th><th class="num">Cash sales</th></tr></thead>
      <tbody>${salesRows}</tbody>
      <tfoot><tr class="total"><td>Total</td><td class="num">${count}</td><td class="num">${formatPesos(total)}</td></tr></tfoot>
    </table>
    <p class="note">Cash sales only. Utang (credit) is not counted as a sale until it is paid.${partial ? ' The latest month is not finished yet.' : ''}</p>
    ${
      permitRows
        ? `<h2>Permits on file</h2>
    <table>
      <thead><tr><th>Permit</th><th>Number</th><th>Expires</th></tr></thead>
      <tbody>${permitRows}</tbody>
    </table>`
        : ''
    }
    <p class="note">Prepared from the store's own records in the SariSari app. This is not an official receipt or a tax filing.</p>
  </body>
</html>`;
}

/** Renders the summary to a PDF and opens the native share sheet; false when it could not be shared. */
export async function shareSalesExportPdf(
  input: SalesExportInput,
): Promise<boolean> {
  try {
    const { uri } = await Print.printToFileAsync({
      html: buildSalesExportHtml(input),
      base64: false,
    });
    const pdf = new File(
      Paths.cache,
      `SariSari_Sales_${format(input.now ?? new Date(), 'yyyyMMdd')}.pdf`,
    );
    await new File(uri).copy(pdf);

    if (!(await Sharing.isAvailableAsync())) return false;
    await Sharing.shareAsync(pdf.uri, {
      mimeType: 'application/pdf',
      dialogTitle: 'Sales summary',
      UTI: 'com.adobe.pdf',
    });
    try {
      if (pdf.exists) pdf.delete();
    } catch {
      // ignore
    }
    return true;
  } catch (error) {
    console.error('Failed to generate or share sales summary PDF:', error);
    return false;
  }
}
