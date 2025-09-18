import * as XLSX from "xlsx"

// Type definitions for the cutting list system
export interface EdgeConfig {
  selected: boolean
  name: string
}

export interface LineItem {
  material_name: string
  plate_number: string | number
  plate_notes?: string
  quantity: number
  length: number
  width: number
  grain_direction: 0 | 1
  edges: {
    front: EdgeConfig
    back: EdgeConfig
    left: EdgeConfig
    right: EdgeConfig
  }
}

export interface CuttingListInput {
  order_number: string
  line_items: LineItem[]
}

export interface CuttingListResult {
  order_number: string
  rows_written: number
  file_name: string
  file_url: string
  next_actions: string[]
}

export interface CuttingListError {
  code: string
  message: string
  field_errors?: Record<string, string>
}

export function transformOrderToCuttingList(order: any): CuttingListInput {
  const lineItems: LineItem[] = []

  if (order.order_items && Array.isArray(order.order_items)) {
    order.order_items.forEach((item: any, index: number) => {
      // Extract material information
      const materialName = item.material || order.materials?.material || "Unknown Material"
      const finish = item.finish || order.materials?.finish || ""
      const edgeBanding = item.edge_banding || order.materials?.edge_banding || ""

      // Create material name with finish if available
      const fullMaterialName = finish ? `${materialName} - ${finish}` : materialName

      // Create line item
      const lineItem: LineItem = {
        material_name: fullMaterialName,
        plate_number: index + 1, // Sequential plate numbering
        plate_notes: item.notes || "",
        quantity: item.quantity || 1,
        length: Number.parseFloat(item.height) || Number.parseFloat(item.depth) || 0,
        width: Number.parseFloat(item.width) || 0,
        grain_direction: 0, // Default grain direction
        edges: {
          front: {
            selected: !!edgeBanding,
            name: edgeBanding || "",
          },
          back: {
            selected: !!edgeBanding,
            name: edgeBanding || "",
          },
          left: {
            selected: !!edgeBanding,
            name: edgeBanding || "",
          },
          right: {
            selected: !!edgeBanding,
            name: edgeBanding || "",
          },
        },
      }

      lineItems.push(lineItem)
    })
  } else {
    // Fallback: create a single line item from order dimensions
    const dimensions = order.dimensions || {}
    const materials = order.materials || {}

    const lineItem: LineItem = {
      material_name: materials.material || "Unknown Material",
      plate_number: 1,
      plate_notes: order.notes || "",
      quantity: 1,
      length: Number.parseFloat(dimensions.height) || Number.parseFloat(dimensions.depth) || 0,
      width: Number.parseFloat(dimensions.width) || 0,
      grain_direction: 0,
      edges: {
        front: { selected: false, name: "" },
        back: { selected: false, name: "" },
        left: { selected: false, name: "" },
        right: { selected: false, name: "" },
      },
    }

    lineItems.push(lineItem)
  }

  return {
    order_number: order.id.slice(0, 8), // Use first 8 chars of order ID
    line_items: lineItems,
  }
}

