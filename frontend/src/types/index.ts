export type Outcome = "genuine" | "counterfeit";
export type Scan = {
  id: string;
  date: number;
  amount: number;
  result: Outcome;
  confidence: number;
  ms: number;
  features: number[];
  demo: true;
};
export type Input = { front?: Blob; back?: Blob; outcome: Outcome };
