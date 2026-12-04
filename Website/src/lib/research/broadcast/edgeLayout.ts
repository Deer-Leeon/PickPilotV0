export interface SpreadNode {
  id: string;
  x: number;
  y: number;
  /** How far this node keeps from another, in the same units as x and y. */
  gap: number;
}

export interface SpreadBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

const PLOT_BOUNDS: SpreadBounds = { minX: 6, maxX: 94, minY: 6, maxY: 94 };

/** Pushes overlapping nodes apart. Pair order follows id, so the result does not drift. */
export function spreadPoints(nodes: readonly SpreadNode[], steps = 8, bounds: SpreadBounds = PLOT_BOUNDS): SpreadNode[] {
  const placed = nodes.map((node) => ({ ...node }));
  const order = [...placed].sort((a, b) => a.id.localeCompare(b.id));
  const clampX = (value: number) => Math.min(bounds.maxX, Math.max(bounds.minX, value));
  const clampY = (value: number) => Math.min(bounds.maxY, Math.max(bounds.minY, value));
  for (let step = 0; step < steps; step += 1) {
    for (let i = 0; i < order.length; i += 1) {
      for (let j = i + 1; j < order.length; j += 1) {
        const a = order[i];
        const b = order[j];
        if (!a || !b) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const span = Math.hypot(dx, dy);
        const dist = span || 0.01;
        const limit = a.gap + b.gap;
        if (dist >= limit - 0.001) continue;
        const push = (limit - dist) / 2;
        const ux = span === 0 ? 1 : dx / span;
        const uy = span === 0 ? 0 : dy / span;
        a.x = clampX(a.x - ux * push);
        a.y = clampY(a.y - uy * push);
        b.x = clampX(b.x + ux * push);
        b.y = clampY(b.y + uy * push);
      }
    }
  }
  return placed;
}

export interface EdgeLabel {
  id: string;
  x: number;
  y: number;
  text: string;
  /** Right of the node, unless the node is near the right border. */
  side?: "left" | "right";
}

/** Keeps labels that fit beside their node. Earlier labels win. */
export function placeEdgeLabels(labels: readonly EdgeLabel[]): string[] {
  const width = 1000;
  const height = 640;
  const placed: { left: number; top: number; right: number; bottom: number }[] = [];
  const kept: string[] = [];
  for (const label of labels) {
    const boxWidth = label.text.length * 5.6 + 8;
    const anchor = (label.x / 100) * width;
    const left = label.side === "left" ? anchor - 18 - boxWidth : anchor + 18;
    const top = (label.y / 100) * height - 8;
    const box = { left, top, right: left + boxWidth, bottom: top + 16 };
    const hits = placed.some((other) => box.left < other.right && box.right > other.left && box.top < other.bottom && box.bottom > other.top);
    if (hits) continue;
    placed.push(box);
    kept.push(label.id);
  }
  return kept;
}

export interface PixelPoint {
  id: string;
  x: number;
  y: number;
}

export interface PixelBounds {
  width: number;
  height: number;
  pad: number;
}

function clampPixel(point: PixelPoint, bounds: PixelBounds) {
  point.x = Math.min(bounds.width - bounds.pad, Math.max(bounds.pad, point.x));
  point.y = Math.min(bounds.height - bounds.pad, Math.max(bounds.pad, point.y));
}

/** Pushes face centers apart until they are `minDist` apart. Pair order follows id. */
export function separateFaces(faces: readonly PixelPoint[], bounds: PixelBounds, minDist = 44, steps = 12): PixelPoint[] {
  const placed = faces.map((face) => ({ ...face }));
  const order = [...placed].sort((a, b) => a.id.localeCompare(b.id));
  for (let step = 0; step < steps; step += 1) {
    for (let i = 0; i < order.length; i += 1) {
      for (let j = i + 1; j < order.length; j += 1) {
        const a = order[i];
        const b = order[j];
        if (!a || !b) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const span = Math.hypot(dx, dy);
        const dist = span || 0.01;
        if (dist >= minDist - 0.001) continue;
        const push = (minDist - dist) / 2;
        const ux = span === 0 ? 1 : dx / span;
        const uy = span === 0 ? 0 : dy / span;
        a.x -= ux * push;
        a.y -= uy * push;
        b.x += ux * push;
        b.y += uy * push;
        clampPixel(a, bounds);
        clampPixel(b, bounds);
      }
    }
  }
  return placed;
}

