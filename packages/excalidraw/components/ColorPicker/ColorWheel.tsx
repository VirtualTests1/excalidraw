import React, { useRef, useEffect, useState, useCallback } from "react";
import clsx from "clsx";

import { rgbToHex } from "@excalidraw/common";

import "./ColorWheel.scss";

interface ColorWheelProps {
  color: string | null;
  onChange: (color: string) => void;
}

const hsvToRgb = (h: number, s: number, v: number): [number, number, number] => {
  const i = Math.floor(h * 6);
  const f = h * 6 - i;
  const p = v * (1 - s);
  const q = v * (1 - f * s);
  const t = v * (1 - (1 - f) * s);

  let r = 0, g = 0, b = 0;
  switch (i % 6) {
    case 0: r = v; g = t; b = p; break;
    case 1: r = q; g = v; b = p; break;
    case 2: r = p; g = v; b = t; break;
    case 3: r = p; g = q; b = v; break;
    case 4: r = t; g = p; b = v; break;
    case 5: r = v; g = p; b = q; break;
  }

  return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
};

const rgbToHsv = (r: number, g: number, b: number): [number, number, number] => {
  r /= 255;
  g /= 255;
  b /= 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0, s = 0;
  const v = max;

  const d = max - min;
  s = max === 0 ? 0 : d / max;

  if (max === min) {
    h = 0;
  } else {
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
    }
    h /= 6;
  }

  return [h, s, v];
};

const hexToRgb = (hex: string): [number, number, number] => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})?$/i.exec(hex);
  if (result) {
    return [
      parseInt(result[1], 16),
      parseInt(result[2], 16),
      parseInt(result[3], 16),
    ];
  }
  return [0, 0, 0];
};

export const ColorWheel = ({ color, onChange }: ColorWheelProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hueCanvasRef = useRef<HTMLCanvasElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isHueDragging, setIsHueDragging] = useState(false);
  const [hsv, setHsv] = useState<[number, number, number]>([0, 0, 1]);

  useEffect(() => {
    if (color && color !== "transparent") {
      const rgb = hexToRgb(color);
      const newHsv = rgbToHsv(rgb[0], rgb[1], rgb[2]);
      setHsv(newHsv);
    }
  }, [color]);

  const drawSaturationValueCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    const saturationGradient = ctx.createLinearGradient(0, 0, width, 0);
    saturationGradient.addColorStop(0, "white");
    saturationGradient.addColorStop(1, `hsl(${hsv[0] * 360}, 100%, 50%)`);
    ctx.fillStyle = saturationGradient;
    ctx.fillRect(0, 0, width, height);

    const valueGradient = ctx.createLinearGradient(0, 0, 0, height);
    valueGradient.addColorStop(0, "rgba(0, 0, 0, 0)");
    valueGradient.addColorStop(1, "black");
    ctx.fillStyle = valueGradient;
    ctx.fillRect(0, 0, width, height);
  }, [hsv[0]]);

  const drawHueCanvas = useCallback(() => {
    const canvas = hueCanvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    for (let i = 0; i <= 360; i += 30) {
      gradient.addColorStop(i / 360, `hsl(${i}, 100%, 50%)`);
    }
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
  }, []);

  useEffect(() => {
    drawSaturationValueCanvas();
    drawHueCanvas();
  }, [drawSaturationValueCanvas, drawHueCanvas]);

  const handleCanvasInteraction = useCallback(
    (clientX: number, clientY: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const rect = canvas.getBoundingClientRect();
      const x = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const y = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));

      const newHsv: [number, number, number] = [hsv[0], x, 1 - y];
      setHsv(newHsv);

      const rgb = hsvToRgb(newHsv[0], newHsv[1], newHsv[2]);
      onChange(rgbToHex(rgb[0], rgb[1], rgb[2]));
    },
    [hsv[0], onChange]
  );

  const handleHueInteraction = useCallback(
    (clientY: number) => {
      const canvas = hueCanvasRef.current;
      if (!canvas) return;

      const rect = canvas.getBoundingClientRect();
      const y = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));

      const newHsv: [number, number, number] = [y, hsv[1], hsv[2]];
      setHsv(newHsv);

      const rgb = hsvToRgb(newHsv[0], newHsv[1], newHsv[2]);
      onChange(rgbToHex(rgb[0], rgb[1], rgb[2]));
    },
    [hsv[1], hsv[2], onChange]
  );

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isDragging) {
        handleCanvasInteraction(e.clientX, e.clientY);
      }
      if (isHueDragging) {
        handleHueInteraction(e.clientY);
      }
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      setIsHueDragging(false);
    };

    if (isDragging || isHueDragging) {
      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", handleMouseUp);
    }

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isDragging, isHueDragging, handleCanvasInteraction, handleHueInteraction]);

  const selectedRgb = hsvToRgb(hsv[0], hsv[1], hsv[2]);
  const selectedColor = rgbToHex(selectedRgb[0], selectedRgb[1], selectedRgb[2]);

  return (
    <div className="color-wheel-container">
      <div className="color-wheel-sv-container">
        <canvas
          ref={canvasRef}
          width={200}
          height={200}
          className="color-wheel-canvas"
          onMouseDown={(e) => {
            setIsDragging(true);
            handleCanvasInteraction(e.clientX, e.clientY);
          }}
        />
        <div
          className="color-wheel-sv-pointer"
          style={{
            left: `${hsv[1] * 100}%`,
            top: `${(1 - hsv[2]) * 100}%`,
            backgroundColor: selectedColor,
          }}
        />
      </div>
      <div className="color-wheel-hue-container">
        <canvas
          ref={hueCanvasRef}
          width={20}
          height={200}
          className="color-wheel-hue-canvas"
          onMouseDown={(e) => {
            setIsHueDragging(true);
            handleHueInteraction(e.clientY);
          }}
        />
        <div
          className="color-wheel-hue-pointer"
          style={{
            top: `${hsv[0] * 100}%`,
            backgroundColor: `hsl(${hsv[0] * 360}, 100%, 50%)`,
          }}
        />
      </div>
    </div>
  );
};
