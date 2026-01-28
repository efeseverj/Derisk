// TOPSIS (Technique for Order of Preference by Similarity to Ideal Solution)
export interface TOPSISInput {
  alternatives: string[]; // ["FM1", "FM2", "FM3"]
  criteria_weights: number[]; // [0.4, 0.3, 0.3] - normalized
  decision_matrix: number[][]; // [[7,5,3], [8,6,4], ...]
  benefit_criteria?: boolean[]; // [true, true, false] - true=benefit, false=cost
}

export interface TOPSISResult {
  method: "TOPSIS";
  alternatives: string[];
  scores: number[]; // Closeness coefficient (0-1)
  ranking: Array<{ name: string; score: number; rank: number }>;
  ideal_positive: number[];
  ideal_negative: number[];
  computed_at: string;
}

export function calculateTOPSIS(input: TOPSISInput): TOPSISResult {
  const { alternatives, criteria_weights, decision_matrix, benefit_criteria } = input;
  
  const n = alternatives.length; // number of alternatives
  const m = criteria_weights.length; // number of criteria

  if (decision_matrix.length !== n || decision_matrix[0].length !== m) {
    throw new Error("Decision matrix dimensions mismatch");
  }

  // Default: all criteria are benefit (higher is better)
  const isBenefit = benefit_criteria || Array(m).fill(true);

  // Step 1: Normalize decision matrix (vector normalization)
  const normalized: number[][] = [];
  for (let j = 0; j < m; j++) {
    let sumSquares = 0;
    for (let i = 0; i < n; i++) {
      sumSquares += decision_matrix[i][j] ** 2;
    }
    const denom = Math.sqrt(sumSquares);
    
    for (let i = 0; i < n; i++) {
      if (!normalized[i]) normalized[i] = [];
      normalized[i][j] = denom === 0 ? 0 : decision_matrix[i][j] / denom;
    }
  }

  // Step 2: Weighted normalized matrix
  const weighted: number[][] = [];
  for (let i = 0; i < n; i++) {
    weighted[i] = [];
    for (let j = 0; j < m; j++) {
      weighted[i][j] = normalized[i][j] * criteria_weights[j];
    }
  }

  // Step 3: Determine ideal positive (A+) and ideal negative (A-)
  const idealPositive: number[] = [];
  const idealNegative: number[] = [];

  for (let j = 0; j < m; j++) {
    const values = weighted.map(row => row[j]);
    if (isBenefit[j]) {
      idealPositive[j] = Math.max(...values);
      idealNegative[j] = Math.min(...values);
    } else {
      idealPositive[j] = Math.min(...values);
      idealNegative[j] = Math.max(...values);
    }
  }

  // Step 4: Calculate separation measures
  const distancePositive: number[] = [];
  const distanceNegative: number[] = [];

  for (let i = 0; i < n; i++) {
    let sumPosSquares = 0;
    let sumNegSquares = 0;
    for (let j = 0; j < m; j++) {
      sumPosSquares += (weighted[i][j] - idealPositive[j]) ** 2;
      sumNegSquares += (weighted[i][j] - idealNegative[j]) ** 2;
    }
    distancePositive[i] = Math.sqrt(sumPosSquares);
    distanceNegative[i] = Math.sqrt(sumNegSquares);
  }

  // Step 5: Calculate closeness coefficient (relative closeness to ideal solution)
  const scores: number[] = [];
  for (let i = 0; i < n; i++) {
    const denom = distancePositive[i] + distanceNegative[i];
    scores[i] = denom === 0 ? 0 : distanceNegative[i] / denom;
  }

  // Step 6: Rank alternatives
  const ranking = alternatives.map((name, i) => ({
    name,
    score: scores[i],
    rank: 0,
  }));

  ranking.sort((a, b) => b.score - a.score); // descending order
  ranking.forEach((item, index) => {
    item.rank = index + 1;
  });

  return {
    method: "TOPSIS",
    alternatives,
    scores,
    ranking,
    ideal_positive: idealPositive,
    ideal_negative: idealNegative,
    computed_at: new Date().toISOString(),
  };
}
