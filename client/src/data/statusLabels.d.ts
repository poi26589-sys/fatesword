export const STATUS_LABELS: Readonly<Record<string, (value: any) => string>>;
export function statusPills(statuses: Record<string, unknown> | null | undefined): { key: string; label: string }[];
