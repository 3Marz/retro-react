/**
 * Theme settings are a plain object (`useTheme().settings`), but a value can
 * arrive as a scalar, as `{ value }`, or wrapped in an array. These helpers
 * normalise the shapes the dashboard may send.
 */
export function settingString(value: unknown): string | undefined {
  const first = Array.isArray(value) ? value[0] : value;
  const raw =
    typeof first === 'string' ? first : (first as { value?: unknown } | undefined)?.value;
  return typeof raw === 'string' && raw.trim() ? raw.trim() : undefined;
}

export function settingBoolean(value: unknown): boolean {
  const first = Array.isArray(value) ? value[0] : value;
  const raw = (first as { value?: unknown } | undefined)?.value ?? first;
  return raw === true || raw === 'true' || raw === 1 || raw === '1';
}
