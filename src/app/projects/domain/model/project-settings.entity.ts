/**
 * Percentages the CEO sets for every project. The surcharges go on top of the
 * materials; the waste only on the aluminium, for the saw and the leftovers
 * of each bar.
 */
export interface ProjectSettings {
  /** Incidents going to the site or installing. */
  riskPercent: number;
  /** The technician's work. */
  laborPercent: number;
  /** The shop's profit. */
  profitPercent: number;
  /** Extra aluminium charged on the metres cut. */
  wastePercent: number;
}

/** Used until the settings arrive, and to fill one the API leaves out. */
export const DEFAULT_PROJECT_SETTINGS: Readonly<ProjectSettings> = {riskPercent: 10, laborPercent: 10, profitPercent: 15, wastePercent: 5};

export const PROJECT_PERCENTS: readonly (keyof ProjectSettings)[] = ['riskPercent', 'laborPercent', 'profitPercent', 'wastePercent'];
