import type { Dimensions } from "@/types/furniture-types"

// Standard material thicknesses in mm
const STANDARD_THICKNESSES = {
  PARTICLE_BOARD: 16,
  BACK_PANEL: 3,
}

// Standard material sheet sizes in mm
const STANDARD_SHEET_SIZES = {
  PARTICLE_BOARD: { width: 2750, height: 1830 },
  BACK_PANEL: { width: 2745, height: 1700 },
}

// Edge banding width in mm
const EDGE_BANDING_WIDTH = 1

interface MaterialSheet {
  type: string
  thickness: number
  width: number
  height: number
  code: string
  count: number
  area: number
}

interface Part {
  id: number
  material: string
  width: number
  height: number
  thickness: number
  edgeBanding: string[] // Array of edges that need banding: "top", "bottom", "left", "right"
  count: number
  description: string
  holes?: {
    type: string
    x: number
    y: number
  }[]
}

interface Hardware {
  type: string
  count: number
}

export interface CutList {
  materials: MaterialSheet[]
  parts: Part[]
  hardware: Hardware[]
  totalArea: number
  totalEdgeBanding: number
  constructionType?: string
  furnitureType?: string
  dimensionsText?: string
}

interface BaseConfig {
  type: string;
  height: number;
  legStyle?: string;
  legColor?: string;
  hasAdjustableFeet?: boolean;
}

interface DoorConfig {
  hasDoors: boolean;
  type: string;
  material?: string;
  color?: string;
  handleType?: string;
  handleColor?: string;
  softClose?: boolean;
}

interface DrawerConfig {
  hasDrawers: boolean;
  count: number;
  material?: string;
  color?: string;
  handleType?: string;
  handleColor?: string;
  softClose?: boolean;
  fullExtension?: boolean;
}

interface BackPanelConfig {
  inset: boolean;
  thickness: number;
  noOffset?: boolean;
  material?: string;
  color?: string;
}

