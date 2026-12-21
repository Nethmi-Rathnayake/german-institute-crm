import { useLayoutEffect, useState } from "react";

/**
 * Next.js keeps visited pages alive. Use the result as the `key` of a form to get a
 * new one after each visit, which drops cancelled changes and private data.
 */
export function useVisit() {
  const [visit, setVisit] = useState(0);
  useLayoutEffect(() => () => setVisit((previous) => previous + 1), []);
  return visit;
}
