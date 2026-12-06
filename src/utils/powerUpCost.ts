export interface PowerUpCostResult {
  fromLevel: number;
  toLevel: number;
  stardust: number;
  candy: number;
  candyXL: number;
}

// Cost for a single +0.5 level power-up FROM level L (1.0 .. 49.5)
function singleHalfStepCost(level: number): { dust: number; candy: number; xl: number } {
  if (level < 3) return { dust: 200, candy: 1, xl: 0 };
  if (level < 5) return { dust: 400, candy: 1, xl: 0 };
  if (level < 7) return { dust: 600, candy: 1, xl: 0 };
  if (level < 9) return { dust: 800, candy: 1, xl: 0 };
  if (level < 11) return { dust: 1000, candy: 1, xl: 0 };
  if (level < 13) return { dust: 1300, candy: 2, xl: 0 };
  if (level < 15) return { dust: 1600, candy: 2, xl: 0 };
  if (level < 17) return { dust: 1900, candy: 2, xl: 0 };
  if (level < 19) return { dust: 2200, candy: 2, xl: 0 };
  if (level < 21) return { dust: 2500, candy: 2, xl: 0 };
  if (level < 23) return { dust: 3000, candy: 3, xl: 0 };
  if (level < 25) return { dust: 3500, candy: 3, xl: 0 };
  if (level < 26) return { dust: 4000, candy: 3, xl: 0 };
  if (level < 27) return { dust: 4000, candy: 4, xl: 0 };
  if (level < 29) return { dust: 4500, candy: 4, xl: 0 };
  if (level < 31) return { dust: 5000, candy: 4, xl: 0 };
  if (level < 33) return { dust: 6000, candy: 6, xl: 0 };
  if (level < 35) return { dust: 7000, candy: 8, xl: 0 };
  if (level < 37) return { dust: 8000, candy: 10, xl: 0 };
  if (level < 39) return { dust: 9000, candy: 12, xl: 0 };
  if (level < 40) return { dust: 10000, candy: 15, xl: 0 };
  // XL Power-ups (40.0 -> 50.0): dust increments on odd levels (41, 43, 45, 47, 49) -> exact 250,000 dust & 296 XL!
  if (level < 41) return { dust: 10000, candy: 0, xl: 10 };
  if (level < 42) return { dust: 11000, candy: 0, xl: 10 };
  if (level < 43) return { dust: 11000, candy: 0, xl: 12 };
  if (level < 44) return { dust: 12000, candy: 0, xl: 12 };
  if (level < 45) return { dust: 12000, candy: 0, xl: 15 };
  if (level < 46) return { dust: 13000, candy: 0, xl: 15 };
  if (level < 47) return { dust: 13000, candy: 0, xl: 17 };
  if (level < 48) return { dust: 14000, candy: 0, xl: 17 };
  if (level < 49) return { dust: 14000, candy: 0, xl: 20 };
  return { dust: 15000, candy: 0, xl: 20 };
}

export function calculatePowerUpCost(
  fromLevel: number,
  toLevel: number,
  isShadow = false
): PowerUpCostResult {
  const start = Math.max(1.0, Math.min(50.0, Math.round(fromLevel * 2) / 2));
  const end = Math.max(start, Math.min(50.0, Math.round(toLevel * 2) / 2));

  let stardust = 0;
  let candy = 0;
  let candyXL = 0;

  for (let lvl = start; lvl < end - 1e-6; lvl = Math.round((lvl + 0.5) * 2) / 2) {
    const step = singleHalfStepCost(lvl);
    if (isShadow) {
      stardust += Math.round(step.dust * 1.2);
      candy += step.candy > 0 ? Math.ceil(step.candy * 1.2) : 0;
      candyXL += step.xl > 0 ? Math.ceil(step.xl * 1.2) : 0;
    } else {
      stardust += step.dust;
      candy += step.candy;
      candyXL += step.xl;
    }
  }

  return {
    fromLevel: start,
    toLevel: end,
    stardust,
    candy,
    candyXL,
  };
}