export function generateCutList(
  furnitureType: string,
  dimensions: Dimensions,
  hasDoors: boolean,
  shelfCount: number,
  columnCount: number,
  materialCode = "U780_9",
  doorMaterialCode = "H1334_9",
  backPanelCode = "W1000_9",
  drawerConfig?: DrawerConfig,
  baseConfig?: BaseConfig,
  backPanelConfig?: BackPanelConfig,
): CutList {
  const width = dimensions.width
  const height = dimensions.height
  const depth = dimensions.depth

  const panelThickness = STANDARD_THICKNESSES.PARTICLE_BOARD
  const backPanelThickness = backPanelConfig?.thickness || STANDARD_THICKNESSES.BACK_PANEL

  const parts: Part[] = []
  const materials: MaterialSheet[] = []
  const hardware: Hardware[] = []

  let partId = 1
  let totalArea = 0
  let totalEdgeBanding = 0
  let euroScrewCount = 0
  let hingeCount = 0
  let drawerSlideCount = 0
  let drawerHandleCount = 0
  let doorHandleCount = 0

  // Calculate internal dimensions
  const internalWidth = width - 2 * panelThickness
  const internalHeight = height - 2 * panelThickness
  const internalDepth = depth - panelThickness

  // Add side panels
  for (let i = 0; i < 2; i++) {
    // Generate mounting strip holes
    const holeSpacing = 32; // 32mm standard spacing
    const edgeMarginTop = 50; // 50mm from top
    const edgeMarginBottom = 50; // 50mm from bottom
    const frontBackMargin = 37; // 37mm from front/back edges
    const usableHeight = height - edgeMarginTop - edgeMarginBottom;
    const holeCount = Math.floor(usableHeight / holeSpacing) + 1;
    
    // Create mounting strip holes array
    const mountingHoles: Array<{ type: string; x: number; y: number }> = [
      { type: "euro", x: 32, y: 32 },
      { type: "euro", x: 32, y: height - 32 },
      { type: "euro", x: depth - 32, y: 32 },
      { type: "euro", x: depth - 32, y: height - 32 },
    ];
    
    // Add mounting strip holes (two rows per side)
    for (let j = 0; j < holeCount; j++) {
      const yPos = edgeMarginBottom + (j * holeSpacing);
      mountingHoles.push(
        { type: "mounting", x: frontBackMargin, y: yPos },
        { type: "mounting", x: depth - frontBackMargin, y: yPos }
      );
    }
    
    parts.push({
      id: partId++,
      material: materialCode,
      width: depth,
      height: height,
      thickness: panelThickness,
      edgeBanding: ["top", "bottom", "front", "back"],
      count: 1,
      description: `Side panel ${i === 0 ? "left" : "right"} with mounting strips`,
      holes: mountingHoles,
    })

    totalArea += (depth * height * panelThickness) / 1000000 // Convert to m²
    totalEdgeBanding += (2 * depth + 2 * height) / 1000 // Convert to m
    euroScrewCount += 4
  }

  // Add top and bottom panels
  for (let i = 0; i < 2; i++) {
    parts.push({
      id: partId++,
      material: materialCode,
      width: internalWidth,
      height: depth,
      thickness: panelThickness,
      edgeBanding: ["front", "back"],
      count: 1,
      description: `${i === 0 ? "Top" : "Bottom"} panel`,
      holes: [
        { type: "edge", x: 70, y: 32 },
        { type: "edge", x: internalWidth - 70, y: 32 },
      ],
    })

    totalArea += (internalWidth * depth * panelThickness) / 1000000
    totalEdgeBanding += (2 * depth) / 1000
    euroScrewCount += 2
  }

  // Add shelves
  if (shelfCount > 0) {
    const shelfWidth = internalWidth / (columnCount + 1)

    for (let i = 0; i < shelfCount; i++) {
      for (let j = 0; j <= columnCount; j++) {
        parts.push({
          id: partId++,
          material: materialCode,
          width: shelfWidth,
          height: depth - 10, // Slightly less deep than the cabinet
          thickness: panelThickness,
          edgeBanding: ["front"],
          count: 1,
          description: `Shelf ${i + 1}, compartment ${j + 1}`,
          holes: [
            { type: "edge", x: 70, y: 32 },
            { type: "edge", x: shelfWidth - 70, y: 32 },
          ],
        })

        totalArea += (shelfWidth * (depth - 10) * panelThickness) / 1000000
        totalEdgeBanding += depth / 1000
        euroScrewCount += 2
      }
    }
  }

  // Add vertical dividers for columns
  if (columnCount > 0) {
    for (let i = 0; i < columnCount; i++) {
      parts.push({
        id: partId++,
        material: materialCode,
        width: depth - 10,
        height: internalHeight,
        thickness: panelThickness,
        edgeBanding: ["front", "top", "bottom"],
        count: 1,
        description: `Vertical divider ${i + 1}`,
        holes: [
          { type: "euro", x: 32, y: 32 },
          { type: "euro", x: 32, y: internalHeight - 32 },
        ],
      })

      totalArea += ((depth - 10) * internalHeight * panelThickness) / 1000000
      totalEdgeBanding += (depth + 2 * internalHeight) / 1000
      euroScrewCount += 2
    }
  }

  // Add automatic middle vertical panel if width exceeds 122cm
  if (width > 1220 && (furnitureType === "cabinet" || furnitureType === "sideboard")) {
    parts.push({
      id: partId++,
      material: materialCode,
      width: depth - 10,
      height: internalHeight,
      thickness: panelThickness,
      edgeBanding: ["front", "top", "bottom"],
      count: 1,
      description: "Middle vertical panel (automatic)",
      holes: [
        { type: "euro", x: 32, y: 32 },
        { type: "euro", x: 32, y: internalHeight - 32 },
      ],
    })

    totalArea += ((depth - 10) * internalHeight * panelThickness) / 1000000
    totalEdgeBanding += (depth + 2 * internalHeight) / 1000
    euroScrewCount += 2
  }

  // Add back panel
  const backPanelInset = backPanelConfig?.inset ? 10 : 0;
  
  parts.push({
    id: partId++,
    material: backPanelCode,
    width: internalWidth + backPanelInset, // Slightly wider to fit in the groove
    height: internalHeight + backPanelInset,
    thickness: backPanelThickness,
    edgeBanding: [],
    count: 1,
    description: "Back panel",
    holes: [],
  })

  totalArea += ((internalWidth + backPanelInset) * (internalHeight + backPanelInset) * backPanelThickness) / 1000000

  // Add doors if needed
  if (hasDoors) {
    const doorCount = columnCount > 0 ? columnCount + 1 : 2
    const doorWidth = internalWidth / doorCount

    for (let i = 0; i < doorCount; i++) {
      parts.push({
        id: partId++,
        material: doorMaterialCode,
        width: doorWidth - 4, // 2mm gap on each side
        height: internalHeight - 4,
        thickness: panelThickness,
        edgeBanding: ["top", "bottom", "left", "right"],
        count: 1,
        description: `Door ${i + 1}`,
        holes: [
          { type: "hinge", x: 100, y: 21 },
          { type: "hinge", x: 100, y: internalHeight - 100 },
        ],
      })

      totalArea += ((doorWidth - 4) * (internalHeight - 4) * panelThickness) / 1000000
      totalEdgeBanding += (2 * (doorWidth - 4) + 2 * (internalHeight - 4)) / 1000
      hingeCount += 2
      doorHandleCount++;
    }
  }

  // Add drawers if needed
  if (drawerConfig?.hasDrawers) {
    const drawerCount = drawerConfig.count || 2;
    const totalDrawerHeight = height / 3; // Allocate 1/3 of height for drawers
    const drawerHeight = totalDrawerHeight / drawerCount;
    
    // Account for mounting type in drawer dimensions
    const mountingType = drawerConfig.mountingType || "overlay";
    // Inset drawers fit inside frame, overlay drawers cover panel edges
    const drawerFrontWidthReduction = mountingType === "inset" ? 10 : 5;
    
    for (let i = 0; i < drawerCount; i++) {
      // Drawer front - dimensions vary based on mounting type
      parts.push({
        id: partId++,
        material: drawerConfig.material ? drawerConfig.material : materialCode,
        width: internalWidth - drawerFrontWidthReduction,
        height: drawerHeight - 10,
        thickness: panelThickness,
        edgeBanding: ["top", "bottom", "left", "right"],
        count: 1,
        description: `Drawer ${i+1} front (${mountingType})`,
        holes: [],
      });
      
      totalArea += ((internalWidth - drawerFrontWidthReduction) * (drawerHeight - 10) * panelThickness) / 1000000;
      totalEdgeBanding += (2 * (internalWidth - drawerFrontWidthReduction) + 2 * (drawerHeight - 10)) / 1000;
      
      // Drawer sides (2)
      parts.push({
        id: partId++,
        material: materialCode,
        width: depth - 30, // Shorter than cabinet depth to allow for slides
        height: drawerHeight - 30,
        thickness: panelThickness,
        edgeBanding: ["top", "bottom"],
        count: 2,
        description: `Drawer ${i+1} sides`,
        holes: [],
      });
      
      totalArea += 2 * ((depth - 30) * (drawerHeight - 30) * panelThickness) / 1000000;
      totalEdgeBanding += 2 * (2 * (depth - 30)) / 1000;
      
      // Drawer back
      parts.push({
        id: partId++,
        material: materialCode,
        width: internalWidth - 40, // Smaller to account for side panels
        height: drawerHeight - 30,
        thickness: panelThickness,
        edgeBanding: ["top", "bottom"],
        count: 1,
        description: `Drawer ${i+1} back`,
        holes: [],
      });
      
      totalArea += ((internalWidth - 40) * (drawerHeight - 30) * panelThickness) / 1000000;
      totalEdgeBanding += (2 * (internalWidth - 40)) / 1000;
      
      // Drawer bottom
      parts.push({
        id: partId++,
        material: backPanelCode, // Often uses thinner material
        width: internalWidth - 40,
        height: depth - 30,
        thickness: backPanelThickness,
        edgeBanding: [],
        count: 1,
        description: `Drawer ${i+1} bottom`,
        holes: [],
      });
      
      totalArea += ((internalWidth - 40) * (depth - 30) * backPanelThickness) / 1000000;
      
      // Add drawer hardware
      drawerSlideCount++;
      drawerHandleCount++;
    }
  }

  // Add base parts if needed
  if (baseConfig && baseConfig.type !== "standard") {
    const baseHeight = baseConfig.height;
    
    if (baseConfig.type === "plinth") {
      // Front plinth
      parts.push({
        id: partId++,
        material: materialCode,
        width: width - 10,
        height: baseHeight,
        thickness: panelThickness,
        edgeBanding: ["top", "bottom"],
        count: 1,
        description: "Plinth front",
        holes: [],
      });
      
      totalArea += ((width - 10) * baseHeight * panelThickness) / 1000000;
      totalEdgeBanding += (2 * (width - 10)) / 1000;
      
      // Side plinths (2)
      parts.push({
        id: partId++,
        material: materialCode,
        width: depth - 10 - panelThickness,
        height: baseHeight,
        thickness: panelThickness,
        edgeBanding: ["top", "bottom"],
        count: 2,
        description: "Plinth sides",
        holes: [],
      });
      
      totalArea += 2 * ((depth - 10 - panelThickness) * baseHeight * panelThickness) / 1000000;
      totalEdgeBanding += 2 * (2 * (depth - 10 - panelThickness)) / 1000;
    }
    else if (baseConfig.type === "legs") {
      // Calculate leg count including middle legs if width > 80cm
      let legCount = 4; // Default corner legs
      
      if (width > 800) {
        // Add middle legs (one per 80cm span after first 80cm)
        const extraSpan = width - 800;
        const middleLegCount = Math.floor(extraSpan / 800) + 1;
        legCount += middleLegCount * 2; // Two rows (front and back)
      }
      
      // No additional parts, just hardware
      hardware.push({
        type: `${baseConfig.legStyle || "Round"} furniture legs`,
        count: legCount
      });
      
      if (baseConfig.hasAdjustableFeet) {
        hardware.push({
          type: "Adjustable feet",
          count: legCount
        });
      }
    }
    else if (baseConfig.type === "wall-mounted") {
      // Calculate bracket count (2 minimum, add 1 for every 120cm width)
      let bracketCount = 2;
      if (width > 1200) {
        bracketCount += Math.floor((width - 1200) / 1200) + 1;
      }
      
      hardware.push({
        type: "Wall mounting brackets",
        count: bracketCount
      });
      
      hardware.push({
        type: "Wall mounting screws (M8x80mm)",
        count: bracketCount * 2 // 2 screws per bracket
      });
      
      hardware.push({
        type: "Wall plugs (heavy duty)",
        count: bracketCount * 2
      });
      
      hardware.push({
        type: "Wall mounting rail",
        count: 1
      });
    }
  }

  // Calculate material sheets needed
  const particleBoardArea = totalArea - ((internalWidth + 10) * (internalHeight + 10) * backPanelThickness) / 1000000
  const backPanelArea = ((internalWidth + 10) * (internalHeight + 10) * backPanelThickness) / 1000000

  const particleBoardSheetArea =
    (STANDARD_SHEET_SIZES.PARTICLE_BOARD.width * STANDARD_SHEET_SIZES.PARTICLE_BOARD.height) / 1000000
  const backPanelSheetArea = (STANDARD_SHEET_SIZES.BACK_PANEL.width * STANDARD_SHEET_SIZES.BACK_PANEL.height) / 1000000

  const particleBoardSheetCount = Math.ceil(particleBoardArea / particleBoardSheetArea)
  const backPanelSheetCount = Math.ceil(backPanelArea / backPanelSheetArea)

  materials.push({
    type: "Laminated Particle Board (LDSB)",
    thickness: panelThickness,
    width: STANDARD_SHEET_SIZES.PARTICLE_BOARD.width,
    height: STANDARD_SHEET_SIZES.PARTICLE_BOARD.height,
    code: materialCode,
    count: particleBoardSheetCount,
    area: particleBoardArea,
  })

  if (hasDoors) {
    const doorCount = columnCount > 0 ? columnCount + 1 : 2
    materials.push({
      type: "Laminated Particle Board (LDSB)",
      thickness: panelThickness,
      width: STANDARD_SHEET_SIZES.PARTICLE_BOARD.width,
      height: STANDARD_SHEET_SIZES.PARTICLE_BOARD.height,
      code: doorMaterialCode,
      count: 1,
      area: (doorCount * (internalWidth / doorCount - 4) * (internalHeight - 4) * panelThickness) / 1000000,
    })
  }

  materials.push({
    type: "Particle Board (DVP)",
    thickness: backPanelThickness,
    width: STANDARD_SHEET_SIZES.BACK_PANEL.width,
    height: STANDARD_SHEET_SIZES.BACK_PANEL.height,
    code: backPanelCode,
    count: backPanelSheetCount,
    area: backPanelArea,
  })

  // Add hardware
  hardware.push({
    type: "Euro screws",
    count: euroScrewCount,
  })

  if (hasDoors) {
    hardware.push({
      type: "Door hinges",
      count: hingeCount,
    })
    
    hardware.push({
      type: "Door handles",
      count: doorHandleCount,
    })
  }
  
  if (drawerConfig?.hasDrawers) {
    hardware.push({
      type: "Drawer slides" + (drawerConfig.fullExtension ? " (full extension)" : ""),
      count: drawerSlideCount * 2, // Pairs of slides
    })
    
    hardware.push({
      type: "Drawer handles",
      count: drawerHandleCount,
    })
  }

  return {
    materials,
    parts,
    hardware,
    totalArea,
    totalEdgeBanding,
    constructionType: backPanelConfig?.inset ? "Inset back panel" : "Standard construction",
    furnitureType: furnitureType.charAt(0).toUpperCase() + furnitureType.slice(1),
    dimensionsText: `${width}W × ${height}H × ${depth}D mm`
  }
}

