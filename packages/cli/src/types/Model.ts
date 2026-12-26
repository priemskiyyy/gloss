import type { Task } from "src/types/Task";

/**
 * Whatever can translate. It gives the words back by the ids of the texts.
 *
 * What it gets wrong or leaves out is asked for once more, with the reasons.
 */
export type Model = (task: Task) => Promise<{ [id: string]: string }>;
