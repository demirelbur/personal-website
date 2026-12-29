// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync(new URL("../../app/globals.css", import.meta.url), "utf8");
const declarations = (block: string) => Object.fromEntries(
  [...block.matchAll(/--([\w-]+):\s*([^;]+);/g)].map((match) => [match[1], match[2].trim()]),
);
const dark = declarations(css.match(/:root\s*\{([^}]+)\}/)![1]);
const light = { ...dark, ...declarations(css.match(/html\[data-theme="light"\]\s*\{([^}]+)\}/)![1]) };
type RGB = [number, number, number];

function rgb(hex: string): RGB {
  if (!/^#[\da-f]{6}$/i.test(hex)) throw new Error(`Expected a hex color: ${hex}`);
  return hex.slice(1).match(/../g)!.map((channel) => parseInt(channel, 16)) as RGB;
}

function blend(foreground: RGB, background: RGB, alpha: number): RGB {
  return foreground.map((channel, i) => channel * alpha + background[i] * (1 - alpha)) as RGB;
}

function luminance(color: RGB) {
  return color.map((channel) => channel / 255)
    .map((channel) => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4)
    .reduce((sum, channel, i) => sum + channel * [0.2126, 0.7152, 0.0722][i], 0);
}

function contrast(foreground: RGB, background: RGB) {
  const [a, b] = [luminance(foreground), luminance(background)];
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

for (const [theme, colors] of Object.entries({ dark, light })) {
  describe(`${theme} theme contrast`, () => {
    const surfaces = ["bg-primary", "bg-secondary", "bg-elevated"].map((name) => rgb(colors[name]));

    it("keeps body text, metadata, links and hover text readable on each surface", () => {
      for (const token of ["text-primary", "text-secondary", "text-muted", "accent-text", "accent-text-hover"]) {
        for (const background of surfaces) {
          expect(contrast(rgb(colors[token]), background), token).toBeGreaterThanOrEqual(4.5);
        }
      }
    });

    it("keeps accent text readable on translucent badges and highlights", () => {
      const soft = colors["accent-soft"].match(/rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)/)!;
      for (const background of surfaces) {
        const backgrounds = [
          blend([Number(soft[1]), Number(soft[2]), Number(soft[3])], background, Number(soft[4])),
          blend(rgb(colors.accent), background, 0.1),
        ];
        for (const tinted of backgrounds) {
          expect(contrast(rgb(colors["accent-text"]), tinted)).toBeGreaterThanOrEqual(4.5);
          expect(contrast(rgb(colors["accent-text-hover"]), tinted)).toBeGreaterThanOrEqual(4.5);
        }
      }
    });

    it("keeps white button labels readable in normal and hover states", () => {
      for (const token of ["accent", "accent-hover"]) {
        expect(contrast(rgb("#FFFFFF"), rgb(colors[token]))).toBeGreaterThanOrEqual(4.5);
      }
    });

    it("keeps error messages readable on their tinted background", () => {
      for (const background of surfaces) {
        const error = rgb(colors.error);
        expect(contrast(error, blend(error, background, 0.05))).toBeGreaterThanOrEqual(4.5);
      }
    });

    it("keeps selected text readable", () => {
      const selection = css.match(/::selection\s*\{([^}]+)\}/)![1];
      const foreground = selection.match(/(?:^|;)\s*color:\s*(#[\da-f]+)/i)![1];
      expect(contrast(rgb(foreground), rgb(colors.accent))).toBeGreaterThanOrEqual(4.5);
    });
  });
}
