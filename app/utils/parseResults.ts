// Parse and extract relevant information from resultsJson based on method
export type ParsedResults =
  | {
      type: "rpn";
      value: number;
      display: string;
    }
  | {
      type: "topsis";
      display: string;
      raw: any;
    }
  | {
      type: "ahp";
      display: string;
      raw: any;
    }
  | {
      type: "pf_vikor";
      display: string;
      raw: any;
    }
  | {
      type: "not_computed";
      display: string;
    };

// Method-specific badge colors
export function getMethodBadgeColor(method: string): string {
  switch (method) {
    case "RPN":
      return "#8b5cf6"; // Violet
    case "TOPSIS":
      return "#3b82f6"; // Blue
    case "AHP":
      return "#f97316"; // Orange
    case "PF_VIKOR":
      return "#ec4899"; // Pink
    default:
      return "#6b7280"; // Gray
  }
}

export function getRPNColor(rpn: number) {
  if (rpn <= 1) return "#00FF00";
  if (rpn <= 250) {
    const t = (rpn - 1) / 249;
    const r = Math.round(0 + (255 - 0) * t);
    const g = Math.round(255 + (69 - 255) * t);
    const b = 0;
    return `rgb(${r}, ${g}, ${b})`;
  } else {
    const t = Math.min((rpn - 250) / 750, 1);
    const r = 255;
    const g = Math.round(69 + (0 - 69) * t);
    const b = 0;
    return `rgb(${r}, ${g}, ${b})`;
  }
}

export function parseResults(method: string, resultsJson: string | null): ParsedResults {
  if (!resultsJson) {
    return { type: "not_computed", display: "Not computed" };
  }

  try {
    const data = JSON.parse(resultsJson);

    if (method === "RPN") {
      const rpnValue = data.rpn || 0;
      return {
        type: "rpn",
        value: rpnValue,
        display: `RPN: ${rpnValue}`,
      };
    }

    if (method === "TOPSIS") {
      // New simple format: { method: "TOPSIS", score: 0.75, ... }
      if (data.method === "TOPSIS" && data.score !== undefined) {
        return {
          type: "topsis",
          display: `Score: ${Number(data.score).toFixed(3)}`,
          raw: data,
        };
      }

      // Old format with ranking
      if (data.ranking && Array.isArray(data.ranking)) {
        const top = data.ranking[0];
        if (top && top.name && top.score !== undefined) {
          return {
            type: "topsis",
            display: `Top: ${top.name} (${Number(top.score).toFixed(3)})`,
            raw: data,
          };
        }
      }

      return { type: "topsis", display: "Computed", raw: data };
    }

    if (method === "AHP") {
      // New simple format: { method: "AHP", score: 0.65, consistency_ratio: 0.05, ... }
      if (data.method === "AHP") {
        const cr = data.consistency_ratio !== undefined ? data.consistency_ratio : null;
        const score = data.score !== undefined ? data.score : null;
        const isConsistent = data.is_consistent !== undefined ? data.is_consistent : cr !== null && cr < 0.1;

        const parts = [];
        if (score !== null) {
          parts.push(`Score: ${Number(score).toFixed(3)}`);
        }
        if (cr !== null) {
          const consistentMark = isConsistent ? "✓" : "✗";
          parts.push(`CR: ${Number(cr).toFixed(3)} ${consistentMark}`);
        }

        if (parts.length > 0) {
          return {
            type: "ahp",
            display: parts.join(" | "),
            raw: data,
          };
        }
      }

      // Old format
      if (data.consistency_ratio !== undefined) {
        const cr = Number(data.consistency_ratio).toFixed(3);
        const isConsistent = data.is_consistent ? "✓" : "✗";
        const maxIndex = data.weights?.indexOf(Math.max(...(data.weights || [0]))) || 0;
        const topCriterion = data.criteria?.[maxIndex] || "N/A";
        return {
          type: "ahp",
          display: `CR: ${cr} ${isConsistent} | Top: ${topCriterion}`,
          raw: data,
        };
      }

      return { type: "ahp", display: "Computed", raw: data };
    }

    if (method === "PF_VIKOR") {
      // Check variants of q score
      const qVal = data.q_score ?? data.q_index ?? data.q_value;
      if (qVal !== undefined) {
        return {
          type: "pf_vikor",
          display: `Q: ${Number(qVal).toFixed(3)}`,
          raw: data,
        };
      }

      // Then check results array
      const resultsArr = data.results ?? data.all_results;
      if (resultsArr && Array.isArray(resultsArr) && resultsArr.length > 0) {
        const first = resultsArr[0];
        const firstQ = first.q_score ?? first.q_index ?? first.q_value;
        if (firstQ !== undefined) {
          return {
            type: "pf_vikor",
            display: `Q: ${Number(firstQ).toFixed(3)}`,
            raw: data,
          };
        }
        if (first.name && first.rank !== undefined) {
          return {
            type: "pf_vikor",
            display: `Top: ${first.name} (Rank ${first.rank})`,
            raw: data,
          };
        }
      }

      // Check if it's the object with rank, s_index, r_index
      if (data.rank !== undefined || data.s_index !== undefined || data.r_index !== undefined) {
        const name = data.name || "Result";
        const rankText = data.rank !== undefined ? ` Rank ${data.rank}` : "";
        return {
          type: "pf_vikor",
          display: `${name}${rankText}`,
          raw: data,
        };
      }

      return { type: "pf_vikor", display: "Computed", raw: data };
    }

    return { type: "not_computed", display: "Unknown method" };
  } catch (err) {
    console.error("parseResults error:", err);
    return { type: "not_computed", display: "Parse error" };
  }
}
