import { useCallback, useState } from "react";
import Cropper, { type Area } from "react-easy-crop";
import { getCroppedImageDataUrl } from "@/lib/crop-image";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Slider } from "@/components/ui/slider";
import { toast } from "sonner";

/** Meal plates are shown circular — crop square so nothing important is clipped. */
export const MEAL_IMAGE_ASPECT = 1;
export const MEAL_IMAGE_GUIDE =
  "Recommended: square (1:1), at least 1200×1200px. Cropped to a circle on the storefront.";

export function MealImageCropDialog({
  open,
  imageSrc,
  onOpenChange,
  onComplete,
}: {
  open: boolean;
  imageSrc: string | null;
  onOpenChange: (open: boolean) => void;
  onComplete: (dataUrl: string) => void | Promise<void>;
}) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [busy, setBusy] = useState(false);

  const onCropComplete = useCallback((_: Area, pixels: Area) => {
    setCroppedAreaPixels(pixels);
  }, []);

  const handleApply = async () => {
    if (!imageSrc || !croppedAreaPixels) return;
    setBusy(true);
    try {
      const dataUrl = await getCroppedImageDataUrl(imageSrc, croppedAreaPixels);
      await onComplete(dataUrl);
      onOpenChange(false);
      setZoom(1);
      setCrop({ x: 0, y: 0 });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Crop failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg gap-4">
        <DialogHeader>
          <DialogTitle>Crop meal photo</DialogTitle>
          <DialogDescription>{MEAL_IMAGE_GUIDE}</DialogDescription>
        </DialogHeader>

        <div className="relative h-72 w-full overflow-hidden rounded-xl bg-black">
          {imageSrc ? (
            <Cropper
              image={imageSrc}
              crop={crop}
              zoom={zoom}
              aspect={MEAL_IMAGE_ASPECT}
              cropShape="round"
              showGrid={false}
              onCropChange={setCrop}
              onZoomChange={setZoom}
              onCropComplete={onCropComplete}
            />
          ) : null}
        </div>

        <div className="space-y-2">
          <label className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
            Zoom
          </label>
          <Slider
            value={[zoom]}
            min={1}
            max={3}
            step={0.05}
            onValueChange={(v) => setZoom(v[0] ?? 1)}
          />
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="px-5 py-2.5 rounded-full ring-1 ring-hairline text-sm font-medium"
            disabled={busy}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void handleApply()}
            disabled={busy || !croppedAreaPixels}
            className="px-5 py-2.5 rounded-full bg-primary text-primary-foreground text-sm font-medium disabled:opacity-60"
          >
            {busy ? "Applying…" : "Use crop"}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
