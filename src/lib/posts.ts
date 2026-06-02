export type Post = {
  slug: string;
  title: string;
  excerpt: string;
  date: string;
  readMinutes: number;
  topic: string;
  body: string[];
};

export const posts: Post[] = [
  {
    slug: "outside-catering-done-properly",
    title: "Outside Catering, Done Properly",
    excerpt:
      "How we plan, plate, and deliver catering that tastes like it was made in the room — not reheated in it.",
    date: "May 28, 2026",
    readMinutes: 4,
    topic: "Catering",
    body: [
      "Most catering fails for the same quiet reason: the food is cooked too early, held too long, and arrives a shadow of itself. We built Table Theory's outside catering service around a different premise — the dish should taste, look, and feel as though the kitchen moved into your space for the day.",
      "Every catering order begins with a short conversation. We ask what the gathering is, who is in the room, and what we'd like guests to remember about the food. From there we propose a tight menu — never a sprawling buffet — built around one or two anchor dishes and considered sides that travel well.",
      "On the day, our team finishes hot elements on-site whenever possible: searing, glazing, and plating in the final minutes before service. Cold elements arrive pre-portioned in linen-lined trays. The result is catering that doesn't taste like catering — it tastes like dinner.",
      "Whether you're feeding twelve at a launch, fifty at an office lunch, or two hundred at a private celebration, the principle holds: fewer dishes, made properly, delivered with care.",
    ],
  },
  {
    slug: "lunch-for-the-office-that-actually-works",
    title: "Lunch for the Office That Actually Works",
    excerpt:
      "Affordable, dependable, healthy meals delivered to your team — without the spreadsheet headache.",
    date: "May 20, 2026",
    readMinutes: 3,
    topic: "Workplace",
    body: [
      "Office lunch is a logistics problem disguised as a food problem. Orders get lost, dietary notes go missing, the rider arrives during a meeting, and someone's salad ends up on the wrong floor. We've spent the last year quietly fixing that.",
      "Our workplace plan delivers one carefully composed meal to your team each day at a fixed window. The menu is set the evening before, so there is nothing to choose, no Slack thread, no spreadsheet. You eat what the kitchen is excited about — and the kitchen is excited about something different every day.",
      "Pricing is honest. Per-plate rates drop as the team size grows, and there are no service fees, no tips, no surcharges hidden in the fine print. Invoicing is monthly, in one line.",
      "The result is a quieter lunch hour. Better food, fewer decisions, and a team that comes back from lunch ready to think again.",
    ],
  },
  {
    slug: "convenience-without-the-compromise",
    title: "Convenience Without the Compromise",
    excerpt:
      "Why fast food made us slower — and how a single daily plate brings the ritual back without the friction.",
    date: "May 12, 2026",
    readMinutes: 5,
    topic: "Philosophy",
    body: [
      "Convenience used to mean fast food. It meant trading the dignity of the meal for the speed of the transaction. We don't think it should. Convenience, done well, is the absence of friction — not the absence of care.",
      "Table Theory exists because most of us are tired of choosing. We open a delivery app, scroll a hundred restaurants, and end up with something we don't quite want. The plate arrives lukewarm, the portion is wrong, the calories are a mystery.",
      "By cooking one dish a day — a single, considered plate — we remove the decision entirely. Our chefs design each menu around seasonality, nutritional balance, and the ingredients we trust most. You see today's plate, you see tomorrow's, and you choose your day.",
      "It's faster than ordering from a long menu. It's healthier than reheating leftovers. And it's quietly cheaper, because we buy in volume and waste nothing. Convenience, brought back to its original meaning: the easiest possible path to a meal worth sitting down for.",
    ],
  },
];

export const getPost = (slug: string) => posts.find((p) => p.slug === slug);
