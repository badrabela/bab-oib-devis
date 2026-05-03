'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Camera, FileImage, FileText, Loader2, Check } from 'lucide-react'
import { useAppStore } from '@/lib/store'
import { uploadRapport } from '@/app/actions/rapports'
import { toast } from 'sonner'

export function MobileUploader() {
  const router = useRouter()
  const { currentCompany } = useAppStore()
  const [files, setFiles] = useState<File[]>([])
  const [uploading, setUploading] = useState(false)
  const [done, setDone] = useState<string[]>([])
  const cameraRef = useRef<HTMLInputElement>(null)
  const galleryRef = useRef<HTMLInputElement>(null)
  const pdfRef = useRef<HTMLInputElement>(null)

  function addFiles(list: FileList | null) {
    if (!list) return
    setFiles((prev) => [...prev, ...Array.from(list)])
  }

  async function uploadAll() {
    if (files.length === 0) return
    setUploading(true)
    const ok: string[] = []
    for (const f of files) {
      const fd = new FormData()
      fd.append('file', f)
      fd.append('company', currentCompany)
      const r = await uploadRapport(fd)
      if (r.ok) ok.push(f.name)
      else toast.error(`Échec ${f.name}: ${r.error}`)
    }
    setDone(ok)
    setFiles([])
    setUploading(false)
    if (ok.length > 0) {
      toast.success(`${ok.length} rapport(s) envoyé(s) — extraction en cours`)
      setTimeout(() => router.push('/m'), 1500)
    }
  }

  return (
    <div className="space-y-3">
      {/* Boutons d'action principaux — gros, espacés */}
      <Card className="border-0 shadow-sm">
        <CardContent className="p-4 grid grid-cols-1 gap-3">
          <Button
            size="lg"
            onClick={() => cameraRef.current?.click()}
            className="h-16 bg-[#003A70] hover:bg-[#003A70]/90 text-base"
          >
            <Camera className="h-6 w-6 mr-3" /> Prendre une photo
          </Button>
          <Button
            size="lg"
            variant="outline"
            onClick={() => galleryRef.current?.click()}
            className="h-14 text-base"
          >
            <FileImage className="h-5 w-5 mr-3" /> Photo de la galerie
          </Button>
          <Button
            size="lg"
            variant="outline"
            onClick={() => pdfRef.current?.click()}
            className="h-14 text-base"
          >
            <FileText className="h-5 w-5 mr-3" /> Choisir un PDF
          </Button>
        </CardContent>
      </Card>

      {/* Inputs cachés */}
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => addFiles(e.target.files)}
      />
      <input
        ref={galleryRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => addFiles(e.target.files)}
      />
      <input
        ref={pdfRef}
        type="file"
        accept=".pdf,application/pdf"
        multiple
        className="hidden"
        onChange={(e) => addFiles(e.target.files)}
      />

      {/* Liste des fichiers en attente */}
      {files.length > 0 && (
        <Card className="border-0 shadow-sm">
          <CardContent className="p-3 space-y-2">
            <p className="text-xs uppercase font-medium text-muted-foreground">
              {files.length} fichier(s) à envoyer · société {currentCompany}
            </p>
            {files.map((f, i) => (
              <div key={i} className="flex items-center gap-2 p-2 rounded bg-muted/50">
                <FileImage className="h-4 w-4 text-muted-foreground" />
                <p className="text-sm truncate flex-1">{f.name}</p>
                <p className="text-xs text-muted-foreground">{Math.round(f.size / 1024)} ko</p>
              </div>
            ))}
            <Button
              size="lg"
              onClick={uploadAll}
              disabled={uploading}
              className="w-full h-14 bg-[#00A86B] hover:bg-[#00A86B]/90 text-base"
            >
              {uploading ? <Loader2 className="h-5 w-5 mr-2 animate-spin" /> : null}
              Envoyer {files.length} fichier(s)
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Confirmation succès */}
      {done.length > 0 && (
        <Card className="border-green-300 bg-green-50">
          <CardContent className="p-4 text-center">
            <Check className="h-10 w-10 mx-auto text-green-700 mb-2" />
            <p className="text-base font-bold text-green-900">{done.length} rapport(s) envoyé(s)</p>
            <p className="text-xs text-green-700 mt-1">L&apos;IA est en train d&apos;extraire les infos…</p>
          </CardContent>
        </Card>
      )}

      <p className="text-xs text-muted-foreground text-center px-4">
        Conseil : prends la photo bien à plat, lumière naturelle. PDF, JPG, PNG · max 20 Mo.
      </p>
    </div>
  )
}
