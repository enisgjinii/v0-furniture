export interface DividerConfig {
  id: string
  type: "horizontal" | "vertical"
  position: number
  compartmentId: string
}

interface CompartmentNode {
  id: string
  x: number
  y: number
  width: number
  height: number
  level: number
  parentId?: string
  children: string[]
  dividers: DividerConfig[]
}

export interface LeafCompartment {
  id: string
  x: number
  y: number
  width: number
  height: number
  level: number
  parentId?: string
}

interface Dimensions {
  width: number
  height: number
  depth: number
}

const createRootCompartment = (dimensions: Dimensions): CompartmentNode => ({
  id: "root",
  x: 0,
  y: 0,
  width: dimensions.width,
  height: dimensions.height,
  level: 0,
  children: [],
  dividers: [],
})

const cloneCompartment = (compartment: CompartmentNode): CompartmentNode => ({
  ...compartment,
  children: [...compartment.children],
  dividers: [...compartment.dividers],
})

export function calculateCompartmentsFromDividers(
  dimensions: Dimensions,
  dividers: DividerConfig[],
): LeafCompartment[] {
  const compartments: Record<string, CompartmentNode> = {
    root: createRootCompartment(dimensions),
  }

  if (!dividers || dividers.length === 0) {
    const { root } = compartments
    return [
      {
        id: root.id,
        x: root.x,
        y: root.y,
        width: root.width,
        height: root.height,
        level: root.level,
      },
    ]
  }

  const dividersByCompartment = dividers.reduce<Record<string, DividerConfig[]>>((acc, divider) => {
    if (!acc[divider.compartmentId]) {
      acc[divider.compartmentId] = []
    }
    acc[divider.compartmentId].push(divider)
    return acc
  }, {})

  const rebuildCompartment = (compartmentId: string, compartment: CompartmentNode) => {
    const compartmentDividers = dividersByCompartment[compartmentId]
    if (!compartmentDividers || compartmentDividers.length === 0) {
      compartments[compartmentId] = cloneCompartment(compartment)
      return
    }

    // Currently the editor creates one divider per compartment; guard against multiple entries by processing in order.
    const [divider] = compartmentDividers
    const firstChildId = `${compartmentId}-1`
    const secondChildId = `${compartmentId}-2`

    let firstChild: CompartmentNode
    let secondChild: CompartmentNode

    if (divider.type === "horizontal") {
      const splitY = compartment.y + compartment.height * divider.position

      firstChild = {
        id: firstChildId,
        x: compartment.x,
        y: compartment.y,
        width: compartment.width,
        height: compartment.height * divider.position,
        parentId: compartmentId,
        level: compartment.level + 1,
        children: [],
        dividers: [],
      }

      secondChild = {
        id: secondChildId,
        x: compartment.x,
        y: splitY,
        width: compartment.width,
        height: compartment.height * (1 - divider.position),
        parentId: compartmentId,
        level: compartment.level + 1,
        children: [],
        dividers: [],
      }
    } else {
      const splitX = compartment.x + compartment.width * divider.position

      firstChild = {
        id: firstChildId,
        x: compartment.x,
        y: compartment.y,
        width: compartment.width * divider.position,
        height: compartment.height,
        parentId: compartmentId,
        level: compartment.level + 1,
        children: [],
        dividers: [],
      }

      secondChild = {
        id: secondChildId,
        x: splitX,
        y: compartment.y,
        width: compartment.width * (1 - divider.position),
        height: compartment.height,
        parentId: compartmentId,
        level: compartment.level + 1,
        children: [],
        dividers: [],
      }
    }

    compartments[compartmentId] = {
      ...cloneCompartment(compartment),
      dividers: compartmentDividers,
      children: [firstChildId, secondChildId],
    }

    compartments[firstChildId] = firstChild
    compartments[secondChildId] = secondChild

    rebuildCompartment(firstChildId, firstChild)
    rebuildCompartment(secondChildId, secondChild)
  }

  rebuildCompartment("root", compartments.root)

  return Object.values(compartments)
    .filter((compartment) => compartment.children.length === 0)
    .map((compartment) => ({
      id: compartment.id,
      x: compartment.x,
      y: compartment.y,
      width: compartment.width,
      height: compartment.height,
      level: compartment.level,
      parentId: compartment.parentId,
    }))
}
