import { getByRole } from "@testing-library/dom";
import { renderToStaticMarkup } from "react-dom/server";
import Accordion from "../index";

describe("Accordion static accessibility", () => {
  it.each([1, 2, 3, 4, 5, 6] as const)("renders heading level %i", (level) => {
    const html = renderToStaticMarkup(
      <Accordion headingLevel={level}>
        <Accordion.Item>
          <Accordion.Header>Question</Accordion.Header>
          <Accordion.Panel>Answer</Accordion.Panel>
        </Accordion.Item>
      </Accordion>,
    );
    const container = document.createElement("div");
    container.innerHTML = html;
    expect(container.querySelector("button")?.parentElement?.tagName).toBe(`H${level}`);
  });

  it("applies a common heading level and preserves names from header content", () => {
    const html = renderToStaticMarkup(
      <Accordion headingLevel={3}>
        <Accordion.Item>
          <Accordion.Header>Shipping details</Accordion.Header>
          <Accordion.Panel>Shipping answer</Accordion.Panel>
        </Accordion.Item>
        <Accordion.Item>
          <Accordion.Header>
            <svg role="img" aria-label="Account settings" />
          </Accordion.Header>
          <Accordion.Panel>Settings answer</Accordion.Panel>
        </Accordion.Item>
      </Accordion>,
    );
    const container = document.createElement("div");
    container.innerHTML = html;
    const textButton = getByRole(container, "button", { name: "Shipping details" });
    const iconButton = getByRole(container, "button", { name: "Account settings" });
    expect(textButton.parentElement?.tagName).toBe("H3");
    expect(iconButton.parentElement?.tagName).toBe("H3");
    for (const button of [textButton, iconButton]) {
      const panel = container.querySelector(
        `[id="${button.getAttribute("aria-controls")}"]`,
      );
      expect(panel).not.toBeNull();
      expect(panel).not.toHaveAttribute("role", "region");
    }
  });

  it("does not add a heading wrapper unless a heading level is supplied", () => {
    const html = renderToStaticMarkup(
      <Accordion>
        <Accordion.Item>
          <Accordion.Header>Question</Accordion.Header>
          <Accordion.Panel>Answer</Accordion.Panel>
        </Accordion.Item>
      </Accordion>,
    );
    const container = document.createElement("div");
    container.innerHTML = html;
    expect(container.querySelector("h1,h2,h3,h4,h5,h6")).toBeNull();
  });
});