// Validation functions
export function validateCuttingListInput(input: any): CuttingListInput {
  const errors: Record<string, string> = {}

  // Validate order_number
  if (!input.order_number || typeof input.order_number !== "string" || input.order_number.trim() === "") {
    errors.order_number = "Order number is required and must be a non-empty string"
  }

  // Validate line_items
  if (!input.line_items || !Array.isArray(input.line_items) || input.line_items.length === 0) {
    errors.line_items = "At least one line item is required"
  } else {
    input.line_items.forEach((item: any, index: number) => {
      const prefix = `line_items[${index}]`

      // Required fields
      if (!item.material_name || typeof item.material_name !== "string") {
        errors[`${prefix}.material_name`] = "Material name is required"
      }

      if (!item.plate_number) {
        errors[`${prefix}.plate_number`] = "Plate number is required"
      }

      // Numeric validations with coercion
      const quantity = Number.parseInt(item.quantity)
      if (isNaN(quantity) || quantity < 1) {
        errors[`${prefix}.quantity`] = "Quantity must be an integer >= 1"
      } else {
        item.quantity = quantity
      }

      const length = Number.parseFloat(item.length)
      if (isNaN(length) || length <= 0) {
        errors[`${prefix}.length`] = "Length must be a number > 0"
      } else {
        item.length = length
      }

      const width = Number.parseFloat(item.width)
      if (isNaN(width) || width <= 0) {
        errors[`${prefix}.width`] = "Width must be a number > 0"
      } else {
        item.width = width
      }

      // Grain direction validation
      if (item.grain_direction !== 0 && item.grain_direction !== 1) {
        errors[`${prefix}.grain_direction`] = "Grain direction must be 0 or 1"
      }

      // Edge validation
      if (!item.edges || typeof item.edges !== "object") {
        errors[`${prefix}.edges`] = "Edges configuration is required"
      } else {
        ;["front", "back", "left", "right"].forEach((edge) => {
          const edgeConfig = item.edges[edge]
          if (!edgeConfig || typeof edgeConfig !== "object") {
            errors[`${prefix}.edges.${edge}`] = `${edge} edge configuration is required`
          } else {
            if (edgeConfig.selected === true && (!edgeConfig.name || edgeConfig.name.trim() === "")) {
              errors[`${prefix}.edges.${edge}.name`] = `${edge} edge name is required when selected`
            }
            if (edgeConfig.selected === false && edgeConfig.name && edgeConfig.name.trim() !== "") {
              // Auto-fix: clear name when not selected
              edgeConfig.name = ""
            }
          }
        })
      }
    })
  }

  if (Object.keys(errors).length > 0) {
    throw {
      code: "VALIDATION_ERROR",
      message: "Input validation failed",
      field_errors: errors,
    } as CuttingListError
  }

  return input as CuttingListInput
}

