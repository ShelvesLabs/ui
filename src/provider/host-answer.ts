/** What a host answers when asked to open something. Only an `ok` that is false refuses: nothing at
 *  all, or a bare false, counts as opened. */
interface HostAnswer {
  ok?: unknown;
  close?: () => void;
}

/** Asks the host to open something: its answer, or null when it refuses or throws. */
export function askHost(open: () => unknown): HostAnswer | null {
  try {
    const answer = Object(open()) as HostAnswer;
    return answer.ok === false ? null : answer;
  } catch {
    return null;
  }
}