/** Moves a dot that sits inside `minDist` of a face straight away from the nearest face. */
export function clearDots(dots: readonly PixelPoint[], faces: readonly PixelPoint[], bounds: PixelBounds, minDist = 24, steps = 8): PixelPoint[] {
  const placed = dots.map((dot) => ({ ...dot }));
  const order = [...placed].sort((a, b) => a.id.localeCompare(b.id));
  for (let step = 0; step < steps; step += 1) {
    for (const dot of order) {
      let nearest: PixelPoint | null = null;
      let nearestDist = Number.POSITIVE_INFINITY;
      for (const face of faces) {
        const dist = Math.hypot(dot.x - face.x, dot.y - face.y);
        if (dist < nearestDist) {
          nearest = face;
          nearestDist = dist;
        }
      }
      if (!nearest || nearestDist >= minDist - 0.001) continue;
      const dx = dot.x - nearest.x;
      const dy = dot.y - nearest.y;
      const span = nearestDist || 0.01;
      const ux = nearestDist === 0 ? 1 : dx / span;
      const uy = nearestDist === 0 ? 0 : dy / span;
      dot.x = nearest.x + ux * minDist;
      dot.y = nearest.y + uy * minDist;
      clampPixel(dot, bounds);
    }
  }
  return placed;
}

export const EDGE_PILL = { width: 96, height: 20 };

const PILL_SLOTS = [
  { dx: 20, dy: 0 },
  { dx: -116, dy: 0 },
  { dx: 14, dy: -22 },
  { dx: -110, dy: 22 },
];

export interface PlacedPill {
  id: string;
  left: number;
  top: number;
}

function rectsOverlap(a: { left: number; top: number; right: number; bottom: number }, b: { left: number; top: number; right: number; bottom: number }) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

/**
 * Top-left of the first pill slot that stays on the chart, clear of every face,
 * 16px clear of every dot, and clear of pills already placed. Score order wins.
 */
export function placeEdgePills(
  labels: readonly PixelPoint[],
  faces: readonly PixelPoint[],
  dots: readonly PixelPoint[],
  bounds: { width: number; height: number },
): PlacedPill[] {
  const pad = 12;
  const faceSize = 30;
  const kept: { left: number; top: number; right: number; bottom: number }[] = [];
  const placed: PlacedPill[] = [];
  for (const label of labels) {
    for (const slot of PILL_SLOTS) {
      const left = label.x + slot.dx;
      const top = label.y + slot.dy;
      const box = { left, top, right: left + EDGE_PILL.width, bottom: top + EDGE_PILL.height };
      if (box.left < pad || box.top < pad || box.right > bounds.width - pad || box.bottom > bounds.height - pad) continue;
      const hitsFace = faces.some((face) => rectsOverlap(box, {
        left: face.x - faceSize / 2,
        top: face.y - faceSize / 2,
        right: face.x + faceSize / 2,
        bottom: face.y + faceSize / 2,
      }));
      if (hitsFace) continue;
      const hitsDot = dots.some((dot) => dot.x >= box.left - 16 && dot.x <= box.right + 16 && dot.y >= box.top - 16 && dot.y <= box.bottom + 16);
      if (hitsDot) continue;
      if (kept.some((other) => rectsOverlap(box, other))) continue;
      kept.push(box);
      placed.push({ id: label.id, left, top });
      break;
    }
  }
  return placed;
}

export interface EdgeLayoutNode {
  id: string;
  x: number;
  y: number;
  face: boolean;
}

/** Face and dot positions in percent, plus pill boxes in pixels of `size`. */
export function layoutEdgeNodes(
  nodes: readonly EdgeLayoutNode[],
  size: { width: number; height: number },
  labelIds: readonly string[],
): { nodes: { id: string; x: number; y: number }[]; pills: PlacedPill[] } {
  const bounds = { width: size.width, height: size.height, pad: 12 };
  const pixels = nodes.map((node) => ({
    id: node.id,
    face: node.face,
    x: (node.x / 100) * size.width,
    y: (node.y / 100) * size.height,
  }));
  const faces = separateFaces(pixels.filter((node) => node.face).map(({ id, x, y }) => ({ id, x, y })), bounds);
  const faceById = new Map(faces.map((face) => [face.id, face]));
  const dots = clearDots(pixels.filter((node) => !node.face).map(({ id, x, y }) => ({ id, x, y })), faces, bounds, 26);
  const dotById = new Map(dots.map((dot) => [dot.id, dot]));
  const pills = placeEdgePills(
    labelIds.flatMap((id) => {
      const face = faceById.get(id);
      return face ? [{ id, x: face.x, y: face.y }] : [];
    }),
    faces,
    dots,
    size,
  );
  return {
    pills,
    nodes: pixels.map((node) => {
      const moved = node.face ? faceById.get(node.id) : dotById.get(node.id);
      return {
        id: node.id,
        x: ((moved?.x ?? node.x) / size.width) * 100,
        y: ((moved?.y ?? node.y) / size.height) * 100,
      };
    }),
  };
}
