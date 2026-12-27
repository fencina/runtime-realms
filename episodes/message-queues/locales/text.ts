/**
 * The words of the episode, for one language. `code` in backticks is shown as code, and `{name}` is
 * replaced by a fact from the recording (see story/facts.ts).
 */
export interface EpisodeText {
  title: string;
  summary: string;
  introduction: string[];
  /** By experiment id, in the order of story/experiments.ts. */
  experiments: Record<string, ExperimentText>;
  analogy: {
    heading: string;
    introduction: string;
    columns: [string, string];
    rows: [string, string][];
    limitsHeading: string;
    limits: string[];
  };
  sections: { heading: string; paragraphs: string[]; points?: string[] }[];
  lab: { heading: string; introduction: string };
  references: { heading: string; links: { label: string; url: string }[] };
}

export interface ExperimentText {
  name: string;
  question: string;
  steps: Record<string, StepText>;
}

export interface StepText {
  title: string;
  /** What a character says. The speaker is a customer or a cashier of the recording. */
  line?: { speaker: string; text: string };
  paragraphs: string[];
}
