export interface ExtractInput { body: string; sentAt: string; participants: string[]; }
export interface ExtractedCommitment {
  promisorLabel: string; promiseeLabel: string;
  action: string; object?: string;
  dueAt?: string; confidence: number; quote: string;
}
export interface LLMProvider {
  extractCommitments(input: ExtractInput): Promise<ExtractedCommitment[]>;
}
