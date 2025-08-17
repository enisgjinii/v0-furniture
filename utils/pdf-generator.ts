import jsPDF from "jspdf"
import html2canvas from "html2canvas"
import { type CutList, cutListToHTML } from "@/utils/cut-list-generator"
import type { Dimensions } from "@/types/furniture-types"

/**
 * Generates a PDF from a cut list
 */
export async function generatePDF(
  cutList: CutList,
  customerName = "",
  orderNumber = "",
  canvasElement?: HTMLCanvasElement | null,
  additionalInfo: Record<string, string> = {},
): Promise<Blob> {
  // First convert the cut list to HTML
  const htmlContent = cutListToHTML(cutList, customerName, orderNumber)

  // Create a temporary div to hold the HTML content
  const container = document.createElement("div")
  container.innerHTML = htmlContent
  document.body.appendChild(container)

  // Initialize the PDF with A4 format
  const pdf = new jsPDF("p", "mm", "a4")
  const pageWidth = pdf.internal.pageSize.getWidth()
  const pageHeight = pdf.internal.pageSize.getHeight()

  // Add the 3D model screenshot if available
  if (canvasElement) {
    try {
      // Capture the 3D canvas as an image
      const canvasImage = await html2canvas(canvasElement)
      const imageData = canvasImage.toDataURL("image/png")

      // Add image to the first page
      const imgWidth = 150
      const imgHeight = (canvasImage.height * imgWidth) / canvasImage.width
      pdf.addImage(imageData, "PNG", (pageWidth - imgWidth) / 2, 20, imgWidth, imgHeight)

      // Add title above the image
      pdf.setFontSize(18)
      pdf.text("Furniture Preview", pageWidth / 2, 15, { align: "center" })

      // Add a new page for the cut list
      pdf.addPage()
    } catch (error) {
      console.error("Error capturing 3D model:", error)
    }
  }

  // Convert the HTML content to a canvas
  try {
    const canvas = await html2canvas(container, {
      scale: 2,
      logging: false,
      useCORS: true,
    })

    // Remove the temporary container
    document.body.removeChild(container)

    // Get the canvas data as an image
    const contentImage = canvas.toDataURL("image/png")

    // Calculate the number of pages needed
    const contentHeight = (canvas.height * pageWidth) / canvas.width
    const totalPages = Math.ceil(contentHeight / pageHeight)

    // Add each portion of the content to separate pages
    for (let i = 0; i < totalPages; i++) {
      if (i > 0) pdf.addPage()

      // Create a new canvas for each page section
      const pageCanvas = document.createElement("canvas")
      const pageContext = pageCanvas.getContext("2d")

      // Handle case where context might be null
      if (!pageContext) {
        console.error("Failed to get canvas context")
        continue
      }

      // Set dimensions for the page section
      const sectionHeight = canvas.height / totalPages
      pageCanvas.width = canvas.width
      pageCanvas.height = sectionHeight

      // Draw the section to the new canvas
      pageContext.drawImage(
        canvas,
        0,
        i * sectionHeight,
        canvas.width,
        sectionHeight,
        0,
        0,
        canvas.width,
        sectionHeight,
      )

      // Convert section canvas to image data
      const sectionImageData = pageCanvas.toDataURL("image/png")

      // Add the section image to the PDF
      pdf.addImage(sectionImageData, "PNG", 0, 0, pageWidth, pageHeight)
    }

    // Add additional information page if provided
    if (Object.keys(additionalInfo).length > 0) {
      pdf.addPage()
      pdf.setFontSize(16)
      pdf.text("Additional Order Information", pageWidth / 2, 20, { align: "center" })

      pdf.setFontSize(12)
      let yPos = 40

      for (const [key, value] of Object.entries(additionalInfo)) {
        pdf.text(`${key}: ${value}`, 20, yPos)
        yPos += 10
      }
    }
  } catch (error) {
    console.error("Error generating PDF:", error)
    throw error
  }

  // Return the PDF as a blob
  return pdf.output("blob")
}

/**
 * Saves a PDF file to the user's device
 */
export function savePDF(blob: Blob, filename = "furniture-order.pdf"): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()

  // Clean up
  setTimeout(() => {
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }, 100)
}

/**
 * Takes a screenshot of a Three.js canvas element
 */