export async function generateCuttingListExcel(order: any): Promise<Buffer> {
  try {
    // Transform order data to cutting list format
    const cuttingListInput = transformOrderToCuttingList(order)

    // Validate input
    const validatedInput = validateCuttingListInput(cuttingListInput)

    // Create a new workbook
    const workbook = XLSX.utils.book_new()

    // Create worksheet data starting from row 5 (rows 1-4 are headers)
    const worksheetData: any[][] = []

    // Add header rows (1-4)
    worksheetData.push(["CUTTING LIST"]) // Row 1
    worksheetData.push([`Order: ${validatedInput.order_number}`]) // Row 2
    worksheetData.push([`Generated: ${new Date().toLocaleDateString()}`]) // Row 3
    worksheetData.push([]) // Row 4 - empty

    // Add column headers (Row 5)
    worksheetData.push([
      "Order Number", // A
      "Material Name", // B
      "Plate Number", // C
      "Plate Notes", // D
      "Reserved", // E
      "Quantity", // F
      "Length", // G
      "Width", // H
      "Grain Direction", // I
      "Front Edge Selected", // J
      "Front Edge Name", // K
      "Back Edge Selected", // L
      "Back Edge Name", // M
      "Left Edge Selected", // N
      "Left Edge Name", // O
      "Right Edge Selected", // P
      "Right Edge Name", // Q
    ])

    // Add data rows starting from row 6
    validatedInput.line_items.forEach((item) => {
      const row = [
        validatedInput.order_number, // A: order_number
        item.material_name, // B: material_name
        item.plate_number.toString(), // C: plate_number
        item.plate_notes || "", // D: plate_notes
        "", // E: leave blank
        item.quantity, // F: quantity
        item.length, // G: length
        item.width, // H: width
        item.grain_direction, // I: grain_direction
        item.edges.front.selected ? 1 : "", // J: front_edge_selected
        item.edges.front.selected ? item.edges.front.name : "", // K: front_edge_name
        item.edges.back.selected ? 1 : "", // L: back_edge_selected
        item.edges.back.selected ? item.edges.back.name : "", // M: back_edge_name
        item.edges.left.selected ? 1 : "", // N: left_edge_selected
        item.edges.left.selected ? item.edges.left.name : "", // O: left_edge_name
        item.edges.right.selected ? 1 : "", // P: right_edge_selected
        item.edges.right.selected ? item.edges.right.name : "", // Q: right_edge_name
      ]
      worksheetData.push(row)
    })

    // Create worksheet
    const worksheet = XLSX.utils.aoa_to_sheet(worksheetData)

    // Set column widths for better readability
    worksheet["!cols"] = [
      { wch: 12 }, // A: Order Number
      { wch: 20 }, // B: Material Name
      { wch: 12 }, // C: Plate Number
      { wch: 15 }, // D: Plate Notes
      { wch: 8 }, // E: Reserved
      { wch: 10 }, // F: Quantity
      { wch: 10 }, // G: Length
      { wch: 10 }, // H: Width
      { wch: 12 }, // I: Grain Direction
      { wch: 12 }, // J: Front Edge Selected
      { wch: 15 }, // K: Front Edge Name
      { wch: 12 }, // L: Back Edge Selected
      { wch: 15 }, // M: Back Edge Name
      { wch: 12 }, // N: Left Edge Selected
      { wch: 15 }, // O: Left Edge Name
      { wch: 12 }, // P: Right Edge Selected
      { wch: 15 }, // Q: Right Edge Name
    ]

    // Add worksheet to workbook
    XLSX.utils.book_append_sheet(workbook, worksheet, "List1")

    // Generate file buffer
    const fileBuffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" })

    return fileBuffer as Buffer
  } catch (error) {
    if (error && typeof error === "object" && "code" in error) {
      throw error // Re-throw validation errors
    }

    throw {
      code: "EXCEL_GENERATION_ERROR",
      message: `Failed to generate Excel file: ${error instanceof Error ? error.message : "Unknown error"}`,
    } as CuttingListError
  }
}

export async function generateCuttingListExcelLegacy(input: CuttingListInput): Promise<CuttingListResult> {
  try {
    // Validate input first
    const validatedInput = validateCuttingListInput(input)

    // Generate the Excel buffer
    const mockOrder = {
      id: validatedInput.order_number,
      order_items: validatedInput.line_items.map((item) => ({
        material: item.material_name,
        quantity: item.quantity,
        width: item.width,
        height: item.length,
        notes: item.plate_notes,
        edge_banding: item.edges.front.selected ? item.edges.front.name : "",
      })),
    }

    await generateCuttingListExcel(mockOrder)

    // In a real implementation, you would save this to your file storage system
    const fileName = `Order_${validatedInput.order_number}.xlsx`
    const fileUrl = `ORDERS/${fileName}`

    return {
      order_number: validatedInput.order_number,
      rows_written: validatedInput.line_items.length,
      file_name: fileName,
      file_url: fileUrl,
      next_actions: ["operator_download_available"],
    }
  } catch (error) {
    if (error && typeof error === "object" && "code" in error) {
      throw error // Re-throw validation errors
    }

    throw {
      code: "EXCEL_GENERATION_ERROR",
      message: `Failed to generate Excel file: ${error instanceof Error ? error.message : "Unknown error"}`,
    } as CuttingListError
  }
}

// Template validation function
export function validateTemplate(): boolean {
  // In a real implementation, this would check if the template file exists
  // and has the correct structure
  try {
    // Mock template validation - in reality you'd load and check the template
    return true
  } catch (error) {
    throw {
      code: "TEMPLATE_NOT_AVAILABLE",
      message:
        "Excel template KOSOVNICA RAZREZA NORMALNA.xlsx not found or invalid. Please ensure the template file is available in the templates directory.",
    } as CuttingListError
  }
}
