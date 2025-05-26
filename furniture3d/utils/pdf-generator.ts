import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { CutList, cutListToHTML } from '@/utils/cut-list-generator';

/**
 * Generates a PDF from a cut list
 */
export async function generatePDF(
  cutList: CutList, 
  customerName: string = '', 
  orderNumber: string = '',
  canvasElement?: HTMLCanvasElement | null,
  additionalInfo: Record<string, string> = {}
): Promise<Blob> {
  // First convert the cut list to HTML
  const htmlContent = cutListToHTML(cutList, customerName, orderNumber);
  
  // Create a temporary div to hold the HTML content
  const container = document.createElement('div');
  container.innerHTML = htmlContent;
  document.body.appendChild(container);
  
  // Initialize the PDF with A4 format
  const pdf = new jsPDF('p', 'mm', 'a4');
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  
  // Add the 3D model screenshot if available
  if (canvasElement) {
    try {
      // Capture the 3D canvas as an image
      const canvasImage = await html2canvas(canvasElement);
      const imageData = canvasImage.toDataURL('image/png');
      
      // Add image to the first page
      const imgWidth = 150;
      const imgHeight = (canvasImage.height * imgWidth) / canvasImage.width;
      pdf.addImage(imageData, 'PNG', (pageWidth - imgWidth) / 2, 20, imgWidth, imgHeight);
      
      // Add title above the image
      pdf.setFontSize(18);
      pdf.text('Furniture Preview', pageWidth / 2, 15, { align: 'center' });
      
      // Add a new page for the cut list
      pdf.addPage();
    } catch (error) {
      console.error('Error capturing 3D model:', error);
    }
  }
  
  // Convert the HTML content to a canvas
  try {
    const canvas = await html2canvas(container, {
      scale: 2,
      logging: false,
      useCORS: true
    });
    
    // Remove the temporary container
    document.body.removeChild(container);
    
    // Get the canvas data as an image
    const contentImage = canvas.toDataURL('image/png');
    
    // Calculate the number of pages needed
    const contentHeight = (canvas.height * pageWidth) / canvas.width;
    const totalPages = Math.ceil(contentHeight / pageHeight);
    
    // Add each portion of the content to separate pages
    for (let i = 0; i < totalPages; i++) {
      if (i > 0) pdf.addPage();
      
      // Create a new canvas for each page section
      const pageCanvas = document.createElement('canvas');
      const pageContext = pageCanvas.getContext('2d');
      
      // Handle case where context might be null
      if (!pageContext) {
        console.error('Failed to get canvas context');
        continue;
      }
      
      // Set dimensions for the page section
      const sectionHeight = canvas.height / totalPages;
      pageCanvas.width = canvas.width;
      pageCanvas.height = sectionHeight;
      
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
        sectionHeight
      );
      
      // Convert section canvas to image data
      const sectionImageData = pageCanvas.toDataURL('image/png');
      
      // Add the section image to the PDF
      pdf.addImage(
        sectionImageData,
        'PNG',
        0,
        0,
        pageWidth,
        pageHeight
      );
    }
    
    // Add additional information page if provided
    if (Object.keys(additionalInfo).length > 0) {
      pdf.addPage();
      pdf.setFontSize(16);
      pdf.text('Additional Order Information', pageWidth / 2, 20, { align: 'center' });
      
      pdf.setFontSize(12);
      let yPos = 40;
      
      for (const [key, value] of Object.entries(additionalInfo)) {
        pdf.text(`${key}: ${value}`, 20, yPos);
        yPos += 10;
      }
    }
    
  } catch (error) {
    console.error('Error generating PDF:', error);
    throw error;
  }
  
  // Return the PDF as a blob
  return pdf.output('blob');
}

/**
 * Saves a PDF file to the user's device
 */
export function savePDF(blob: Blob, filename: string = 'furniture-order.pdf'): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  
  // Clean up
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 100);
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
        logging: false
      }).then(canvas => {
        const imageData = canvas.toDataURL('image/png');
        resolve(imageData);
      }).catch(reject);
    } catch (error) {
      reject(error);
    }
  });
}
