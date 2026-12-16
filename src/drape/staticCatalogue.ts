// The standalone build replaces this table with one lazy import per draft.
// Development always uses the current live pattern.
export const catalogue: Record<string, () => Promise<{ default: string }>> = {};
