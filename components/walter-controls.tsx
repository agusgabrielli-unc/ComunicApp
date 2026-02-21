"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Slider } from "@/components/ui/slider"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Button } from "@/components/ui/button"
import { ChevronDown, ChevronUp, Settings, TestTube } from "lucide-react"
import { useRemoteSimplify } from "@/hooks/use-remote-simplify"

interface WalterControlsProps {
  isWalterMode: boolean
  onWalterModeChange: (enabled: boolean) => void
  maxWordsPerChunk: number
  onMaxWordsPerChunkChange: (value: number) => void
  interWordPauseMs: number
  onInterWordPauseMsChange: (value: number) => void
  interPhrasePauseMs: number
  onInterPhrasePauseMsChange: (value: number) => void
  onTestSimplificationResult?: (result: string) => void
}

export function WalterControls({
  isWalterMode,
  onWalterModeChange,
  maxWordsPerChunk,
  onMaxWordsPerChunkChange,
  interWordPauseMs,
  onInterWordPauseMsChange,
  interPhrasePauseMs,
  onInterPhrasePauseMsChange,
  onTestSimplificationResult,
}: WalterControlsProps) {
  const [isAdvancedOpen, setIsAdvancedOpen] = useState(false)
  const { simplify, isLoading } = useRemoteSimplify()

  const handleTestSimplification = async () => {
    const testText =
      "Walter, hoy vamos a ir al médico después del almuerzo porque quiero que te revisen el corazón y luego volvemos a casa."

    console.log(`[TEST_SIMPLIFY] Testing with: "${testText}"`)
    const result = await simplify(testText, { maxWordsPerChunk })

    if (onTestSimplificationResult) {
      onTestSimplificationResult(result)
    }

    console.log(`[TEST_SIMPLIFY] Result: "${result}"`)
  }

  return (
    <Card className="bg-card border-border">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg font-semibold text-foreground flex items-center gap-2">
          <Settings size={20} />
          Modo Comprensión Walter
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Main Toggle */}
        <div className="flex items-center justify-between">
          <Label htmlFor="walter-mode" className="text-sm font-medium text-foreground">
            Activar Modo Walter
          </Label>
          <Switch id="walter-mode" checked={isWalterMode} onCheckedChange={onWalterModeChange} />
        </div>

        {isWalterMode && (
          <div className="text-xs text-muted-foreground bg-muted p-2 rounded">
            El texto se simplificará en frases cortas con pausas ampliadas para mejor comprensión.
          </div>
        )}

        <div className="flex items-center gap-2">
          <Button
            onClick={handleTestSimplification}
            disabled={isLoading}
            variant="outline"
            size="sm"
            className="flex items-center gap-2 bg-transparent"
          >
            <TestTube size={16} />
            {isLoading ? "Probando..." : "Probar simplificación"}
          </Button>
          {isLoading && <div className="text-xs text-muted-foreground">Enviando a API...</div>}
        </div>

        {/* Advanced Settings */}
        <Collapsible open={isAdvancedOpen} onOpenChange={setIsAdvancedOpen}>
          <CollapsibleTrigger asChild>
            <Button variant="ghost" size="sm" className="w-full justify-between p-2">
              <span className="text-sm">Configuración avanzada</span>
              {isAdvancedOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </Button>
          </CollapsibleTrigger>
          <CollapsibleContent className="space-y-4 pt-2">
            {/* Max Words Per Chunk */}
            <div className="space-y-2">
              <Label className="text-sm font-medium text-foreground">Máx. palabras por frase: {maxWordsPerChunk}</Label>
              <Slider
                value={[maxWordsPerChunk]}
                onValueChange={(value) => onMaxWordsPerChunkChange(value[0])}
                min={3}
                max={6}
                step={1}
                className="w-full"
              />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>3</span>
                <span>6</span>
              </div>
            </div>

            {/* Inter-word Pause */}
            <div className="space-y-2">
              <Label className="text-sm font-medium text-foreground">Pausa entre palabras: {interWordPauseMs}ms</Label>
              <Slider
                value={[interWordPauseMs]}
                onValueChange={(value) => onInterWordPauseMsChange(value[0])}
                min={150}
                max={800}
                step={50}
                className="w-full"
              />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>150ms</span>
                <span>800ms</span>
              </div>
            </div>

            {/* Inter-phrase Pause */}
            <div className="space-y-2">
              <Label className="text-sm font-medium text-foreground">Pausa entre frases: {interPhrasePauseMs}ms</Label>
              <Slider
                value={[interPhrasePauseMs]}
                onValueChange={(value) => onInterPhrasePauseMsChange(value[0])}
                min={400}
                max={2000}
                step={100}
                className="w-full"
              />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>400ms</span>
                <span>2000ms</span>
              </div>
            </div>
          </CollapsibleContent>
        </Collapsible>
      </CardContent>
    </Card>
  )
}
