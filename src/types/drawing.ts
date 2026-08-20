export type ToolType = 'pen' | 'eraser' | 'smarttext';

export interface Point {
  x: number;
  y: number;
}

export interface TimedPoint extends Point {
  t: number;
}

export interface Stroke {
  tool: 'pen';
  color: string;
  width: number;
  points: Point[];
}

export interface SmartStroke {
  points: TimedPoint[];
}

export interface CanvasSize {
  width: number;
  height: number;
}
