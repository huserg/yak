// Next environment in the list, wrapping around at the end. Returns null when
// there is nowhere to go (a single environment, or none), so the caller can
// simply do nothing. An unknown active id lands on the first environment.
export function nextEnvId<T extends { id: string }>(
  envs: T[],
  activeId: string | null,
): string | null {
  if (envs.length < 2) return null;
  const index = envs.findIndex((env) => env.id === activeId);
  const next = envs[(index + 1) % envs.length];
  return next && next.id !== activeId ? next.id : null;
}
