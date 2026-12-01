import { auditUrl, printReport } from './audit.js';
import type { AuditOptions, AuditReport } from './types.js';

export async function watchAudit(
  options: AuditOptions & { intervalMs?: number },
  onReport?: (report: AuditReport) => void,
): Promise<never> {
  const intervalMs = Math.max(2_000, options.intervalMs ?? 8_000);
  console.error(`Phantasm watch — every ${intervalMs}ms → ${options.url}`);
  console.error('Ctrl+C to stop');

  // eslint-disable-next-line no-constant-condition
  while (true) {
    try {
      const report = await auditUrl({ ...options, overlay: false });
      printReport(report);
      onReport?.(report);
    } catch (err) {
      console.error(err instanceof Error ? err.message : String(err));
    }
    await new Promise((r) => setTimeout(r, intervalMs));
  }
}
