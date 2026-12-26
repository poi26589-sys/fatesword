export function runSummary(player: unknown): {
  turns: number;
  fusions: number;
  level: number;
};
export function shareText(input: {
  className: string;
  evil?: boolean;
  player: unknown;
  url?: string;
  /** Title of the ending this run reached. */
  endingTitle?: string;
}): string;
