const PREFIX = "pitch.opening.";

export function openingStorageKey(pitchId: string): string {
  return `${PREFIX}${pitchId}`;
}

export function stashOpeningText(pitchId: string, text: string): void {
  sessionStorage.setItem(openingStorageKey(pitchId), text);
}

export function takeOpeningText(pitchId: string): string | null {
  const key = openingStorageKey(pitchId);
  const value = sessionStorage.getItem(key);
  if (value) {
    sessionStorage.removeItem(key);
  }
  return value;
}