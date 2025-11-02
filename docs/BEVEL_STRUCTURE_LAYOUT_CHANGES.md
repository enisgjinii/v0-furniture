# Bevel Structure Layout Changes

## Overview
Updated the Structure Layout visualization to dynamically adapt when users enable bevel configurations (left, right, or back bevel).

## Changes Made

### 1. Enhanced Bevel Visualization (`components/furniture-2d-structure-visualizer.tsx`)

#### Updated Interface
- Extended `bevelConfig` interface to include all bevel types:
  - `topHeight` - for left/right bevels
  - `backDepthUpper` - for back bevel depth
  - `backHeight` - for back bevel height

#### New Helper Functions
- **`isPointInBeveledArea(x, y)`**: Determines if a point falls within the beveled region
- **`getEffectiveCompartmentBounds(compartment)`**: Calculates the actual usable space for compartments, excluding beveled areas

#### Visual Improvements
- **Bevel Area Shading**: Added semi-transparent gray overlay to clearly show beveled regions
- **Accurate Outlines**: Updated SVG path rendering for all bevel types:
  - **Left Bevel**: Creates a cutout on the left side (15% of width)
  - **Right Bevel**: Creates a cutout on the right side (15% of width)
  - **Back Bevel**: Creates a cutout on the back-right corner (10% of width)

#### Compartment Adaptation
- Compartments now automatically adjust their boundaries to avoid beveled areas
- Compartments that would be completely within a bevel are hidden
- Effective bounds are calculated based on bevel type and dimensions

## How It Works

### Left Bevel
- Bevel occupies the top-left corner (15% width × specified height)
- Compartments in this area are pushed down or to the right
- Visual indicator shows the beveled region in light gray

### Right Bevel
- Bevel occupies the top-right corner (15% width × specified height)
- Compartments in this area are pushed down or to the left
- Visual indicator shows the beveled region in light gray

### Back Bevel
- Bevel occupies the back-right corner (10% width × specified height)
- Compartments adjust to avoid this triangular region
- Visual indicator shows the beveled region in light gray

## User Experience
1. User selects a bevel type in the Bevel tab
2. Structure Layout immediately updates to show the beveled shape
3. Beveled area is shaded to indicate it's not usable for compartments
4. Existing compartments automatically adjust to fit within the usable space
5. New compartments can only be created in the usable (non-beveled) area

## Technical Details
- Bevel dimensions are proportional to furniture dimensions
- All calculations use actual dimensions (cm) and convert to display pixels
- Compartment bounds are recalculated whenever bevel config changes
- The visualization maintains proper scaling across different screen sizes
