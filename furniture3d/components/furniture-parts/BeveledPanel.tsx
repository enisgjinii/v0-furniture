"use client"
import React from 'react';
import { ExtrudeGeometry, Shape } from 'three';
import { createBeveledShape } from '@/utils/bevel-utils';
import { BevelConfig } from '@/store/furniture-store';

interface BeveledPanelProps {
  args: [number, number, number];
  bevelConfig: BevelConfig;
  panelType: 'top' | 'bottom' | 'left' | 'right' | 'back';
}

const BeveledPanel: React.FC<
  Omit<JSX.IntrinsicElements['mesh'], 'args' | 'geometry'> & BeveledPanelProps
> = ({ args, bevelConfig, panelType, ...props }) => {
  const [width, height, depth] = args;

  const geometry = React.useMemo(() => {
    const shape = createBeveledShape(width, height, bevelConfig, panelType);
    const extrudeSettings = {
      steps: 1,
      depth,
      bevelEnabled: false,
    };
    return new ExtrudeGeometry(shape, extrudeSettings);
  }, [width, height, depth, bevelConfig, panelType]);

  return (
    <mesh {...props} geometry={geometry}>
      {props.children}
    </mesh>
  );
};

export default BeveledPanel;