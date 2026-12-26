// Movement of the homepage's "chaos" icons: they drift, bounce off the walls and move
// away from the pointer. Positions are in pixels from the area's top left corner.

export const ICON_SIZE = 56;

const REPEL_RADIUS = 120;
const REPEL_FORCE = 1400; // px/s² right at the pointer
const MAX_SPEED = 320; // px/s
const MIN_CRUISE_SPEED = 26; // px/s
const GRID_SIZE = 3; // columns and rows

export interface Point {
  x: number;
  y: number;
}

export interface Bounds {
  width: number;
  height: number;
}

export interface ChaosIcon extends Point {
  velocityX: number;
  velocityY: number;
  // The speed the icon returns to after a push.
  cruiseSpeed: number;
  // Offsets the rotation and pulse so the icons don't move in step.
  phase: number;
}

// Starts each icon in its own grid cell so they don't begin in one pile.
export function createChaosIcon(
  index: number,
  bounds: Bounds,
  random: () => number = Math.random,
): ChaosIcon {
  const cellWidth = bounds.width / GRID_SIZE;
  const cellHeight = bounds.height / GRID_SIZE;
  const column = index % GRID_SIZE;
  const row = Math.floor(index / GRID_SIZE) % GRID_SIZE;
  const angle = random() * Math.PI * 2;
  const cruiseSpeed = MIN_CRUISE_SPEED * (1 + random());

  return {
    x: column * cellWidth + random() * Math.max(0, cellWidth - ICON_SIZE),
    y: row * cellHeight + random() * Math.max(0, cellHeight - ICON_SIZE),
    velocityX: Math.cos(angle) * cruiseSpeed,
    velocityY: Math.sin(angle) * cruiseSpeed,
    cruiseSpeed,
    phase: random() * Math.PI * 2,
  };
}

function repelFromPointer(icon: ChaosIcon, pointer: Point, seconds: number): ChaosIcon {
  const deltaX = icon.x + ICON_SIZE / 2 - pointer.x;
  const deltaY = icon.y + ICON_SIZE / 2 - pointer.y;
  const distance = Math.hypot(deltaX, deltaY) || 1;
  if (distance > REPEL_RADIUS) return icon;

  const push = REPEL_FORCE * (1 - distance / REPEL_RADIUS) * seconds;
  return {
    ...icon,
    velocityX: icon.velocityX + (deltaX / distance) * push,
    velocityY: icon.velocityY + (deltaY / distance) * push,
  };
}

// Moves along one axis, turning back into the area at either wall.
function moveAxis(position: number, velocity: number, max: number) {
  const next = position + velocity;
  if (next < 0) return { position: 0, direction: 1 };
  if (next > max) return { position: Math.max(0, max), direction: -1 };
  return { position: next, direction: Math.sign(velocity) };
}

// The icon after `seconds`. Zero seconds only pulls it back inside the area (after a resize).
export function stepChaosIcon(
  icon: ChaosIcon,
  bounds: Bounds,
  seconds: number,
  pointer: Point | null = null,
): ChaosIcon {
  const pushed = pointer ? repelFromPointer(icon, pointer, seconds) : icon;

  const speed = Math.hypot(pushed.velocityX, pushed.velocityY) || 1;
  const eased = speed + (icon.cruiseSpeed - speed) * Math.min(1, seconds * 1.5);
  const scale = Math.min(eased, MAX_SPEED) / speed;
  const velocityX = pushed.velocityX * scale;
  const velocityY = pushed.velocityY * scale;

  const horizontal = moveAxis(icon.x, velocityX * seconds, bounds.width - ICON_SIZE);
  const vertical = moveAxis(icon.y, velocityY * seconds, bounds.height - ICON_SIZE);

  return {
    ...icon,
    x: horizontal.position,
    y: vertical.position,
    velocityX: horizontal.direction ? Math.abs(velocityX) * horizontal.direction : velocityX,
    velocityY: vertical.direction ? Math.abs(velocityY) * vertical.direction : velocityY,
  };
}

export function getChaosTransform(icon: ChaosIcon, time: number): string {
  const rotation = Math.sin(time * 0.7 + icon.phase) * 12;
  const scale = 1 + Math.sin(time * 1.3 + icon.phase) * 0.06;
  return `translate(${icon.x}px, ${icon.y}px) rotate(${rotation}deg) scale(${scale})`;
}
