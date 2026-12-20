// The challenge tools (the professional card at /challenge-tools/card and the mirror at /challenge-tools/letter) are
// open only while a challenge is running. Each tool has the moment it closes (Israel time); after it, anyone who
// opens the link sees "the challenge has ended" and the way to the next one (the admin still gets the tools, to test
// and look). null = closed. For the next round, set a new closing time on its first day.
//
// This closes the PAGES. The edge function behind them (challenge-tool-generate) still answers a signed-in
// request that bypasses the page; closing it too is a separate deploy.
export const CHALLENGE_TOOLS_CLOSE_AT: Record<"card" | "letter", string | null> = {
  // December round (20-24.12.2026): the card opens on the first day and closes five days later.
  card: "2026-12-25T09:00:00+02:00",
  // The mirror (day 2) closes on the evening of 23.12.2026.
  letter: "2026-12-23T23:59:00+02:00",
};

export const challengeToolOpen = (tool: "card" | "letter", now: Date = new Date()): boolean => {
  const at = CHALLENGE_TOOLS_CLOSE_AT[tool];
  return !!at && now.getTime() < new Date(at).getTime();
};

// The next round, as shown on the "ended" page (null = not set yet: the page says a new round will be announced).
// The landing page /challenge holds the full details and the sign-up.
export const NEXT_CHALLENGE: { dates: string; workshop: string; landingPath: string } | null = null;
export const CHALLENGE_LANDING_PATH = "/challenge";
