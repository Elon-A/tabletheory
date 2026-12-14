import plateToday from "@/assets/plate-today.jpg";
import plateTomorrow from "@/assets/plate-tomorrow.jpg";
import plateThursday from "@/assets/plate-thursday.jpg";
import plateFriday from "@/assets/plate-friday.jpg";

export type Meal = {
  id: string;
  day: "today" | "tomorrow" | "later";
  dayLabel: string;
  dateLabel: string;
  serviceDate?: string;
  orderable?: boolean;
  /** Plates still available when the kitchen set a cap; null/undefined = unlimited. */
  platesLeft?: number | null;
  title: string;
  shortDescription: string;
  longDescription: string;
  price: number;
  currency: string;
  image: string;
  ingredients: string[];
  allergens: string[];
  popular?: boolean;
  rating?: { score: number; count: number };
};

export const meals: Meal[] = [
  {
    id: "tuesday",
    day: "today",
    dayLabel: "Today · Tuesday",
    dateLabel: "Tuesday, June 2",
    title: "Braised Short Rib with Parsnip Purée and Gremolata",
    shortDescription: "Slow-braised twelve hours in red wine and aromatics.",
    longDescription:
      "Slow-braised for twelve hours in a reduction of red wine and aromatic herbs. Served over a velvet-smooth parsnip silk with lemon-zest gremolata for a bright, herbaceous finish.",
    price: 24,
    currency: "USD",
    image: plateToday,
    ingredients: ["Prime Rib", "Parsnips", "Bone Broth", "Flat-leaf Parsley", "Garlic", "Lemon"],
    allergens: ["Dairy (Butter in purée)"],
    popular: true,
    rating: { score: 4.9, count: 128 },
  },
  {
    id: "wednesday",
    day: "tomorrow",
    dayLabel: "Tomorrow · Wednesday",
    dateLabel: "Wednesday, June 3",
    title: "Wild Mushroom Risotto with Black Truffle",
    shortDescription: "Carnaroli, slow-stirred in mushroom broth, finished with shaved truffle.",
    longDescription:
      "Carnaroli rice slow-stirred in a smoked mushroom broth, folded with confit shimeji and porcini, finished with a generous shaving of black truffle and a thread of grass-fed butter.",
    price: 26,
    currency: "USD",
    image: plateTomorrow,
    ingredients: ["Carnaroli Rice", "Shimeji", "Porcini", "Black Truffle", "Parmigiano", "Shallot"],
    allergens: ["Dairy", "Sulphites"],
  },
  {
    id: "thursday",
    day: "later",
    dayLabel: "Thursday",
    dateLabel: "Thursday, June 4",
    title: "Pan-Seared Seabream with Charred Lemon and Herb Oil",
    shortDescription: "Line-caught seabream, golden skin, bright citrus, soft herb oil.",
    longDescription:
      "Line-caught seabream pan-seared to a crisp, golden skin, finished over charred Amalfi lemon and a slow-infused parsley and dill oil. Served with new-season potatoes and seasonal greens.",
    price: 25,
    currency: "USD",
    image: plateThursday,
    ingredients: ["Seabream", "New Potatoes", "Lemon", "Parsley", "Dill", "Capers"],
    allergens: ["Fish"],
  },
  {
    id: "friday",
    day: "later",
    dayLabel: "Friday",
    dateLabel: "Friday, June 5",
    title: "Miso-Glazed Aubergine with Sesame and Pickled Ginger",
    shortDescription: "Slow-roasted aubergine lacquered in white miso, finished with sesame.",
    longDescription:
      "Aubergine slow-roasted then lacquered in a sweet white-miso glaze, finished with toasted sesame, pickled ginger, and a bowl of jasmine rice. A quiet, vegetable-forward end to the week.",
    price: 22,
    currency: "USD",
    image: plateFriday,
    ingredients: ["Aubergine", "White Miso", "Sesame", "Ginger", "Jasmine Rice", "Spring Onion"],
    allergens: ["Soy", "Sesame"],
  },
];

export const MERCHANT_CODE = "MTN: *165*3# • Code 247813";
