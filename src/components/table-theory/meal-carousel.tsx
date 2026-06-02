import { useCallback, useEffect, useState } from "react";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  type CarouselApi,
} from "@/components/ui/carousel";
import { MealPlate } from "./meal-plate";
import type { Meal } from "@/lib/meals";

type MealCarouselProps = {
  meals: Meal[];
  activeIdx: number;
  onActiveChange: (idx: number) => void;
  onMealClick: (meal: Meal) => void;
};

export function MealCarousel({ meals, activeIdx, onActiveChange, onMealClick }: MealCarouselProps) {
  const [api, setApi] = useState<CarouselApi>();

  const onSelect = useCallback(() => {
    if (!api) return;
    onActiveChange(api.selectedScrollSnap());
  }, [api, onActiveChange]);

  useEffect(() => {
    if (!api) return;
    onSelect();
    api.on("reInit", onSelect);
    api.on("select", onSelect);
    return () => {
      api.off("reInit", onSelect);
      api.off("select", onSelect);
    };
  }, [api, onSelect]);

  useEffect(() => {
    if (!api || api.selectedScrollSnap() === activeIdx) return;
    api.scrollTo(activeIdx);
  }, [api, activeIdx]);

  const goTo = (idx: number) => {
    api?.scrollTo(idx);
    onActiveChange(idx);
  };

  return (
    <div className="w-full -mx-6 sm:mx-0">
      <Carousel
        setApi={setApi}
        opts={{
          align: "center",
          loop: false,
          dragFree: false,
          containScroll: "trimSnaps",
        }}
        className="w-full"
      >
        <CarouselContent className="-ml-3 md:-ml-4">
          {meals.map((m, i) => (
            <CarouselItem
              key={m.id}
              className="basis-[82%] sm:basis-[72%] md:basis-[62%] lg:basis-[56%] pl-3 md:pl-4"
            >
              <div className="flex justify-center">
                <MealPlate
                  meal={m}
                  active={i === activeIdx}
                  priority={i === 0}
                  onClick={() => onMealClick(m)}
                />
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>
        <CarouselPrevious
          variant="outline"
          className="left-1 sm:left-3 size-10 border-hairline bg-background/90 backdrop-blur-sm shadow-sm disabled:opacity-30"
        />
        <CarouselNext
          variant="outline"
          className="right-1 sm:right-3 size-10 border-hairline bg-background/90 backdrop-blur-sm shadow-sm disabled:opacity-30"
        />
      </Carousel>

      <div className="flex justify-center gap-2 mt-6">
        {meals.map((m, i) => (
          <button
            key={m.id}
            type="button"
            aria-label={`View ${m.dayLabel}`}
            onClick={() => goTo(i)}
            className={`h-1 rounded-full transition-all duration-500 ${
              i === activeIdx ? "w-8 bg-foreground" : "w-2 bg-foreground/15 hover:bg-foreground/30"
            }`}
          />
        ))}
      </div>
    </div>
  );
}
