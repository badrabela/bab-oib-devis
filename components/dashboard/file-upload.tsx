'use client'

import { useState, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Upload, CloudUpload, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAppStore } from '@/lib/store'
import { uploadRapport } from '@/app/actions/rapports'
import { toast } from 'sonner'

export function FileUpload() {
  const [isDragging, setIsDragging] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const router = useRouter()
  const { currentCompany } = useAppStore()

  const handleFiles = useCallback(async (files: FileList | null) => {
    if (!files || files.length === 0) return
    setIsUploading(true)
    try {
      for (const file of Array.from(files)) {
        const fd = new FormData()
        fd.append('file', file)
        fd.append('company', currentCompany)
        const res = await uploadRapport(fd)
        if (res.ok) {
          toast.success(`${file.name} importé`, { description: 'Extraction IA en cours…' })
        } else {
          toast.error(`Échec import ${file.name}`, { description: res.error })
        }
      }
      router.refresh()
    } finally {
      setIsUploading(false)
    }
  }, [currentCompany, router])

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    handleFiles(e.dataTransfer.files)
  }, [handleFiles])

  return (
    <Card className="border-0 shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg font-semibold">Importer un rapport</CardTitle>
      </CardHeader>
      <CardContent>
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={cn(
            "relative flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 transition-colors cursor-pointer",
            isDragging
              ? "border-[#003A70] bg-[#003A70]/5"
              : "border-muted-foreground/25 hover:border-[#003A70]/50 hover:bg-muted/50"
          )}
        >
          <div className="flex items-center justify-center w-12 h-12 rounded-full bg-muted mb-4">
            <CloudUpload className="h-6 w-6 text-muted-foreground" />
          </div>
          <p className="text-sm font-medium text-foreground mb-1">
            Glissez votre PDF ou photo ici
          </p>
          <p className="text-xs text-muted-foreground mb-4">
            SPANC, ITV, étude de sol...
          </p>
          <Button
            type="button"
            disabled={isUploading}
            onClick={() => inputRef.current?.click()}
            className="bg-[#003A70] hover:bg-[#003A70]/90 text-white"
          >
            {isUploading ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Import en cours…
              </>
            ) : (
              <>
                <Upload className="h-4 w-4 mr-2" />
                Choisir un fichier
              </>
            )}
          </Button>
          <p className="text-[10px] text-muted-foreground mt-3">
            PDF, JPG, PNG acceptés (max. 20 Mo)
          </p>
          <input
            ref={inputRef}
            type="file"
            accept=".pdf,.jpg,.jpeg,.png"
            multiple
            className="absolute inset-0 opacity-0 cursor-pointer"
            onChange={(e) => handleFiles(e.target.files)}
          />
        </div>
      </CardContent>
    </Card>
  )
}
