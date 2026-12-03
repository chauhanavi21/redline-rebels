import { Canvas, createPicture, PaintStyle, Picture, Skia, StrokeCap, StrokeJoin, TileMode } from '@shopify/react-native-skia';
import type { SkCanvas, SkPaint, SkPicture } from '@shopify/react-native-skia';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { drawScene, Fill, Painter } from './scene';
import type { SceneSurfaceProps } from './useRace';

function picturePainter(canvas: SkCanvas): Painter {
  const paints = new Map<string, SkPaint>();

  function paint(fill: Fill, width = 0) {
    const key = typeof fill === 'string' ? [fill, width].join('/') : null;
    const cached = key ? paints.get(key) : undefined;
    if (cached) return cached;
    const brush = Skia.Paint();
    brush.setAntiAlias(true);
    if (typeof fill === 'string') {
      brush.setColor(Skia.Color(fill));
    } else {
      brush.setShader(Skia.Shader.MakeLinearGradient(
        Skia.Point(...fill.from),
        Skia.Point(...fill.to),
        fill.stops.map(([, color]) => Skia.Color(color)),
        fill.stops.map(([offset]) => offset),
        TileMode.Clamp,
      ));
    }
    if (width) {
      brush.setStyle(PaintStyle.Stroke);
      brush.setStrokeWidth(width);
      brush.setStrokeCap(StrokeCap.Round);
      brush.setStrokeJoin(StrokeJoin.Round);
    }
    if (key) paints.set(key, brush);
    return brush;
  }

  function path(points: number[]) {
    const shape = Skia.PathBuilder.Make();
    shape.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) shape.lineTo(points[i], points[i + 1]);
    return shape;
  }

  return {
    rect(x, y, width, height, fill) {
      canvas.drawRect(Skia.XYWHRect(x, y, width, height), paint(fill));
    },
    polygon(points, fill) {
      const shape = path(points);
      shape.close();
      canvas.drawPath(shape.detach(), paint(fill));
    },
    line(points, color, width) {
      canvas.drawPath(path(points).detach(), paint(color, width));
    },
    ellipse(x, y, rx, ry, fill) {
      canvas.drawOval(Skia.XYWHRect(x - rx, y - ry, 2 * rx, 2 * ry), paint(fill));
    },
  };
}

export default function SceneSurface({ raceRef, registerFrame }: SceneSurfaceProps) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [picture, setPicture] = useState<SkPicture>();

  useEffect(() => {
    const { width, height } = size;
    if (!width || !height) return;
    const render = (clock: number) => {
      setPicture(createPicture((canvas) => {
        drawScene(picturePainter(canvas), raceRef.current, width, height, clock);
      }));
    };
    return registerFrame(render);
  }, [raceRef, registerFrame, size]);

  return (
    <View style={StyleSheet.absoluteFill} onLayout={({ nativeEvent }) => {
      const { width, height } = nativeEvent.layout;
      setSize({ width, height });
    }} pointerEvents="none">
      <Canvas style={StyleSheet.absoluteFill}>
        {picture && <Picture picture={picture} />}
      </Canvas>
    </View>
  );
}