export function captureFurniturePreview(canvasElement: HTMLCanvasElement): Promise<string> {
  return new Promise((resolve, reject) => {
    try {
      // Use html2canvas to capture the webgl content
      html2canvas(canvasElement, {
        useCORS: true,
        scale: 2,
        logging: false,
      })
        .then((canvas) => {
          const imageData = canvas.toDataURL("image/png")
          resolve(imageData)
        })
        .catch(reject)
    } catch (error) {
      reject(error)
    }
  })
}

interface TechnicalDrawingSettings {
  scale: string
  showDimensions: boolean
  showMaterials: boolean
  showCutList: boolean
  projectName: string
  designer: string
  partNumber: string
  revision: string
}

interface TechnicalDrawingData {
  furnitureType: string
  dimensions: Dimensions
  configuration: any
  settings: TechnicalDrawingSettings
}

/**
 * Generates a professional technical drawing PDF similar to CAD drawings
 */
export async function generateTechnicalDrawingPDF(data: TechnicalDrawingData): Promise<Blob> {
  const { furnitureType, dimensions, configuration, settings } = data
  const pdf = new jsPDF("p", "mm", "a4")
  const pageWidth = pdf.internal.pageSize.getWidth()
  const pageHeight = pdf.internal.pageSize.getHeight()

  const scaleFactor = settings?.scale ? Number.parseFloat(settings.scale.split(":")[1]) || 5 : 5

  // Calculate drawing dimensions in mm (convert from cm)
  const drawingWidth = (dimensions.width * 10) / scaleFactor
  const drawingHeight = (dimensions.height * 10) / scaleFactor
  const drawingDepth = (dimensions.depth * 10) / scaleFactor

  const margin = 20
  const viewSpacing = 30
  const dimensionSpace = 20

  // Calculate positions with proper spacing
  const frontViewX = margin + dimensionSpace
  const frontViewY = margin + dimensionSpace

  // Side view positioned to the right with adequate spacing
  const sideViewX = frontViewX + drawingWidth + viewSpacing + dimensionSpace
  const sideViewY = frontViewY

  // Check if side view fits on the page, if not move to next page
  const needsSecondPage = sideViewX + drawingDepth + dimensionSpace > pageWidth - margin

  // Top view positioned below front view with adequate spacing
  const topViewX = frontViewX
  const topViewY = frontViewY + drawingHeight + viewSpacing + dimensionSpace

  // Calculate where material specs should start
  const materialSpecsY = Math.max(topViewY + drawingDepth + viewSpacing, 180)
  const needsThirdPage = materialSpecsY + 60 > pageHeight - 60 // 60mm for title block

  // Draw title block (similar to the examples)
  drawTitleBlock(pdf, pageWidth, pageHeight, settings, furnitureType)

  // Draw front view
  drawFrontView(pdf, frontViewX, frontViewY, drawingWidth, drawingHeight, dimensions, settings)

  // Draw side view (section A-A)
  if (needsSecondPage) {
    pdf.addPage()
    drawTitleBlock(pdf, pageWidth, pageHeight, settings, furnitureType)
    drawSideView(
      pdf,
      margin + dimensionSpace,
      margin + dimensionSpace,
      drawingDepth,
      drawingHeight,
      dimensions,
      settings,
    )

    // Add dimensions for side view on second page
    if (settings.showDimensions) {
      addSideViewDimensions(
        pdf,
        margin + dimensionSpace,
        margin + dimensionSpace,
        drawingDepth,
        drawingHeight,
        dimensions,
      )
    }
  } else {
    drawSideView(pdf, sideViewX, sideViewY, drawingDepth, drawingHeight, dimensions, settings)
  }

  // Draw top view
  drawTopView(pdf, topViewX, topViewY, drawingWidth, drawingDepth, dimensions, settings)

  // Add dimensions if enabled
  if (settings.showDimensions) {
    addDimensions(pdf, frontViewX, frontViewY, drawingWidth, drawingHeight, drawingDepth, dimensions, needsSecondPage)
  }

  // Add material specifications if enabled
  if (settings.showMaterials) {
    if (needsThirdPage) {
      pdf.addPage()
      drawTitleBlock(pdf, pageWidth, pageHeight, settings, furnitureType)
      addMaterialSpecs(pdf, configuration, pageWidth, margin + 20)
    } else {
      addMaterialSpecs(pdf, configuration, pageWidth, materialSpecsY)
    }
  }

  return pdf.output("blob")
}

