/** What a host answers when asked to open something; nothing at all counts as opened. */
interface HostAnswer {
  ok?: unknown;
  close?: () => void;
}

/** Asks the host to open something: its answer, or null when it refuses or throws. */
export function askHost(open: () => unknown): HostAnswer | null {
  try {
    const answer = (open() ?? {}) as HostAnswer;
    return answer.ok === false ? null : answer;
  } catch {
    return null;
  }
}
