import { ImageCropDialog } from "@/components/admin/image-crop-dialog";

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
  return (
    <ImageCropDialog
      open={open}
      imageSrc={imageSrc}
      onOpenChange={onOpenChange}
      onComplete={onComplete}
      title="Crop meal photo"
      description={MEAL_IMAGE_GUIDE}
      aspect={MEAL_IMAGE_ASPECT}
      cropShape="round"
      outputSize={1200}
      mimeType="image/jpeg"
      quality={0.9}
    />
  );
}
