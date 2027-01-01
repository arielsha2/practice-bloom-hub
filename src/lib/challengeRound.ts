// The challenge tools (the professional card at /challenge-tools/card and the mirror at /challenge-tools/letter) are
// open only while a challenge is running. Each tool has the moments it opens and closes (Israel time); outside them, anyone who
// opens the link sees "the challenge has ended" and the way to the next one (the admin still gets the tools, to test
// and look). null = closed. For the next round, set its opening and closing times.
//
// This closes the PAGES. The edge function behind them (challenge-tool-generate) still answers a signed-in
// request that bypasses the page; closing it too is a separate deploy.
export const CHALLENGE_TOOLS_OPEN: Record<"card" | "letter", { from: string; until: string } | null> = {
  // January round (24-28.1.2027): open from the start of the first day to the end of the last one.
  card: { from: "2027-01-24T00:00:00+02:00", until: "2027-01-29T00:00:00+02:00" },
  // The mirror (day 2) was closed early, on 22.12.2026, at Eliana's request.
  letter: null,
};

export const challengeToolOpen = (tool: "card" | "letter", now: Date = new Date()): boolean => {
  const open = CHALLENGE_TOOLS_OPEN[tool];
  const t = now.getTime();
  return !!open && t >= new Date(open.from).getTime() && t < new Date(open.until).getTime();
};

// The next round, as shown on the "ended" page (null = not set yet: the page says a new round will be announced).
// The landing page /challenge holds the full details and the sign-up.
export const NEXT_CHALLENGE: { dates: string; workshop: string; landingPath: string } | null = null;
export const CHALLENGE_LANDING_PATH = "/challenge";
