import * as THREE from "three"

/**
 * Creates a shape for a side panel with a potential top bevel cut.
 * @param width Width of the panel (depth of the furniture)
 * @param height Height of the panel (height of the furniture - or specific side height)
 * @param topSlope Defines the bevel cut at the top.
 *                 If 0, it's a rectangle.
 *                 If > 0, the top edge slopes down.
 *                 Actually, for a side panel in a bevel config:
 *                 - The "width" of this geometry usually corresponds to the furniture DEPTH.
 *                 - The "height" corresponds to the furniture HEIGHT.
 *                 However, bevels usually cut the CORNER of the furniture (front view).
 *                 So a Left Bevel means the Left Side Panel is SHORTER.
 *                 It doesn't change shape, it just gets shorter.
 *                 
 *                 WAIT. Let's re-read the requirement.
 *                 "Left Bevel: Top-left corner cutout (15% width)"
 *                 So the Left Side Panel is simply shorter?
 *                 Let's check the 2D visualizer logic.
 *                 
 *                 "Left Side Height" is user configurable.
 *                 "Top Height" is user configurable.
 *                 
 *                 If I have a Left Bevel:
 *                 The Left Side Panel connects to the Top Panel via a Slanted Panel.
 *                 The Left Side Panel itself is just a rectangular box, but shorter than the full height.
 *                 
 *                 The Right Side Panel (if no right bevel) is full height.
 *                 
 *                 The Top Panel is no longer a simple full-width board.
 *                 It starts from the Right (full height) and goes to the start of the bevel.
 *                 Then there is a "Bevel Panel" connecting the Top Panel to the Left Side Panel.
 *                 
 *                 So, Side Panels might just be boxes with different heights.
 *                 The TRICKY part is the Top Panel and the Bevel Panel.
 *                 
 *                 Let's assume Side Panels are just boxes for now, as per the layout.
 *                 
 *                 Back Bevel: "Back-right triangular cutout".
 *                 This usually means the Back Panel is shorter, or the Side Panels have a cut at the back-top?
 *                 "Back Bevel: Back-right triangular cutout (10% width)" - typically means a chamfer at the back.
 *                 If it's a "Back Bevel", usually the TOP-BACK corner is cut.
 *                 So the Side Panels would need a shape that is not a rectangle if the cut is visible from the side.
 *                 
 *                 Let's look at `normalizeBevelConfig` in `utils/bevel-helpers.ts`:
 *                 case "back":
 *                   bevelDepth = clampDepth(config.backDepthUpper, dimensions.depth)
 *                   backHeight = clampHeight(config.backHeight, fullHeight)
 *                   
 *                 This implies the back of the furniture is lower (`backHeight`) and there is a slope from `fullHeight` at the front to `backHeight` at the back, covering a depth of `backDepthUpper`.
 *                 
 *                 So for a Back Bevel:
 *                 The Side Panels (Left and Right) are NOT rectangles. They are polygons.
 *                 They are full height at the front.
 *                 At `depth - bevelDepth`, they start sloping down to `backHeight` at the back.
 */

export const createSidePanelShape = (
    depth: number,
    height: number,
    backBevel?: {
        height: number // The height at the very back
        depth: number // How far from the back the slope starts
    }
): THREE.Shape => {
    const shape = new THREE.Shape()

    // Start at bottom-left (front-bottom locally, depends on rotation)
    // Let's assume:
    // x axis = depth (0 to depth)
    // y axis = height (0 to height)

    shape.moveTo(0, 0)
    shape.lineTo(depth, 0)

    if (backBevel) {
        // Back bevel logic
        // We assume x=0 is front, x=depth is back
        // So at x=depth (back), height is backBevel.height
        // The slope starts at x = depth - backBevel.depth

        // Line up to the back bottom
        // Line up to back top (shortened)
        shape.lineTo(depth, backBevel.height)

        // Line to the start of the bevel
        shape.lineTo(depth - backBevel.depth, height)

        // Line to front top
        shape.lineTo(0, height)
    } else {
        // Standard rectangle
        shape.lineTo(depth, height)
        shape.lineTo(0, height)
    }

    shape.lineTo(0, 0) // Close shape

    return shape
}

/**
 * Creates a shape for a side panel with a left/right bevel cut at the top.
 * This creates a trapezoidal shape where the top edge slopes from one height to another.
 * 
 * @param depth Depth of the panel (furniture depth)
 * @param frontHeight Height at the front edge
 * @param backHeight Height at the back edge
 * @param topWidth Width of the top panel (determines where the bevel starts)
 */
export const createBeveledSidePanelShape = (
    depth: number,
    frontHeight: number,
    backHeight: number,
    bevelStartDepth?: number // Where the bevel starts from the front (optional)
): THREE.Shape => {
    const shape = new THREE.Shape()

    // x axis = depth (0 = front, depth = back)
    // y axis = height (0 = bottom)

    shape.moveTo(0, 0) // Front bottom
    shape.lineTo(depth, 0) // Back bottom
    shape.lineTo(depth, backHeight) // Back top

    if (bevelStartDepth !== undefined && bevelStartDepth > 0 && bevelStartDepth < depth) {
        // If there's a specific bevel start point, create a more complex shape
        shape.lineTo(bevelStartDepth, frontHeight) // Bevel transition point
    }

    shape.lineTo(0, frontHeight) // Front top
    shape.lineTo(0, 0) // Close shape

    return shape
}

/**
 * Creates the geometry for the Top Panel logic.
 * 
 * If we have Left/Right bevels, the Top Panel is split into:
 * 1. The main flat top part.
 * 2. The slanted bevel part.
 * 
 * This function returns the geometry for the slanted part (Bevel Panel).
 */
export const createSlantedBevelGeometry = (
    width: number,      // Horizontal width of the bevel (e.g. 15% of furniture width)
    height: number,     // Vertical height of the bevel (diff between top height and side height)
    depth: number,      // Depth of the panel
    thickness: number   // Thickness of the board
): THREE.BufferGeometry => {
    // We can create a shape and extrude it.
    // The shape is a trapezoid or just a rectangle rotated?
    // It's a board of size sqrt(width^2 + height^2) x depth.
    // Rotated by angle atan(height/width).

    const length = Math.sqrt(width * width + height * height)
    const geometry = new THREE.BoxGeometry(length, thickness, depth)

    // We need to rotate it to match the slope.
    // But doing it here might be complex to align. 
    // Easier to return the geometry and let the caller position/rotate it
    // OR return a custom BufferGeometry with correct vertices.

    // Let's stick to BoxGeometry and handle rotation in the component for simplicity,
    // essentially treating it like another panel.

    return geometry
}
