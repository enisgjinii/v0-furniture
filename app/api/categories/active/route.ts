import { NextResponse } from "next/server"
import { getActiveCategories } from "@/utils/categories-service"

export async function GET() {
  try {
    const categories = await getActiveCategories()
    return NextResponse.json(categories)
  } catch (error) {
    console.error("Error fetching active categories:", error)
    return NextResponse.json({ error: "Failed to fetch categories" }, { status: 500 })
  }
}
