/** First letters of the first two words, ignoring the Arabic article: "البناء الحديث" → "بح" */
export function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => (part.startsWith("ال") && part.length > 3 ? part.slice(2) : part)[0] ?? "")
    .join("")
    .toUpperCase();
}
