"use client"

import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Slider } from "@/components/ui/slider"
import { Input } from "@/components/ui/input"

export interface BevelConfig {
    bevel: "left" | "right" | "back" | "without"
    leftSideHeight?: number
    rightSideHeight?: number
    backHeight?: number
    backDepthUpper?: number
    topHeight?: number
}

interface BevelTabProps {
    bevelConfig: BevelConfig
    setBevelConfig: (config: BevelConfig) => void
    height: number
    depth: number
}

export const BevelTab = ({
    bevelConfig,
    setBevelConfig,
    height,
    depth
}: BevelTabProps) => {

    const handleBevelTypeChange = (value: string) => {
        setBevelConfig({
            ...bevelConfig,
            bevel: value as any
        })
    }

    return (
        <div className="space-y-6">
            <div>
                <Label className="mb-2 block">Bevel Type</Label>
                <RadioGroup
                    value={bevelConfig.bevel || "without"}
                    onValueChange={handleBevelTypeChange}
                    className="grid grid-cols-2 gap-3"
                >
                    <div className="flex items-center space-x-2">
                        <RadioGroupItem value="without" id="bevel-without" />
                        <Label htmlFor="bevel-without">None</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                        <RadioGroupItem value="left" id="bevel-left" />
                        <Label htmlFor="bevel-left">Left Slope</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                        <RadioGroupItem value="right" id="bevel-right" />
                        <Label htmlFor="bevel-right">Right Slope</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                        <RadioGroupItem value="back" id="bevel-back" />
                        <Label htmlFor="bevel-back">Back Slope</Label>
                    </div>
                </RadioGroup>
            </div>

            {bevelConfig.bevel === "left" && (
                <div className="space-y-4">
                    <div>
                        <div className="flex justify-between mb-2">
                            <Label>Left Side Height (cm)</Label>
                            <span className="text-sm text-gray-500">{bevelConfig.leftSideHeight || height} cm</span>
                        </div>
                        <Slider
                            value={[bevelConfig.leftSideHeight || height]}
                            min={20}
                            max={height}
                            step={1}
                            onValueChange={(value) => setBevelConfig({ ...bevelConfig, leftSideHeight: value[0] })}
                        />
                    </div>
                </div>
            )}

            {bevelConfig.bevel === "right" && (
                <div className="space-y-4">
                    <div>
                        <div className="flex justify-between mb-2">
                            <Label>Right Side Height (cm)</Label>
                            <span className="text-sm text-gray-500">{bevelConfig.rightSideHeight || height} cm</span>
                        </div>
                        <Slider
                            value={[bevelConfig.rightSideHeight || height]}
                            min={20}
                            max={height}
                            step={1}
                            onValueChange={(value) => setBevelConfig({ ...bevelConfig, rightSideHeight: value[0] })}
                        />
                    </div>
                </div>
            )}

            {bevelConfig.bevel === "back" && (
                <div className="space-y-4">
                    <div>
                        <div className="flex justify-between mb-2">
                            <Label>Back Height (cm)</Label>
                            <span className="text-sm text-gray-500">{bevelConfig.backHeight || height} cm</span>
                        </div>
                        <Slider
                            value={[bevelConfig.backHeight || height]}
                            min={20}
                            max={height}
                            step={1}
                            onValueChange={(value) => setBevelConfig({ ...bevelConfig, backHeight: value[0] })}
                        />
                    </div>
                    <div>
                        <div className="flex justify-between mb-2">
                            <Label>Top Depth (cm)</Label>
                            <span className="text-sm text-gray-500">{bevelConfig.backDepthUpper || 0} cm</span>
                        </div>
                        <Slider
                            value={[bevelConfig.backDepthUpper || 0]}
                            min={0}
                            max={depth}
                            step={1}
                            onValueChange={(value) => setBevelConfig({ ...bevelConfig, backDepthUpper: value[0] })}
                        />
                    </div>
                </div>
            )}
        </div>
    )
}
