// AHP (Analytic Hierarchy Process)
export interface AHPInput {
  criteria: string[]; // ["Cost", "Quality", "Delivery"]
  pairwise_matrix: number[][]; // NxN matrix of pairwise comparisons (aij = criterion i vs j)
}

export interface AHPResult {
  method: "AHP";
  criteria: string[];
  weights: number[]; // Normalized weights
  consistency_ratio: number; // CR
  consistency_index: number; // CI
  lambda_max: number; // Maximum eigenvalue
  is_consistent: boolean; // CR < 0.1
  computed_at: string;
}

// Random Index values for different matrix sizes (n=1 to 10)
const RI_VALUES = [0, 0, 0.58, 0.90, 1.12, 1.24, 1.32, 1.41, 1.45, 1.49];

export function calculateAHP(input: AHPInput): AHPResult {
  const { criteria, pairwise_matrix } = input;
  const n = criteria.length;

  if (pairwise_matrix.length !== n || pairwise_matrix[0].length !== n) {
    throw new Error("Pairwise matrix must be NxN");
  }

  // Validate reciprocal property: aij * aji = 1
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const product = pairwise_matrix[i][j] * pairwise_matrix[j][i];
      if (Math.abs(product - 1) > 0.01) {
        console.warn(`Warning: Reciprocal property violated at (${i},${j}): ${product}`);
      }
    }
  }

  // Step 1: Calculate weights using geometric mean method (row-wise)
  const geometricMeans: number[] = [];
  for (let i = 0; i < n; i++) {
    let product = 1;
    for (let j = 0; j < n; j++) {
      product *= pairwise_matrix[i][j];
    }
    geometricMeans[i] = Math.pow(product, 1 / n);
  }

  // Normalize geometric means to get weights
  const sumGM = geometricMeans.reduce((sum, val) => sum + val, 0);
  const weights = geometricMeans.map(gm => gm / sumGM);

  // Step 2: Calculate lambda_max (maximum eigenvalue approximation)
  const weightedSum: number[] = Array(n).fill(0);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      weightedSum[i] += pairwise_matrix[i][j] * weights[j];
    }
  }

  let lambdaMax = 0;
  for (let i = 0; i < n; i++) {
    lambdaMax += weightedSum[i] / weights[i];
  }
  lambdaMax /= n;

  // Step 3: Calculate Consistency Index (CI)
  const CI = (lambdaMax - n) / (n - 1);

  // Step 4: Calculate Consistency Ratio (CR)
  const RI = n > 0 && n <= 10 ? RI_VALUES[n - 1] : 1.49;
  const CR = RI === 0 ? 0 : CI / RI;

  return {
    method: "AHP",
    criteria,
    weights,
    consistency_ratio: CR,
    consistency_index: CI,
    lambda_max: lambdaMax,
    is_consistent: CR < 0.1,
    computed_at: new Date().toISOString(),
  };
}

// Helper: Parse pairwise matrix from string input
// Format: "1,3,5\n0.33,1,2\n0.2,0.5,1"
export function parsePairwiseMatrix(text: string): number[][] {
  const lines = text.trim().split("\n").filter(l => l.trim());
  const matrix: number[][] = [];
  
  for (const line of lines) {
    const values = line.split(/[,\s]+/).map(v => parseFloat(v.trim()));
    if (values.some(isNaN)) {
      throw new Error("Invalid pairwise matrix: non-numeric values found");
    }
    matrix.push(values);
  }

  const n = matrix.length;
  if (matrix.some(row => row.length !== n)) {
    throw new Error("Pairwise matrix must be square (NxN)");
  }

  return matrix;
}
