"use client";

import type React from "react";

import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { Ruler } from "lucide-react";
import { cn } from "@/lib/utils";
import { BEVEL_TYPES, FURNITURE_TYPES } from "@/constants/furniture-constants";
import type { BevelConfig } from "@/types/furniture-types";
import { Canvas, Circle, Line, Polygon, Text } from "fabric";

interface BevelTabProps {
  bevelConfig: BevelConfig;
  onBevelChange: (config: BevelConfig) => void;
  furnitureType?: string;
}

export function BevelTab({
  bevelConfig,
  onBevelChange,
  furnitureType = "closet",
}: BevelTabProps) {
  const [config, setConfig] = useState<BevelConfig>({
    bevel: "without",
    width: 300,
    height: 200,
    depth: 60,
    ...bevelConfig,
  });

  const furnitureConfig =
    FURNITURE_TYPES[furnitureType as keyof typeof FURNITURE_TYPES] ||
    FURNITURE_TYPES.closet;
  const constraints = {
    width: { min: 30, max: 300 },
    height: { min: 50, max: 300 },
    depth: { min: 20, max: 80 },
  };

  useEffect(() => {
    console.log(
      "BevelTab: config changed, calling onBevelChange with:",
      config,
    );
    onBevelChange(config);
  }, [config]);

  const handleBevelTypeChange = (
    bevel: "without" | "left" | "right" | "back",
  ) => {
    const newConfig: BevelConfig = {
      ...config,
      bevel,
      leftSideHeight: undefined,
      rightSideHeight: undefined,
      topHeight: undefined,
      backDepthUpper: undefined,
      backHeight: undefined,
    };

    if (bevel === "left") {
      newConfig.leftSideHeight = 120;
      newConfig.topHeight = 200;
    } else if (bevel === "right") {
      newConfig.rightSideHeight = 120;
      newConfig.topHeight = 200;
    } else if (bevel === "back") {
      newConfig.backDepthUpper = 34;
      newConfig.backHeight = 120;
    }

    setConfig(newConfig);
  };

  const updateField = (field: keyof BevelConfig, value: number) => {
    setConfig((prev) => ({ ...prev, [field]: value }));
  };

  const clampField = (field: keyof BevelConfig, value: number) => {
    let clampedValue = value;
    if (field === "width") {
      clampedValue = Math.max(
        constraints.width.min,
        Math.min(constraints.width.max, value),
      );
    } else if (field === "height") {
      clampedValue = Math.max(
        constraints.height.min,
        Math.min(constraints.height.max, value),
      );
    } else if (field === "depth") {
      clampedValue = Math.max(
        constraints.depth.min,
        Math.min(constraints.depth.max, value),
      );
    }
    setConfig((prev) => ({ ...prev, [field]: clampedValue }));
  };

  const handleSliderChange = (
    dimension: "width" | "height" | "depth",
    values: number[],
  ) => {
    updateField(dimension, values[0]);
  };

  const IsometricVisualization = () => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const fabricCanvasRef = useRef<Canvas | null>(null);
    const isDraggingRef = useRef(false);
    const labelsRef = useRef<Text[]>([]);

    useEffect(() => {
      if (!canvasRef.current || !containerRef.current) return;

      // Get container width and calculate responsive dimensions
      const containerWidth = containerRef.current.offsetWidth;
      const canvasWidth = Math.min(containerWidth - 64, 900); // 64px for padding
      const canvasHeight = Math.min(canvasWidth * 0.75, 600); // Maintain aspect ratio

      const canvas = new Canvas(canvasRef.current, {
        width: canvasWidth,
        height: canvasHeight,
        backgroundColor: "#f9fafb",
        selection: false,
      });
      fabricCanvasRef.current = canvas;

      const renderVisualization = () => {
        canvas.clear();
        canvas.backgroundColor = "#f9fafb";

        const canvasWidth = canvas.width || 900;
        const canvasHeight = canvas.height || 600;

        // Scale based on canvas size
        const scale = (canvasWidth / 900) * 3.2;
        const baseX = canvasWidth / 2;
        const baseY = canvasHeight * 0.73;

        const w = scale * (config.depth / 200) * 100;
        const h = scale * (config.height / 200) * 100;
        const d = scale * (config.width / 200) * 100;

        const isoX = (x: number, y: number) => baseX + x * 0.866 - y * 0.866;
        const isoY = (x: number, y: number, z: number) =>
          baseY - x * 0.5 - y * 0.5 - z;

        const corners = {
          frontBottomLeft: { x: isoX(0, 0), y: isoY(0, 0, 0) },
          frontBottomRight: { x: isoX(w, 0), y: isoY(w, 0, 0) },
          frontTopLeft: { x: isoX(0, 0), y: isoY(0, 0, h) },
          frontTopRight: { x: isoX(w, 0), y: isoY(w, 0, h) },
          backBottomLeft: { x: isoX(0, d), y: isoY(0, d, 0) },
          backBottomRight: { x: isoX(w, d), y: isoY(w, d, 0) },
          backTopLeft: { x: isoX(0, d), y: isoY(0, d, h) },
          backTopRight: { x: isoX(w, d), y: isoY(w, d, h) },
        };

        // Draw back edges (dashed)
        const lineWidth = Math.max(1.5, Math.min(3, canvasWidth / 300));
        const backEdges = [
          [corners.backBottomLeft, corners.backTopLeft],
          [corners.backBottomLeft, corners.backBottomRight],
          [corners.backTopLeft, corners.backTopRight],
        ];
        backEdges.forEach(([p1, p2]) => {
          const line = new Line([p1.x, p1.y, p2.x, p2.y], {
            stroke: "#9ca3af",
            strokeWidth: lineWidth * 0.7,
            strokeDashArray: [6, 4],
            opacity: 0.6,
            selectable: false,
          });
          canvas.add(line);
        });

        // Draw faces based on bevel type
        if (config.bevel === "without") {
          // Standard rectangular box
          const topFace = new Polygon(
            [
              corners.frontTopLeft,
              corners.frontTopRight,
              corners.backTopRight,
              corners.backTopLeft,
            ],
            {
              fill: "#f3f4f6",
              stroke: "#4b5563",
              strokeWidth: lineWidth,
              selectable: false,
            },
          );
          canvas.add(topFace);

          const rightFace = new Polygon(
            [
              corners.frontBottomRight,
              corners.backBottomRight,
              corners.backTopRight,
              corners.frontTopRight,
            ],
            {
              fill: "#d1d5db",
              stroke: "#4b5563",
              strokeWidth: lineWidth,
              selectable: false,
            },
          );
          canvas.add(rightFace);

          const frontFace = new Polygon(
            [
              corners.frontBottomLeft,
              corners.frontBottomRight,
              corners.frontTopRight,
              corners.frontTopLeft,
            ],
            {
              fill: "#ffffff",
              stroke: "#4b5563",
              strokeWidth: lineWidth,
              selectable: false,
            },
          );
          canvas.add(frontFace);
        } else if (config.bevel === "left") {
          // Bevel on left side
          const bevelHeight = scale * ((config.leftSideHeight || 120) / 200) * 100;
          const leftBevelFrontPoint = { x: isoX(0, 0), y: isoY(0, 0, bevelHeight) };
          const leftBevelBackPoint = { x: isoX(0, d), y: isoY(0, d, bevelHeight) };

          const topFace = new Polygon(
            [
              leftBevelFrontPoint,
              corners.frontTopRight,
              corners.backTopRight,
              leftBevelBackPoint,
            ],
            {
              fill: "#f3f4f6",
              stroke: "#4b5563",
              strokeWidth: lineWidth,
              selectable: false,
            },
          );
          canvas.add(topFace);

          const rightFace = new Polygon(
            [
              corners.frontBottomRight,
              corners.backBottomRight,
              corners.backTopRight,
              corners.frontTopRight,
            ],
            {
              fill: "#d1d5db",
              stroke: "#4b5563",
              strokeWidth: lineWidth,
              selectable: false,
            },
          );
          canvas.add(rightFace);

          const frontFace = new Polygon(
            [
              corners.frontBottomLeft,
              corners.frontBottomRight,
              corners.frontTopRight,
              leftBevelFrontPoint,
            ],
            {
              fill: "#ffffff",
              stroke: "#4b5563",
              strokeWidth: lineWidth,
              selectable: false,
            },
          );
          canvas.add(frontFace);

          const leftBevelFace = new Polygon(
            [
              corners.frontBottomLeft,
              leftBevelFrontPoint,
              leftBevelBackPoint,
              corners.backBottomLeft,
            ],
            {
              fill: "#e5e7eb",
              stroke: "#4b5563",
              strokeWidth: lineWidth,
              selectable: false,
            },
          );
          canvas.add(leftBevelFace);

          const backFace = new Polygon(
            [
              corners.backBottomLeft,
              leftBevelBackPoint,
              corners.backTopRight,
              corners.backBottomRight,
            ],
            {
              fill: "#d1d5db",
              stroke: "#4b5563",
              strokeWidth: lineWidth,
              selectable: false,
              opacity: 0.7,
            },
          );
          canvas.add(backFace);
        } else if (config.bevel === "right") {
          // Bevel on right side
          const bevelHeight = scale * ((config.rightSideHeight || 120) / 200) * 100;
          const rightBevelFrontPoint = { x: isoX(w, 0), y: isoY(w, 0, bevelHeight) };
          const rightBevelBackPoint = { x: isoX(w, d), y: isoY(w, d, bevelHeight) };

          const topFace = new Polygon(
            [
              corners.frontTopLeft,
              rightBevelFrontPoint,
              rightBevelBackPoint,
              corners.backTopLeft,
            ],
            {
              fill: "#f3f4f6",
              stroke: "#4b5563",
              strokeWidth: lineWidth,
              selectable: false,
            },
          );
          canvas.add(topFace);

          const leftFace = new Polygon(
            [
              corners.frontBottomLeft,
              corners.backBottomLeft,
              corners.backTopLeft,
              corners.frontTopLeft,
            ],
            {
              fill: "#e5e7eb",
              stroke: "#4b5563",
              strokeWidth: lineWidth,
              selectable: false,
            },
          );
          canvas.add(leftFace);

          const frontFace = new Polygon(
            [
              corners.frontBottomLeft,
              corners.frontBottomRight,
              rightBevelFrontPoint,
              corners.frontTopLeft,
            ],
            {
              fill: "#ffffff",
              stroke: "#4b5563",
              strokeWidth: lineWidth,
              selectable: false,
            },
          );
          canvas.add(frontFace);

          const rightBevelFace = new Polygon(
            [
              corners.frontBottomRight,
              corners.backBottomRight,
              rightBevelBackPoint,
              rightBevelFrontPoint,
            ],
            {
              fill: "#d1d5db",
              stroke: "#4b5563",
              strokeWidth: lineWidth,
              selectable: false,
            },
          );
          canvas.add(rightBevelFace);

          const backFace = new Polygon(
            [
              corners.backBottomLeft,
              corners.backBottomRight,
              rightBevelBackPoint,
              corners.backTopLeft,
            ],
            {
              fill: "#d1d5db",
              stroke: "#4b5563",
              strokeWidth: lineWidth,
              selectable: false,
              opacity: 0.7,
            },
          );
          canvas.add(backFace);
        } else if (config.bevel === "back") {
          // Bevel on back
          const bevelHeight = scale * ((config.backHeight || 120) / 200) * 100;
          const bevelDepth = scale * ((config.backDepthUpper || 34) / 200) * 100;
          const backBevelLeftPoint = { x: isoX(0, bevelDepth), y: isoY(0, bevelDepth, bevelHeight) };
          const backBevelRightPoint = { x: isoX(w, bevelDepth), y: isoY(w, bevelDepth, bevelHeight) };

          const topFace = new Polygon(
            [
              corners.frontTopLeft,
              corners.frontTopRight,
              backBevelRightPoint,
              backBevelLeftPoint,
            ],
            {
              fill: "#f3f4f6",
              stroke: "#4b5563",
              strokeWidth: lineWidth,
              selectable: false,
            },
          );
          canvas.add(topFace);

          const rightFace = new Polygon(
            [
              corners.frontBottomRight,
              corners.backBottomRight,
              backBevelRightPoint,
              corners.frontTopRight,
            ],
            {
              fill: "#d1d5db",
              stroke: "#4b5563",
              strokeWidth: lineWidth,
              selectable: false,
            },
          );
          canvas.add(rightFace);

          const leftFace = new Polygon(
            [
              corners.frontBottomLeft,
              corners.backBottomLeft,
              backBevelLeftPoint,
              corners.frontTopLeft,
            ],
            {
              fill: "#e5e7eb",
              stroke: "#4b5563",
              strokeWidth: lineWidth,
              selectable: false,
            },
          );
          canvas.add(leftFace);

          const frontFace = new Polygon(
            [
              corners.frontBottomLeft,
              corners.frontBottomRight,
              corners.frontTopRight,
              corners.frontTopLeft,
            ],
            {
              fill: "#ffffff",
              stroke: "#4b5563",
              strokeWidth: lineWidth,
              selectable: false,
            },
          );
          canvas.add(frontFace);

          const backBevelFace = new Polygon(
            [
              corners.backBottomLeft,
              corners.backBottomRight,
              backBevelRightPoint,
              backBevelLeftPoint,
            ],
            {
              fill: "#d1d5db",
              stroke: "#4b5563",
              strokeWidth: lineWidth,
              selectable: false,
              opacity: 0.7,
            },
          );
          canvas.add(backBevelFace);
        }

        // Create draggable control
        const circleRadius = Math.max(8, Math.min(12, canvasWidth / 75));
        const strokeWidth = Math.max(2, Math.min(3, canvasWidth / 300));

        const createDraggableControl = (
          x: number,
          y: number,
          dimension: "height" | "width" | "depth",
          direction: "vertical" | "horizontal" | "diagonal",
        ) => {
          const circle = new Circle({
            left: x - circleRadius,
            top: y - circleRadius,
            radius: circleRadius,
            fill: "#ff8c00",
            stroke: "#fff",
            strokeWidth: strokeWidth,
            selectable: true,
            hasControls: false,
            hasBorders: false,
            lockRotation: true,
            lockScalingX: direction === "vertical",
            lockScalingY: direction === "horizontal",
            lockMovementX: direction === "vertical",
            lockMovementY: direction === "horizontal",
            hoverCursor: "grab",
            moveCursor: "grabbing",
          });

          let startValue = config[dimension];
          let startX = x;
          let startY = y;
          let currentValue = startValue;

          circle.on("mousedown", () => {
            isDraggingRef.current = true;
            startValue = config[dimension];
            currentValue = startValue;
            startX = x;
            startY = y;
          });

          circle.on("moving", () => {
            const obj = circle;
            if (!obj) return;

            // Constrain movement to the line
            if (direction === "vertical") {
              // Lock X position for vertical movement
              obj.set({ left: startX - circleRadius });
            } else if (direction === "horizontal") {
              // Lock Y position for horizontal movement
              obj.set({ top: startY - circleRadius });
            } else if (direction === "diagonal") {
              // For diagonal, maintain the isometric angle (30 degrees)
              const deltaX = obj.left! - (startX - circleRadius);
              const expectedDeltaY = deltaX * 0.5; // 30 degree isometric angle
              obj.set({ top: startY - circleRadius + expectedDeltaY });
            }

            const deltaX = obj.left! - (startX - circleRadius);
            const deltaY = obj.top! - (startY - circleRadius);

            let delta = 0;
            const sensitivity = 0.5;

            if (direction === "vertical") {
              delta = -deltaY * sensitivity;
            } else {
              delta = deltaX * sensitivity;
            }

            const newValue = Math.round(startValue + delta);
            const constraint = constraints[dimension];
            const clampedValue = Math.max(
              constraint.min,
              Math.min(constraint.max, newValue),
            );

            if (clampedValue !== currentValue) {
              currentValue = clampedValue;

              // Update only the label text without triggering re-render
              const labelIndex =
                dimension === "height" ? 0 : dimension === "depth" ? 1 : 2;
              if (labelsRef.current[labelIndex]) {
                labelsRef.current[labelIndex].set("text", `${clampedValue} cm`);
                canvas.renderAll();
              }
            }
          });

          circle.on("mouseup", () => {
            isDraggingRef.current = false;
            // Only update config after drag is complete
            if (currentValue !== config[dimension]) {
              updateField(dimension, currentValue);
            }
          });

          return circle;
        };

        // Height dimension
        const heightLine = new Line(
          [
            corners.backBottomLeft.x,
            corners.backBottomLeft.y,
            corners.backTopLeft.x,
            corners.backTopLeft.y,
          ],
          {
            stroke: "#3b82f6",
            strokeWidth: lineWidth,
            selectable: false,
          },
        );
        canvas.add(heightLine);

        const heightControl1 = createDraggableControl(
          corners.backTopLeft.x,
          corners.backTopLeft.y,
          "height",
          "vertical",
        );
        const heightControl2 = createDraggableControl(
          corners.backBottomLeft.x,
          corners.backBottomLeft.y,
          "height",
          "vertical",
        );
        canvas.add(heightControl1, heightControl2);

        const fontSize = Math.max(16, Math.min(28, canvasWidth / 32));
        const heightText = new Text(`${config.height} cm`, {
          left: corners.backBottomLeft.x - fontSize * 2.8,
          top:
            (corners.backBottomLeft.y + corners.backTopLeft.y) / 2 -
            fontSize / 2,
          fontSize: fontSize,
          fontWeight: "bold",
          fill: "#3b82f6",
          selectable: false,
        });
        canvas.add(heightText);
        labelsRef.current[0] = heightText;

        // Depth dimension
        const depthLine = new Line(
          [
            corners.frontBottomLeft.x,
            corners.frontBottomLeft.y,
            corners.frontBottomRight.x,
            corners.frontBottomRight.y,
          ],
          {
            stroke: "#3b82f6",
            strokeWidth: lineWidth,
            selectable: false,
          },
        );
        canvas.add(depthLine);

        const depthControl1 = createDraggableControl(
          corners.frontBottomLeft.x,
          corners.frontBottomLeft.y,
          "depth",
          "horizontal",
        );
        const depthControl2 = createDraggableControl(
          corners.frontBottomRight.x,
          corners.frontBottomRight.y,
          "depth",
          "horizontal",
        );
        canvas.add(depthControl1, depthControl2);

        const depthText = new Text(`${config.depth} cm`, {
          left:
            (corners.frontBottomLeft.x + corners.frontBottomRight.x) / 2 -
            fontSize * 1.4,
          top: corners.frontBottomRight.y + fontSize,
          fontSize: fontSize,
          fontWeight: "bold",
          fill: "#3b82f6",
          selectable: false,
        });
        canvas.add(depthText);
        labelsRef.current[1] = depthText;

        // Width dimension
        const widthLine = new Line(
          [
            corners.backBottomLeft.x,
            corners.backBottomLeft.y,
            corners.frontBottomLeft.x,
            corners.frontBottomLeft.y,
          ],
          {
            stroke: "#3b82f6",
            strokeWidth: lineWidth,
            selectable: false,
          },
        );
        canvas.add(widthLine);

        const widthControl1 = createDraggableControl(
          corners.backBottomLeft.x,
          corners.backBottomLeft.y,
          "width",
          "diagonal",
        );
        const widthControl2 = createDraggableControl(
          corners.frontBottomLeft.x,
          corners.frontBottomLeft.y,
          "width",
          "diagonal",
        );
        canvas.add(widthControl1, widthControl2);

        const widthText = new Text(`${config.width} cm`, {
          left:
            (corners.backBottomLeft.x + corners.frontBottomLeft.x) / 2 -
            fontSize * 0.7,
          top:
            (corners.backBottomLeft.y + corners.frontBottomLeft.y) / 2 -
            fontSize * 1.4,
          fontSize: fontSize,
          fontWeight: "bold",
          fill: "#3b82f6",
          selectable: false,
        });
        canvas.add(widthText);
        labelsRef.current[2] = widthText;

        canvas.renderAll();
      };

      renderVisualization();

      // Handle window resize
      const handleResize = () => {
        if (!containerRef.current || !canvas) return;

        const containerWidth = containerRef.current.offsetWidth;
        const newCanvasWidth = Math.min(containerWidth - 64, 900);
        const newCanvasHeight = Math.min(newCanvasWidth * 0.75, 600);

        canvas.setDimensions({
          width: newCanvasWidth,
          height: newCanvasHeight,
        });

        renderVisualization();
      };

      window.addEventListener("resize", handleResize);

      return () => {
        window.removeEventListener("resize", handleResize);
        canvas.dispose();
      };
    }, []);

    // Update visualization when config changes (but not during drag)
    useEffect(() => {
      if (!fabricCanvasRef.current || isDraggingRef.current) return;

      const canvas = fabricCanvasRef.current;
      const canvasWidth = canvas.width || 900;
      const canvasHeight = canvas.height || 600;

      // Scale based on canvas size
      const scale = (canvasWidth / 900) * 3.2;
      const baseX = canvasWidth / 2;
      const baseY = canvasHeight * 0.73;

      const w = scale * (config.depth / 200) * 100;
      const h = scale * (config.height / 200) * 100;
      const d = scale * (config.width / 200) * 100;

      const isoX = (x: number, y: number) => baseX + x * 0.866 - y * 0.866;
      const isoY = (x: number, y: number, z: number) =>
        baseY - x * 0.5 - y * 0.5 - z;

      const corners = {
        frontBottomLeft: { x: isoX(0, 0), y: isoY(0, 0, 0) },
        frontBottomRight: { x: isoX(w, 0), y: isoY(w, 0, 0) },
        frontTopLeft: { x: isoX(0, 0), y: isoY(0, 0, h) },
        frontTopRight: { x: isoX(w, 0), y: isoY(w, 0, h) },
        backBottomLeft: { x: isoX(0, d), y: isoY(0, d, 0) },
        backBottomRight: { x: isoX(w, d), y: isoY(w, d, 0) },
        backTopLeft: { x: isoX(0, d), y: isoY(0, d, h) },
        backTopRight: { x: isoX(w, d), y: isoY(w, d, h) },
      };

      // Update labels only
      if (labelsRef.current[0]) {
        labelsRef.current[0].set({
          text: `${config.height} cm`,
          left: corners.backBottomLeft.x - labelsRef.current[0].fontSize! * 2.8,
          top:
            (corners.backBottomLeft.y + corners.backTopLeft.y) / 2 -
            labelsRef.current[0].fontSize! / 2,
        });
      }
      if (labelsRef.current[1]) {
        labelsRef.current[1].set({
          text: `${config.depth} cm`,
          left:
            (corners.frontBottomLeft.x + corners.frontBottomRight.x) / 2 -
            labelsRef.current[1].fontSize! * 1.4,
          top: corners.frontBottomRight.y + labelsRef.current[1].fontSize!,
        });
      }
      if (labelsRef.current[2]) {
        labelsRef.current[2].set({
          text: `${config.width} cm`,
          left:
            (corners.backBottomLeft.x + corners.frontBottomLeft.x) / 2 -
            labelsRef.current[2].fontSize! * 0.7,
          top:
            (corners.backBottomLeft.y + corners.frontBottomLeft.y) / 2 -
            labelsRef.current[2].fontSize! * 1.4,
        });
      }

      canvas.renderAll();
    }, [config.width, config.height, config.depth]);

    return (
      <div
        ref={containerRef}
        className="relative bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg p-8 border"
      >
        <canvas ref={canvasRef} className="w-full" />

        {/* Height Input */}
        <div
          className="absolute flex items-center gap-1 bg-white rounded-lg border border-gray-300 px-2 py-1 shadow-md"
          style={{
            left: '15%',
            top: '8%',
            transform: 'translateX(-50%)'
          }}
        >
          <input
            type="number"
            value={config.height}
            onChange={(e) => {
              const numValue = Number(e.target.value);
              if (!isNaN(numValue) && numValue >= constraints.height.min && numValue <= constraints.height.max) {
                updateField("height", numValue);
              }
            }}
            onBlur={(e) => {
              const value = Number(e.target.value);
              if (isNaN(value) || value < constraints.height.min) {
                clampField("height", constraints.height.min);
              } else if (value > constraints.height.max) {
                clampField("height", constraints.height.max);
              } else {
                clampField("height", value);
              }
            }}
            onClick={(e) => {
              const target = e.target as HTMLInputElement;
              target.select();
            }}
            className="w-12 text-base font-semibold text-center border-none outline-none bg-transparent text-gray-900"
            min={constraints.height.min}
            max={constraints.height.max}
          />
          <span className="text-sm font-medium text-gray-500">cm</span>
        </div>

        {/* Width Input */}
        <div
          className="absolute flex items-center gap-1 bg-white rounded-lg border border-gray-300 px-2 py-1 shadow-md"
          style={{
            left: '15%',
            bottom: '8%',
            transform: 'translateX(-50%)'
          }}
        >
          <input
            type="number"
            value={config.width}
            onChange={(e) => {
              const numValue = Number(e.target.value);
              if (!isNaN(numValue) && numValue >= constraints.width.min && numValue <= constraints.width.max) {
                updateField("width", numValue);
              }
            }}
            onBlur={(e) => {
              const value = Number(e.target.value);
              if (isNaN(value) || value < constraints.width.min) {
                clampField("width", constraints.width.min);
              } else if (value > constraints.width.max) {
                clampField("width", constraints.width.max);
              } else {
                clampField("width", value);
              }
            }}
            onClick={(e) => {
              const target = e.target as HTMLInputElement;
              target.select();
            }}
            className="w-12 text-base font-semibold text-center border-none outline-none bg-transparent text-gray-900"
            min={constraints.width.min}
            max={constraints.width.max}
          />
          <span className="text-sm font-medium text-gray-500">cm</span>
        </div>

        {/* Depth Input */}
        <div
          className="absolute flex items-center gap-1 bg-white rounded-lg border border-gray-300 px-2 py-1 shadow-md"
          style={{
            right: '8%',
            bottom: '25%'
          }}
        >
          <input
            type="number"
            value={config.depth}
            onChange={(e) => {
              const numValue = Number(e.target.value);
              if (!isNaN(numValue) && numValue >= constraints.depth.min && numValue <= constraints.depth.max) {
                updateField("depth", numValue);
              }
            }}
            onBlur={(e) => {
              const value = Number(e.target.value);
              if (isNaN(value) || value < constraints.depth.min) {
                clampField("depth", constraints.depth.min);
              } else if (value > constraints.depth.max) {
                clampField("depth", constraints.depth.max);
              } else {
                clampField("depth", value);
              }
            }}
            onClick={(e) => {
              const target = e.target as HTMLInputElement;
              target.select();
            }}
            className="w-12 text-base font-semibold text-center border-none outline-none bg-transparent text-gray-900"
            min={constraints.depth.min}
            max={constraints.depth.max}
          />
          <span className="text-sm font-medium text-gray-500">cm</span>
        </div>
      </div>
    );
  };

  const BevelTypeSelector = () => (
    <div className="grid grid-cols-4 gap-2 p-1 bg-gray-100 rounded-lg">
      {BEVEL_TYPES.map((bevel) => (
        <button
          key={bevel.id}
          type="button"
          className={cn(
            "px-3 py-2 text-sm font-medium rounded-md transition-colors",
            config.bevel === bevel.id
              ? "bg-white text-gray-900 shadow-sm"
              : "text-gray-600 hover:text-gray-900",
          )}
          onClick={() =>
            handleBevelTypeChange(
              bevel.id as "without" | "left" | "right" | "back",
            )
          }
        >
          {bevel.name}
        </button>
      ))}
    </div>
  );

  const BevelVisualization = () => {
    const selectedBevel = BEVEL_TYPES.find((b) => b.id === config.bevel);
    if (!selectedBevel) return null;

    return (
      <div className="border rounded-lg p-4 bg-gray-50">
        <div className="flex items-center justify-center h-32">
          <BevelSVG type={config.bevel} />
        </div>
        <div className="text-center mt-2">
          <p className="text-sm font-medium">{selectedBevel.name}</p>
          <p className="text-xs text-gray-500">{selectedBevel.description}</p>
        </div>
      </div>
    );
  };

  const BevelSVG = ({ type }: { type: string }) => {
    const baseProps = {
      viewBox: "0 0 400 300",
      className: "w-full h-24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "2",
    };

    switch (type) {
      case "without":
        return (
          <svg {...baseProps}>
            <rect
              x="100"
              y="75"
              width="200"
              height="150"
              fill="#f3f4f6"
              stroke="#374151"
            />
            <text
              x="200"
              y="60"
              textAnchor="middle"
              fontSize="12"
              fill="#6b7280"
            >
              {config.width} cm
            </text>
            <text
              x="85"
              y="150"
              textAnchor="middle"
              fontSize="12"
              fill="#6b7280"
              transform="rotate(-90 85 150)"
            >
              {config.height} cm
            </text>
            <text x="320" y="100" fontSize="12" fill="#6b7280">
              {config.depth} cm
            </text>
          </svg>
        );

      case "left":
        return (
          <svg {...baseProps}>
            <path
              d="M 100 75 L 300 75 L 300 225 L 100 225 L 140 185 L 140 115 Z"
              fill="#f3f4f6"
              stroke="#374151"
            />
            <text
              x="200"
              y="60"
              textAnchor="middle"
              fontSize="12"
              fill="#6b7280"
            >
              {config.width} cm
            </text>
            <text
              x="85"
              y="150"
              textAnchor="middle"
              fontSize="12"
              fill="#6b7280"
              transform="rotate(-90 85 150)"
            >
              {config.height} cm
            </text>
            <text
              x="125"
              y="150"
              textAnchor="middle"
              fontSize="12"
              fill="#6b7280"
              transform="rotate(-90 125 150)"
            >
              {config.leftSideHeight || 120} cm
            </text>
            <text x="320" y="100" fontSize="12" fill="#6b7280">
              {config.depth} cm
            </text>
          </svg>
        );

      case "right":
        return (
          <svg {...baseProps}>
            <path
              d="M 100 75 L 300 75 L 260 115 L 260 185 L 300 225 L 100 225 Z"
              fill="#f3f4f6"
              stroke="#374151"
            />
            <text
              x="200"
              y="60"
              textAnchor="middle"
              fontSize="12"
              fill="#6b7280"
            >
              {config.width} cm
            </text>
            <text
              x="85"
              y="150"
              textAnchor="middle"
              fontSize="12"
              fill="#6b7280"
              transform="rotate(-90 85 150)"
            >
              {config.height} cm
            </text>
            <text
              x="275"
              y="150"
              textAnchor="middle"
              fontSize="12"
              fill="#6b7280"
              transform="rotate(-90 275 150)"
            >
              {config.rightSideHeight || 120} cm
            </text>
            <text x="320" y="100" fontSize="12" fill="#6b7280">
              {config.depth} cm
            </text>
          </svg>
        );

      case "back":
        return (
          <svg {...baseProps}>
            <path
              d="M 100 75 L 300 75 L 300 225 L 100 225 L 100 195 L 120 175 L 120 95 L 100 75"
              fill="#f3f4f6"
              stroke="#374151"
            />
            <text
              x="200"
              y="60"
              textAnchor="middle"
              fontSize="12"
              fill="#6b7280"
            >
              {config.width} cm
            </text>
            <text
              x="85"
              y="150"
              textAnchor="middle"
              fontSize="12"
              fill="#6b7280"
              transform="rotate(-90 85 150)"
            >
              {config.height} cm
            </text>
            <text
              x="110"
              y="135"
              textAnchor="middle"
              fontSize="12"
              fill="#6b7280"
              transform="rotate(-90 110 135)"
            >
              {config.backHeight || 120} cm
            </text>
            <text
              x="110"
              y="90"
              textAnchor="middle"
              fontSize="12"
              fill="#6b7280"
            >
              {config.backDepthUpper || 34} cm
            </text>
            <text x="320" y="100" fontSize="12" fill="#6b7280">
              {config.depth} cm
            </text>
          </svg>
        );

      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Size</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-3">
            <Label className="text-sm font-medium">Enter the dimensions</Label>
            <IsometricVisualization />
          </div>

          <Separator />

          <div className="space-y-3">
            <Label className="text-sm font-medium">Bevel</Label>
            <BevelTypeSelector />
          </div>

          <Separator />

          <div className="space-y-6">
            <div className="flex items-center gap-2 mb-4">
              <Ruler className="w-5 h-5" />
              <h4 className="text-lg font-medium">Furniture Dimensions</h4>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-medium">Width</Label>
                <Badge variant="secondary">{config.width} cm</Badge>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex-1">
                  <Slider
                    value={[config.width]}
                    onValueChange={(values) =>
                      handleSliderChange("width", values)
                    }
                    min={constraints.width.min}
                    max={constraints.width.max}
                    step={1}
                    className="w-full"
                  />
                </div>
                <Input
                  type="number"
                  value={config.width}
                  onChange={(e) => {
                    const numValue = Number(e.target.value);
                    if (!isNaN(numValue)) {
                      updateField("width", numValue);
                    }
                  }}
                  onBlur={(e) => {
                    const value = Number(e.target.value);
                    if (isNaN(value)) {
                      clampField("width", constraints.width.min);
                    } else {
                      clampField("width", value);
                    }
                  }}
                  onClick={(e) => {
                    const target = e.target as HTMLInputElement;
                    target.select();
                  }}
                  className="w-36 h-16 text-2xl font-semibold px-5 py-4"
                  min={constraints.width.min}
                  max={constraints.width.max}
                />
              </div>
              <div className="flex justify-between text-xs text-gray-500">
                <span>{constraints.width.min} cm</span>
                <span>{constraints.width.max} cm</span>
              </div>
            </div>

            <Separator />

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-medium">Height</Label>
                <Badge variant="secondary">{config.height} cm</Badge>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex-1">
                  <Slider
                    value={[config.height]}
                    onValueChange={(values) =>
                      handleSliderChange("height", values)
                    }
                    min={constraints.height.min}
                    max={constraints.height.max}
                    step={1}
                    className="w-full"
                  />
                </div>
                <Input
                  type="number"
                  value={config.height}
                  onChange={(e) => {
                    const numValue = Number(e.target.value);
                    if (!isNaN(numValue)) {
                      updateField("height", numValue);
                    }
                  }}
                  onBlur={(e) => {
                    const value = Number(e.target.value);
                    if (isNaN(value)) {
                      clampField("height", constraints.height.min);
                    } else {
                      clampField("height", value);
                    }
                  }}
                  onClick={(e) => {
                    const target = e.target as HTMLInputElement;
                    target.select();
                  }}
                  className="w-36 h-16 text-2xl font-semibold px-5 py-4"
                  min={constraints.height.min}
                  max={constraints.height.max}
                />
              </div>
              <div className="flex justify-between text-xs text-gray-500">
                <span>{constraints.height.min} cm</span>
                <span>{constraints.height.max} cm</span>
              </div>
            </div>

            <Separator />

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-medium">Depth</Label>
                <Badge variant="secondary">{config.depth} cm</Badge>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex-1">
                  <Slider
                    value={[config.depth]}
                    onValueChange={(values) =>
                      handleSliderChange("depth", values)
                    }
                    min={constraints.depth.min}
                    max={constraints.depth.max}
                    step={1}
                    className="w-full"
                  />
                </div>
                <Input
                  type="number"
                  value={config.depth}
                  onChange={(e) => {
                    const numValue = Number(e.target.value);
                    if (!isNaN(numValue)) {
                      updateField("depth", numValue);
                    }
                  }}
                  onBlur={(e) => {
                    const value = Number(e.target.value);
                    if (isNaN(value)) {
                      clampField("depth", constraints.depth.min);
                    } else {
                      clampField("depth", value);
                    }
                  }}
                  onClick={(e) => {
                    const target = e.target as HTMLInputElement;
                    target.select();
                  }}
                  className="w-36 h-16 text-2xl font-semibold px-5 py-4"
                  min={constraints.depth.min}
                  max={constraints.depth.max}
                />
              </div>
              <div className="flex justify-between text-xs text-gray-500">
                <span>{constraints.depth.min} cm</span>
                <span>{constraints.depth.max} cm</span>
              </div>
            </div>
          </div>

          {config.bevel === "left" && (
            <>
              <Separator />
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm">Left side height (cm)</Label>
                  <Input
                    type="number"
                    value={config.leftSideHeight || 0}
                    onChange={(e) =>
                      updateField("leftSideHeight", Number(e.target.value) || 0)
                    }
                    onFocus={(e) => e.target.select()}
                    min="0"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm">Top height (cm)</Label>
                  <Input
                    type="number"
                    value={config.topHeight || 0}
                    onChange={(e) =>
                      updateField("topHeight", Number(e.target.value) || 0)
                    }
                    onFocus={(e) => e.target.select()}
                    min="0"
                  />
                </div>
              </div>
            </>
          )}

          {config.bevel === "right" && (
            <>
              <Separator />
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm">Right side height (cm)</Label>
                  <Input
                    type="number"
                    value={config.rightSideHeight || 0}
                    onChange={(e) =>
                      updateField(
                        "rightSideHeight",
                        Number(e.target.value) || 0,
                      )
                    }
                    onFocus={(e) => e.target.select()}
                    min="0"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm">Top height (cm)</Label>
                  <Input
                    type="number"
                    value={config.topHeight || 0}
                    onChange={(e) =>
                      updateField("topHeight", Number(e.target.value) || 0)
                    }
                    onFocus={(e) => e.target.select()}
                    min="0"
                  />
                </div>
              </div>
            </>
          )}

          {config.bevel === "back" && (
            <>
              <Separator />
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm">Back depth (upper) (cm)</Label>
                  <Input
                    type="number"
                    value={config.backDepthUpper || 0}
                    onChange={(e) =>
                      updateField("backDepthUpper", Number(e.target.value) || 0)
                    }
                    onFocus={(e) => e.target.select()}
                    min="0"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm">Back height (cm)</Label>
                  <Input
                    type="number"
                    value={config.backHeight || 0}
                    onChange={(e) =>
                      updateField("backHeight", Number(e.target.value) || 0)
                    }
                    onFocus={(e) => e.target.select()}
                    min="0"
                  />
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
