import { describe, expect, it } from "vitest";
import { formatList, type ListItem } from "./copy-list";

const items: ListItem[] = [
  {
    text: "Valider le périmètre",
    checked: false,
    children: [
      { text: "vérifier le budget", checked: true },
      { text: "demander les specs", checked: false },
    ],
  },
  { text: "Chiffrer la phase 2", checked: true },
];

describe("formatList", () => {
  it("renders plain bullets with a check mark on done items", () => {
    expect(formatList("Séance client", items, "plain")).toBe(
      [
        "Séance client",
        "- Valider le périmètre",
        "  - ✓ vérifier le budget",
        "  - demander les specs",
        "- ✓ Chiffrer la phase 2",
      ].join("\n"),
    );
  });

  it("renders markdown task lists with a bold title", () => {
    expect(formatList("Séance client", items, "markdown")).toBe(
      [
        "**Séance client**",
        "- [ ] Valider le périmètre",
        "  - [x] vérifier le budget",
        "  - [ ] demander les specs",
        "- [x] Chiffrer la phase 2",
      ].join("\n"),
    );
  });

  it("leaves stateless items as plain bullets in both styles", () => {
    const time: ListItem[] = [
      { text: "Mardi 18 août", children: [{ text: "2h revue" }] },
    ];
    expect(formatList("Demo · S34", time, "plain")).toBe(
      "Demo · S34\n- Mardi 18 août\n  - 2h revue",
    );
    expect(formatList("Demo · S34", time, "markdown")).toBe(
      "**Demo · S34**\n- Mardi 18 août\n  - 2h revue",
    );
  });

  it("returns just the title when there is nothing to list", () => {
    expect(formatList("Vide", [], "plain")).toBe("Vide");
  });
});
