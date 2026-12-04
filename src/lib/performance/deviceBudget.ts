type DeviceHints = {
  connection?: { saveData?: boolean; effectiveType?: string };
  deviceMemory?: number;
  hardwareConcurrency?: number;
};

/** Only gates optional/speculative work, never user-requested navigation or API data. */
export function shouldAvoidSpeculativeWork(
  hints: DeviceHints | undefined = typeof navigator === "undefined"
    ? undefined
    : (navigator as Navigator & DeviceHints),
): boolean {
  if (!hints) return false;
  return Boolean(
    hints.connection?.saveData ||
    /^(slow-2g|2g|3g)$/.test(hints.connection?.effectiveType ?? "") ||
    (typeof hints.deviceMemory === "number" && hints.deviceMemory > 0 && hints.deviceMemory <= 2) ||
    (typeof hints.hardwareConcurrency === "number" && hints.hardwareConcurrency > 0 && hints.hardwareConcurrency <= 2)
  );
}
