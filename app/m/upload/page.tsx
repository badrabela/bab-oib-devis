import { MobileUploader } from '@/components/mobile/uploader'

export default function MobileUploadPage() {
  return (
    <div>
      <h1 className="text-xl font-bold mb-1">Importer un rapport</h1>
      <p className="text-sm text-muted-foreground mb-4">Photo, scan ou PDF — l&apos;IA fait le reste.</p>
      <MobileUploader />
    </div>
  )
}