function drawTitleBlock(
  pdf: jsPDF,
  pageWidth: number,
  pageHeight: number,
  settings: TechnicalDrawingSettings,
  furnitureType: string,
) {
  // Title block background
  pdf.setFillColor(240, 240, 240)
  pdf.rect(pageWidth - 80, pageHeight - 50, 75, 45, "F")

  // Title block border
  pdf.setDrawColor(0, 0, 0)
  pdf.setLineWidth(0.5)
  pdf.rect(pageWidth - 80, pageHeight - 50, 75, 45)

  // Title block content
  pdf.setFontSize(8)
  pdf.setFont("helvetica", "bold")

  // Project info
  pdf.text("Scale", pageWidth - 75, pageHeight - 42)
  pdf.text("List", pageWidth - 75, pageHeight - 38)
  pdf.text("Legend", pageWidth - 75, pageHeight - 34)
  pdf.text("Date", pageWidth - 75, pageHeight - 30)
  pdf.text("Project", pageWidth - 75, pageHeight - 22)
  pdf.text("Part", pageWidth - 75, pageHeight - 18)
  pdf.text("Drawing No.", pageWidth - 75, pageHeight - 14)
  pdf.text("Pieces", pageWidth - 75, pageHeight - 10)
  pdf.text("Designer", pageWidth - 75, pageHeight - 6)

  pdf.setFont("helvetica", "normal")
  pdf.text(settings.scale, pageWidth - 45, pageHeight - 42)
  pdf.text("1/1", pageWidth - 45, pageHeight - 38)
  pdf.text("Technical", pageWidth - 45, pageHeight - 34)
  pdf.text(new Date().toISOString().split("T")[0], pageWidth - 45, pageHeight - 30)
  pdf.text(settings.projectName, pageWidth - 45, pageHeight - 22)
  pdf.text(furnitureType.charAt(0).toUpperCase() + furnitureType.slice(1), pageWidth - 45, pageHeight - 18)
  pdf.text(settings.partNumber, pageWidth - 45, pageHeight - 14)
  pdf.text("1", pageWidth - 45, pageHeight - 10)
  pdf.text(settings.designer, pageWidth - 45, pageHeight - 6)
}

function drawFrontView(
  pdf: jsPDF,
  x: number,
  y: number,
  width: number,
  height: number,
  dimensions: Dimensions,
  settings: TechnicalDrawingSettings,
) {
  // Draw main rectangle (front view)
  pdf.setDrawColor(0, 0, 0)
  pdf.setLineWidth(0.8)
  pdf.rect(x, y, width, height)

  // Add view label
  pdf.setFontSize(10)
  pdf.setFont("helvetica", "bold")
  pdf.text("FRONT VIEW", x, y - 5)

  // Add section marker
  pdf.setFontSize(12)
  pdf.text("A", x - 10, y + height / 2)
  pdf.text("A", x + width + 5, y + height / 2)

  // Draw section lines
  pdf.setLineWidth(0.3)
  pdf.line(x - 8, y + height / 2, x, y + height / 2)
  pdf.line(x + width, y + height / 2, x + width + 8, y + height / 2)
}

function drawSideView(
  pdf: jsPDF,
  x: number,
  y: number,
  depth: number,
  height: number,
  dimensions: Dimensions,
  settings: TechnicalDrawingSettings,
) {
  // Draw side view rectangle
  pdf.setDrawColor(0, 0, 0)
  pdf.setLineWidth(0.8)
  pdf.rect(x, y, depth, height)

  // Add view label
  pdf.setFontSize(10)
  pdf.setFont("helvetica", "bold")
  pdf.text("SECTION A-A", x, y - 5)

  // Show material thickness (18mm standard)
  const thickness = 1.8 // 18mm at scale
  pdf.setLineWidth(0.3)
  pdf.rect(x, y, thickness, height)
  pdf.rect(x + depth - thickness, y, thickness, height)
  pdf.rect(x, y, depth, thickness)
  pdf.rect(x, y + height - thickness, depth, thickness)
}

function drawTopView(
  pdf: jsPDF,
  x: number,
  y: number,
  width: number,
  depth: number,
  dimensions: Dimensions,
  settings: TechnicalDrawingSettings,
) {
  // Draw top view rectangle
  pdf.setDrawColor(0, 0, 0)
  pdf.setLineWidth(0.8)
  pdf.rect(x, y, width, depth)

  // Add view label
  pdf.setFontSize(10)
  pdf.setFont("helvetica", "bold")
  pdf.text("TOP VIEW", x, y - 5)
}

