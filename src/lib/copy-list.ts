// Text rendering of a card's content for the clipboard. Two styles: plain
// bullets for mails and chats, markdown task lists for notes and tickets.

export type ListItem = {
  text: string;
  // Absent means the item carries no state (a time entry, a day header).
  checked?: boolean;
  children?: ListItem[];
};

export type ListStyle = "plain" | "markdown";

function bullet(item: ListItem, style: ListStyle): string {
  if (item.checked === undefined) return `- ${item.text}`;
  if (style === "markdown") return `- [${item.checked ? "x" : " "}] ${item.text}`;
  return item.checked ? `- ✓ ${item.text}` : `- ${item.text}`;
}

function lines(items: ListItem[], style: ListStyle, depth: number): string[] {
  const indent = "  ".repeat(depth);
  return items.flatMap((item) => [
    `${indent}${bullet(item, style)}`,
    ...lines(item.children ?? [], style, depth + 1),
  ]);
}

export function formatList(
  title: string,
  items: ListItem[],
  style: ListStyle,
): string {
  const head = style === "markdown" ? `**${title}**` : title;
  return [head, ...lines(items, style, 0)].join("\n");
}