/**
 * Exports the cut list to HTML format
 */
export function cutListToHTML(cutList: CutList, customerName = "", orderNumber = ""): string {
  let html = `
    <html>
    <head>
      <title>Cut List - Order #${orderNumber}</title>
      <style>
        body { font-family: Arial, sans-serif; margin: 20px; }
        h1, h2, h3 { color: #333; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
        th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
        th { background-color: #f2f2f2; }
        .header { display: flex; justify-content: space-between; align-items: center; }
        .summary { background-color: #f9f9f9; padding: 10px; margin-bottom: 20px; }
      </style>
    </head>
    <body>
      <div class="header">
        <div>
          <h1>Cut List Specification</h1>
          <p>Furniture type: ${cutList.furnitureType || "Custom furniture"}</p>
          <p>Dimensions: ${cutList.dimensionsText || "Custom dimensions"}</p>
        </div>
        <div>
          <p><strong>Order:</strong> #${orderNumber}</p>
          <p><strong>Customer:</strong> ${customerName}</p>
          <p><strong>Date:</strong> ${new Date().toLocaleDateString()}</p>
        </div>
      </div>
      
      <div class="summary">
        <h3>Summary</h3>
        <p>Construction type: ${cutList.constructionType || "Standard"}</p>
        <p>Total material area: ${cutList.totalArea.toFixed(3)} m²</p>
        <p>Total edge banding: ${cutList.totalEdgeBanding.toFixed(2)} m</p>
      </div>
      
      <h2>Materials</h2>
      <table>
        <thead>
          <tr>
            <th>Material</th>
            <th>Dimensions</th>
            <th>Code</th>
            <th>Quantity</th>
            <th>Area</th>
          </tr>
        </thead>
        <tbody>
  `;
  
  cutList.materials.forEach(material => {
    html += `
      <tr>
        <td>${material.type}</td>
        <td>${material.width}x${material.height}x${material.thickness} mm</td>
        <td>${material.code}</td>
        <td>${material.count} pcs</td>
        <td>${material.area.toFixed(3)} m²</td>
      </tr>
    `;
  });
  
  html += `
        </tbody>
      </table>
      
      <h2>Parts</h2>
      <table>
        <thead>
          <tr>
            <th>No</th>
            <th>Description</th>
            <th>Material</th>
            <th>Dimensions</th>
            <th>Edge Banding</th>
            <th>Qty</th>
          </tr>
        </thead>
        <tbody>
  `;
  
  cutList.parts.forEach(part => {
    html += `
      <tr>
        <td>${part.id}</td>
        <td>${part.description}</td>
        <td>${part.material}</td>
        <td>${part.width} x ${part.height} x ${part.thickness} mm</td>
        <td>${part.edgeBanding.length > 0 ? part.edgeBanding.join(", ") : "None"}</td>
        <td>${part.count}</td>
      </tr>
    `;
  });
  
  html += `
        </tbody>
      </table>
      
      <h2>Hardware</h2>
      <table>
        <thead>
          <tr>
            <th>Item</th>
            <th>Quantity</th>
          </tr>
        </thead>
        <tbody>
  `;
  
  cutList.hardware.forEach(item => {
    html += `
      <tr>
        <td>${item.type}</td>
        <td>${item.count} pcs</td>
      </tr>
    `;
  });
  
  html += `
        </tbody>
      </table>
    </body>
    </html>
  `;
  
  return html;
}
