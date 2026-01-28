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

    // RPN: Server provides rpn value directly
    if (method === "RPN") {
      return {
        type: "rpn",
        value: data.rpn || 0,
        display: `RPN: ${data.rpn || 0}`,
      };
    }

    // TOPSIS: Server provides score
    if (method === "TOPSIS") {
      const score = data.score ?? 0;
      return {
        type: "topsis",
        display: `Score: ${Number(score).toFixed(3)}`,
        raw: data,
      };
    }

    // AHP: Server provides score and consistency_ratio
    if (method === "AHP") {
      const score = data.score ?? 0;
      const cr = data.consistency_ratio !== undefined ? data.consistency_ratio : null;
      const isConsistent = cr !== null && cr < 0.1;

      const parts = [];
      parts.push(`Score: ${Number(score).toFixed(3)}`);
      if (cr !== null) {
        const mark = isConsistent ? "✓" : "✗";
        parts.push(`CR: ${Number(cr).toFixed(3)} ${mark}`);
      }

      return {
        type: "ahp",
        display: parts.join(" | "),
        raw: data,
      };
    }

    // PF_VIKOR: Server provides q_score directly
    if (method === "PF_VIKOR") {
      const qVal = data.q_score ?? 0;
      return {
        type: "pf_vikor",
        display: `Q: ${Number(qVal).toFixed(3)}`,
        raw: data,
      };
    }

    return { type: "not_computed", display: "Unknown method" };
  } catch (err) {
    console.error("parseResults error:", err);
    return { type: "not_computed", display: "Parse error" };
  }
}