function addDimensions(
  pdf: jsPDF,
  x: number,
  y: number,
  drawingWidth: number,
  drawingHeight: number,
  drawingDepth: number,
  dimensions: Dimensions,
  sideViewOnSecondPage = false,
) {
  pdf.setFontSize(8)
  pdf.setFont("helvetica", "normal")
  pdf.setDrawColor(0, 0, 0)
  pdf.setLineWidth(0.2)

  // Width dimension (top of front view)
  const dimY = y - 15
  pdf.line(x, dimY, x + drawingWidth, dimY)
  pdf.line(x, dimY - 2, x, dimY + 2)
  pdf.line(x + drawingWidth, dimY - 2, x + drawingWidth, dimY + 2)
  pdf.text(dimensions.width.toString(), x + drawingWidth / 2, dimY - 3, { align: "center" })

  // Height dimension (left of front view)
  const dimX = x - 15
  pdf.line(dimX, y, dimX, y + drawingHeight)
  pdf.line(dimX - 2, y, dimX + 2, y)
  pdf.line(dimX - 2, y + drawingHeight, dimX + 2, y + drawingHeight)
  pdf.text(dimensions.height.toString(), dimX - 8, y + drawingHeight / 2, { align: "center" })

  if (!sideViewOnSecondPage) {
    const sideViewX = x + drawingWidth + 50
    const sideDepthY = y - 15
    pdf.line(sideViewX, sideDepthY, sideViewX + drawingDepth, sideDepthY)
    pdf.line(sideViewX, sideDepthY - 2, sideViewX, sideDepthY + 2)
    pdf.line(sideViewX + drawingDepth, sideDepthY - 2, sideViewX + drawingDepth, sideDepthY + 2)
    pdf.text(dimensions.depth.toString(), sideViewX + drawingDepth / 2, sideDepthY - 3, { align: "center" })
  }
}

function addSideViewDimensions(
  pdf: jsPDF,
  x: number,
  y: number,
  drawingDepth: number,
  drawingHeight: number,
  dimensions: Dimensions,
) {
  pdf.setFontSize(8)
  pdf.setFont("helvetica", "normal")
  pdf.setDrawColor(0, 0, 0)
  pdf.setLineWidth(0.2)

  // Depth dimension (top of side view)
  const dimY = y - 15
  pdf.line(x, dimY, x + drawingDepth, dimY)
  pdf.line(x, dimY - 2, x, dimY + 2)
  pdf.line(x + drawingDepth, dimY - 2, x + drawingDepth, dimY + 2)
  pdf.text(dimensions.depth.toString(), x + drawingDepth / 2, dimY - 3, { align: "center" })

  // Height dimension (left of side view)
  const dimX = x - 15
  pdf.line(dimX, y, dimX, y + drawingHeight)
  pdf.line(dimX - 2, y, dimX + 2, y)
  pdf.line(dimX - 2, y + drawingHeight, dimX + 2, y + drawingHeight)
  pdf.text(dimensions.height.toString(), dimX - 8, y + drawingHeight / 2, { align: "center" })
}

function addMaterialSpecs(pdf: jsPDF, configuration: any, pageWidth: number, startY = 200) {
  const tableX = 20
  const tableY = startY
  const tableWidth = pageWidth - 40
  const rowHeight = 8

  pdf.setFontSize(10)
  pdf.setFont("helvetica", "bold")
  pdf.text("MATERIAL SPECIFICATIONS", tableX, tableY - 5)

  // Table headers
  pdf.setFontSize(8)
  pdf.rect(tableX, tableY, tableWidth, rowHeight)
  pdf.text("Component", tableX + 2, tableY + 5)
  pdf.text("Material", tableX + 60, tableY + 5)
  pdf.text("Thickness", tableX + 120, tableY + 5)
  pdf.text("Finish", tableX + 150, tableY + 5)

  // Table rows
  pdf.setFont("helvetica", "normal")
  const materials = [
    ["Panels", configuration.material || "Premium Decor", "18mm", configuration.finish || "Matte"],
    ["Back Panel", configuration.backMaterial || "MDF", "6mm", "Natural"],
    ["Shelves", configuration.material || "Premium Decor", "18mm", configuration.finish || "Matte"],
  ]

  materials.forEach((row, index) => {
    const rowY = tableY + (index + 1) * rowHeight
    pdf.rect(tableX, rowY, tableWidth, rowHeight)
    pdf.text(row[0], tableX + 2, rowY + 5)
    pdf.text(row[1], tableX + 60, rowY + 5)
    pdf.text(row[2], tableX + 120, rowY + 5)
    pdf.text(row[3], tableX + 150, rowY + 5)
  })
}
