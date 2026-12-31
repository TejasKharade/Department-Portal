// Add dark-theme variants alongside each component's existing styles.
// Keeping the variants beside their source rules preserves media queries.
const hexColor = /#([\da-f]{6}|[\da-f]{3})\b/gi;
const rgbColor = /rgb\(\s*(\d+)\s+(\d+)\s+(\d+)(?:\s*\/\s*([\d.]+)%?)?\s*\)/gi;

function luminance(r, g, b) {
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

function convertColor(r, g, b, property, original, alpha) {
  const brightness = luminance(r, g, b);
  if (property === "color" || property === "fill" || property === "stroke") {
    if (brightness > 0.72) return original;
    if (r > g * 1.25 && r > b * 1.2) return "#ffb6af";
    if (r > b * 1.25 && r > g * 1.05) return "#eac38e";
    if (g > r * 1.12 && b > r * 1.1) return "#a0ddd7";
    return brightness > 0.42 ? "#b5c4d5" : "#dce8f5";
  }
  if (property.startsWith("background")) {
    if (brightness < 0.55 || (alpha !== undefined && Number(alpha) < 30)) return original;
    const shade = brightness > 0.93 ? "#202e3d" : brightness > 0.8 ? "#263747" : "#304455";
    return shade;
  }
  if (property.startsWith("border") || property === "outline-color") {
    return brightness > 0.45 ? "#405469" : original;
  }
  return original;
}

export default function themeStyles() {
  return {
    postcssPlugin: "portal-dark-theme",
    Once(root) {
      if (root.source?.input.file?.includes("ThemeToggle.css")) return;
      const rules = [];
      root.walkRules((rule) => rules.push(rule));
      for (const rule of rules) {
        if (rule.parent?.type === "atrule" && /keyframes/i.test(rule.parent.name)) continue;
        const dark = rule.clone({ nodes: [] });
        dark.selectors = rule.selectors.map((selector) =>
          selector.includes(":root")
            ? selector.replace(":root", ':root[data-theme="dark"]')
            : `:root[data-theme="dark"] ${selector}`
        );
        rule.walkDecls((decl) => {
          const property = decl.prop.toLowerCase();
          if (!/^(color|fill|stroke|background(?:-color|-image)?|border(?:-[\w-]+)?|outline-color)$/.test(property)) return;
          if (property.startsWith("border") && !/color|^border(?:-(?:top|right|bottom|left))?$/.test(property)) return;
          const value = decl.value
            .replace(hexColor, (original, hex) => {
              const full = hex.length === 3 ? [...hex].map((c) => c + c).join("") : hex;
              const [r, g, b] = full.match(/../g).map((part) => parseInt(part, 16));
              return convertColor(r, g, b, property, original);
            })
            .replace(rgbColor, (original, r, g, b, alpha) =>
              convertColor(Number(r), Number(g), Number(b), property, original, alpha)
            );
          if (value !== decl.value) dark.append(decl.clone({ value }));
        });
        if (dark.nodes.length) rule.after(dark);
      }
    },
  };
}
