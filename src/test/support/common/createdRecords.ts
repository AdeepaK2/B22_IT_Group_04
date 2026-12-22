// Area: SHARED (all modules). Records created during a scenario, so clean-up removes only those.
// Track successful inserts explicitly. Mocha can retain aliases from earlier scenarios.
export interface CreatedRecords {
  plants: number[];
  categories: number[];
}

let current: CreatedRecords | undefined;

export function startTracking(): void {
  current = { plants: [], categories: [] };
}

export function recordCreated(kind: keyof CreatedRecords, id: number): void {
  current?.[kind].push(id);
}

export function finishTracking(): CreatedRecords | undefined {
  const records = current;
  current = undefined;
  return records;
}
