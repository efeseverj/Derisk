"use client";

import * as Slider from "@radix-ui/react-slider";
import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";
import { Linguistic7 } from "../utils/toLinguistic7";

type Props = {
  label: string;
  value: number;
  term: Linguistic7;
  onValueChange: (v: number) => void;
  color?: string;
};

export function SliderField({ label, value, term, onValueChange, color }: Props) {
  const [isHovered, setIsHovered] = useState(false);
  const [isActive, setIsActive] = useState(false);

  // LOGIC VS VISUAL SEPARATION
  // displayValue results from rounding the raw decimal state
  const displayValue = Math.round(value);

  // Smooth Percentage for the track fill (1-10 scale)
  const percentage = ((value - 1) / 9) * 100;

  // Dynamic color based on SMOOTH value (not snapped)
  const accentColor = color || (() => {
    const t = (value - 1) / 9; // Use smooth value for color
    const r = Math.round(34 + (239 - 34) * t);
    const g = Math.round(197 + (68 - 197) * t);
    const b = Math.round(94 + (68 - 94) * t);
    return `rgb(${r}, ${g}, ${b})`;
  })();

  return (
    <motion.div
      className="glass-card"
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => {
        setIsHovered(false);
        setIsActive(false);
      }}
      style={{
        padding: "20px 24px",
        borderRadius: 24,
        marginBottom: 16,
        position: "relative",
        transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
        background: "rgba(45, 20, 80, 0.3)",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 20, alignItems: "center" }}>
        <strong style={{ color: "#cbd5e1", fontSize: 11, letterSpacing: "0.1em", textTransform: "uppercase", fontWeight: 800 }}>
          {label}
        </strong>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ 
            fontSize: 14, 
            background: "rgba(255,255,255,0.05)", 
            padding: "4px 10px", 
            borderRadius: 8, 
            color: "#fff", 
            fontWeight: 800, 
            fontFamily: "monospace",
            border: "1px solid rgba(255,255,255,0.1)"
          }}>
            {displayValue.toString().padStart(2, "0")}
          </span>
          <span style={{ fontSize: 11, fontWeight: 800, color: accentColor, textTransform: "uppercase", letterSpacing: "0.05em", transition: "color 0.15s ease" }}>
            {term}
          </span>
        </div>
      </div>

      <Slider.Root
        min={1}
        max={10}
        step={0.01}
        value={[value]}
        onValueChange={(v: number[]) => onValueChange(v[0])}
        onPointerDown={() => setIsActive(true)}
        onPointerUp={() => setIsActive(false)}
        style={{
          position: "relative",
          display: "flex",
          alignItems: "center",
          userSelect: "none",
          touchAction: "none",
          height: 32,
          cursor: "pointer",
        }}
      >
        <Slider.Track
          style={{
            background: `linear-gradient(to right, ${accentColor} 0%, ${accentColor} ${percentage}%, rgba(255,255,255,0.06) ${percentage}%, rgba(255,255,255,0.06) 100%)`,
            position: "relative",
            flexGrow: 1,
            borderRadius: 999,
            height: 6,
            transition: "all 0.15s cubic-bezier(0.4, 0, 0.2, 1)",
          }}
        >
        </Slider.Track>

        <AnimatePresence>
          {(isHovered || isActive) && (
            <Slider.Thumb
              asChild
              aria-label={label}
            >
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.8 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.8 }}
                style={{
                  position: "relative",
                  width: 24,
                  height: 24,
                  borderRadius: "50%",
                  background: "#fff",
                  boxShadow: `0 0 0 4px rgba(255,255,255,0.1), 0 10px 20px rgba(0,0,0,0.5)`,
                  cursor: isActive ? "grabbing" : "grab",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  zIndex: 20,
                  transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
                }}
              >
                {/* Visual core of the thumb */}
                <div style={{ width: 8, height: 8, borderRadius: "50%", background: accentColor }} />
              </motion.div>
            </Slider.Thumb>
          )}
        </AnimatePresence>

        {/* Static Thumb when not actively interacting */}
        {!isHovered && !isActive && (
          <Slider.Thumb
            style={{
              display: "block",
              width: 18,
              height: 18,
              borderRadius: "50%",
              background: "#fff",
              cursor: "pointer",
              boxShadow: "0 4px 12px rgba(0,0,0,0.5)",
              transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
            }}
          />
        )}
      </Slider.Root>
    </motion.div>
  );
}
