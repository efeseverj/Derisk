"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";

type Stage = "idle" | "stage1" | "stage2" | "stage3" | "stage4" | "stage5" | "impact" | "shatter" | "recovery" | "complete";

interface Shard {
  id: number;
  x: number;
  y: number;
  rotation: number;
  delay: number;
}

export default function HeroAnimation({ onComplete }: { onComplete: () => void }) {
  const [stage, setStage] = useState<Stage>("idle");
  const [shards, setShards] = useState<Shard[]>([]);
  const [showText, setShowText] = useState(true);
  const [textShake, setTextShake] = useState(false);

  // Generate SVG crack patterns for each stage (progressively denser)
  const crackPatterns: Record<string, string[]> = {
    stage1: [
      "50,50 52,45 51,52 50,55 49,50",
    ],
    stage2: [
      "50,50 52,45 51,52 50,55 49,50",
      "30,30 35,25 32,38 28,35 32,28",
      "70,70 75,65 72,78 68,75 72,68",
    ],
    stage3: [
      "50,50 52,45 51,52 50,55 49,50",
      "30,30 35,25 32,38 28,35 32,28",
      "70,70 75,65 72,78 68,75 72,68",
      "20,60 25,55 22,68 18,65 22,58",
      "80,30 85,25 82,38 78,35 82,28",
    ],
    stage4: [
      "50,50 52,45 51,52 50,55 49,50",
      "30,30 35,25 32,38 28,35 32,28",
      "70,70 75,65 72,78 68,75 72,68",
      "20,60 25,55 22,68 18,65 22,58",
      "80,30 85,25 82,38 78,35 82,28",
      "50,20 55,15 52,28 48,25 52,18",
      "50,80 55,75 52,88 48,85 52,78",
      "15,50 20,45 17,58 13,55 17,48",
      "85,50 90,45 87,58 83,55 87,48",
    ],
    stage5: [
      "50,50 52,45 51,52 50,55 49,50 48,48 51,50 50,52",
      "30,30 35,25 32,38 28,35 32,28 31,30 34,32 32,35",
      "70,70 75,65 72,78 68,75 72,68 71,70 74,72 72,75",
      "20,60 25,55 22,68 18,65 22,58 21,60 24,62 22,65",
      "80,30 85,25 82,38 78,35 82,28 81,30 84,32 82,35",
      "50,20 55,15 52,28 48,25 52,18 51,20 54,22 52,25",
      "50,80 55,75 52,88 48,85 52,78 51,80 54,82 52,85",
      "15,50 20,45 17,58 13,55 17,48 16,50 19,52 17,55",
      "85,50 90,45 87,58 83,55 87,48 86,50 89,52 87,55",
      "40,40 45,35 42,48 38,45 42,38 41,40 44,42 42,45",
      "60,60 65,55 62,68 58,65 62,58 61,60 64,62 62,65",
    ],
  };

  // Generate flying glass shards
  const generateShards = () => {
    const newShards: Shard[] = Array.from({ length: 20 }, (_, i) => ({
      id: i,
      x: (Math.random() - 0.5) * 200,
      y: (Math.random() - 0.5) * 200,
      rotation: Math.random() * 360,
      delay: i * 0.04,
    }));
    setShards(newShards);
  };

  // Precise stage progression
  useEffect(() => {
    if (stage === "idle") {
      setStage("stage1");
    } else if (stage === "stage1") {
      setTextShake(true);
      const timer = setTimeout(() => {
        setTextShake(false);
        setStage("stage2");
      }, 300);
      return () => clearTimeout(timer);
    } else if (stage === "stage2") {
      setTextShake(true);
      const timer = setTimeout(() => {
        setTextShake(false);
        setStage("stage3");
      }, 400);
      return () => clearTimeout(timer);
    } else if (stage === "stage3") {
      setTextShake(true);
      const timer = setTimeout(() => {
        setTextShake(false);
        setStage("stage4");
      }, 500);
      return () => clearTimeout(timer);
    } else if (stage === "stage4") {
      setTextShake(true);
      const timer = setTimeout(() => {
        setTextShake(false);
        setStage("stage5");
      }, 600);
      return () => clearTimeout(timer);
    } else if (stage === "stage5") {
      setTextShake(true);
      const timer = setTimeout(() => {
        setTextShake(false);
        generateShards();
        setStage("impact");
      }, 700);
      return () => clearTimeout(timer);
    } else if (stage === "impact") {
      // DE prepends, shards scatter
      const timer = setTimeout(() => setStage("shatter"), 1200);
      return () => clearTimeout(timer);
    } else if (stage === "shatter") {
      // Shards continue flying out
      const timer = setTimeout(() => setStage("recovery"), 1000);
      return () => clearTimeout(timer);
    } else if (stage === "recovery") {
      // Fade out cracks
      const timer = setTimeout(() => setStage("complete"), 2000);
      return () => clearTimeout(timer);
    } else if (stage === "complete") {
      onComplete();
    }
  }, [stage, onComplete]);

  const currentCracks = crackPatterns[stage as keyof typeof crackPatterns] || [];

  return (
    <motion.div
      initial={{ opacity: 1 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={{
        position: "fixed",
        inset: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#0d061a",
        zIndex: 10,
        overflow: "hidden",
      }}
    >
      {/* GLASS CRACK OVERLAY - Progressive stages */}
      <motion.svg
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          zIndex: 20,
          pointerEvents: "none",
        }}
        animate={{
          opacity:
            stage === "recovery"
              ? 0
              : stage === "stage1" || stage === "stage2"
                ? 0.15
                : stage === "stage3" || stage === "stage4"
                  ? 0.4
                  : stage === "stage5" || stage === "impact"
                    ? 0.75
                    : stage === "shatter"
                      ? 0.5
                      : 0,
        }}
        transition={{ duration: 0.3, ease: "easeInOut" }}
      >
        <defs>
          <filter id="crackGlow">
            <feGaussianBlur stdDeviation="1.2" result="coloredBlur" />
            <feFlood floodColor="rgba(255,255,255,0.9)" result="glowColor" />
            <feComposite in="glowColor" in2="coloredBlur" operator="in" result="softGlow" />
            <feMerge>
              <feMergeNode in="softGlow" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Render current stage cracks */}
        {currentCracks.map((points, idx) => (
          <motion.polyline
            key={`crack-${stage}-${idx}`}
            points={points}
            stroke="rgba(255,255,255,0.95)"
            strokeWidth={stage === "stage5" || stage === "impact" ? "3" : "2"}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
            filter="url(#crackGlow)"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{
              pathLength: 1,
              opacity: 1,
            }}
            transition={{
              pathLength: { duration: 0.4, ease: "easeOut" },
              opacity: { duration: 0.2 },
            }}
          />
        ))}

        {/* Impact flash at stage 5 */}
        {stage === "stage5" && (
          <motion.circle
            cx="50%"
            cy="50%"
            r="10%"
            fill="rgba(255,255,255,0.3)"
            initial={{ r: "2%", opacity: 1 }}
            animate={{ r: "30%", opacity: 0 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
          />
        )}
      </motion.svg>

      {/* FLYING GLASS SHARDS - Physics-based scatter */}
      {(stage === "impact" || stage === "shatter") &&
        shards.map((shard) => (
          <motion.div
            key={`shard-${shard.id}`}
            style={{
              position: "absolute",
              left: "50%",
              top: "50%",
              width: "20px",
              height: "20px",
              background: "linear-gradient(135deg, rgba(255,255,255,0.8), rgba(255,255,255,0.2))",
              borderRadius: "2px",
              pointerEvents: "none",
              zIndex: 25,
            }}
            initial={{
              x: 0,
              y: 0,
              rotate: 0,
              scale: 1,
              opacity: 1,
            }}
            animate={{
              x: shard.x * 15,
              y: shard.y * 15,
              rotate: shard.rotation + 360,
              scale: 0.1,
              opacity: 0,
            }}
            transition={{
              duration: 1.2,
              ease: "easeOut",
              delay: shard.delay,
            }}
          />
        ))}

      {/* TEXT CONTAINER WITH SHAKE */}
      <motion.div
        style={{
          position: "relative",
          zIndex: 30,
          textAlign: "center",
        }}
        animate={{
          x: textShake ? [0, -6, 6, -6, 6, 0] : 0,
          y: textShake ? [0, -4, 4, -4, 4, 0] : 0,
        }}
        transition={{
          duration: textShake ? 0.15 : 0,
          type: "linear",
        }}
      >
        {/* PROGRESSIVE RISK TEXT - Fade in at stage1 */}
        {stage !== "complete" && showText && (
          <motion.h1
            key={`text-${stage === "impact" || stage === "shatter" || stage === "recovery" ? "derisk" : "risk"}`}
            initial={{ opacity: 0, scale: 0.8, y: 20 }}
            animate={{
              opacity: stage === "idle" ? 0 : 1,
              scale: 1,
              y: 0,
            }}
            transition={{
              opacity: { duration: 0.6, ease: "easeOut" },
              scale: { duration: 0.6, ease: "easeOut" },
              y: { duration: 0.6, ease: "easeOut" },
            }}
            style={{
              fontSize: "clamp(80px, 16vw, 160px)",
              fontWeight: 900,
              margin: 0,
              letterSpacing: "4px",
              textShadow:
                stage === "stage5" || stage === "impact" || stage === "shatter" || stage === "recovery"
                  ? "0 0 60px rgba(139, 92, 246, 0.8), 0 0 30px rgba(236, 72, 153, 0.6), 0 12px 40px rgba(0,0,0,0.5)"
                  : "0 12px 40px rgba(0,0,0,0.4)",
              fontFamily: '"Inter", sans-serif',
              lineHeight: 1,
            }}
          >
            {stage === "impact" || stage === "shatter" || stage === "recovery" ? (
              <>
                <span style={{ color: "#f8fafc" }}>DE</span>
                <span
                  style={{
                    background: "linear-gradient(135deg, var(--accent-purple), var(--accent-pink))",
                    WebkitBackgroundClip: "text",
                    WebkitTextFillColor: "transparent",
                    backgroundClip: "text",
                  }}
                >
                  RİSK
                </span>
              </>
            ) : (
              <span style={{ color: "#f8fafc" }}>RİSK</span>
            )}
          </motion.h1>
        )}
      </motion.div>
    </motion.div>
  );
}
