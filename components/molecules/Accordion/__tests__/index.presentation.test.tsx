import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Accordion from "../index";

const sizes = ["small", "medium", "large"] as const;
const variants = ["divided", "outlined", "filled"] as const;

describe("Accordion presentation props", () => {
  it("does not write position styles into the initial HTML", () => {
    const html = renderToStaticMarkup(
      <Accordion>
        <Accordion.Group>
          <Accordion.Item>
            <Accordion.Header>One</Accordion.Header>
            <Accordion.Panel />
          </Accordion.Item>
          <Accordion.Item>
            <Accordion.Header>Two</Accordion.Header>
            <Accordion.Panel />
          </Accordion.Item>
        </Accordion.Group>
        <Accordion.Item>
          <Accordion.Header>Three</Accordion.Header>
          <Accordion.Panel />
        </Accordion.Item>
      </Accordion>,
    );
    const container = document.createElement("div");
    container.innerHTML = html;
    const items = [...container.querySelectorAll<HTMLElement>("[data-accordion-item]")];
    expect(items).toHaveLength(3);
    for (const item of items) {
      expect(item).not.toHaveAttribute("style");
      expect(item).not.toHaveAttribute("data-accordion-position");
    }
  });
  it("defaults to medium and divided", () => {
    const html = renderToStaticMarkup(
      <Accordion>
        <Accordion.Item>
          <Accordion.Header>Q</Accordion.Header>
          <Accordion.Panel>A</Accordion.Panel>
        </Accordion.Item>
      </Accordion>,
    );
    const container = document.createElement("div");
    container.innerHTML = html;
    expect(container.firstElementChild).toHaveClass(
      "accordion",
      "accordion--medium",
      "accordion--divided",
    );
    expect(container.querySelector("button")?.parentElement).toHaveClass(
      "accordion__item",
    );
  });

  it.each(sizes.flatMap((size) => variants.map((variant) => [size, variant] as const)))(
    "renders %s / %s",
    (size, variant) => {
      const html = renderToStaticMarkup(
        <Accordion size={size} variant={variant} className="custom">
          <Accordion.Item>
            <Accordion.Header>Q</Accordion.Header>
            <Accordion.Panel>A</Accordion.Panel>
          </Accordion.Item>
        </Accordion>,
      );
      const container = document.createElement("div");
      container.innerHTML = html;
      expect(container.firstElementChild).toHaveClass(
        "custom",
        `accordion--${size}`,
        `accordion--${variant}`,
      );
      expect(container.querySelector("button svg")).not.toBeNull();
    },
  );
});
