import { renderToStaticMarkup } from "react-dom/server";
import Accordion from "../index";

describe("Accordion static rendering", () => {
  it("renders closed and default-open items with their panel content in the DOM", () => {
    const html = renderToStaticMarkup(
      <Accordion>
        <Accordion.Item>
          <Accordion.Header>Closed question</Accordion.Header>
          <Accordion.Panel>Closed answer</Accordion.Panel>
        </Accordion.Item>
        <Accordion.Item defaultOpen>
          <Accordion.Header>Open question</Accordion.Header>
          <Accordion.Panel>Open answer</Accordion.Panel>
        </Accordion.Item>
      </Accordion>,
    );
    const container = document.createElement("div");
    container.innerHTML = html;

    const buttons = container.querySelectorAll("button");
    const panels = container.querySelectorAll("[data-accordion-panel]");
    expect(container.firstElementChild).toHaveAttribute("data-component", "accordion");
    expect(buttons).toHaveLength(2);
    expect(buttons[0]).toHaveAttribute("aria-expanded", "false");
    expect(buttons[1]).toHaveAttribute("aria-expanded", "true");
    expect(panels).toHaveLength(2);
    expect(panels[0]).toHaveAttribute("hidden");
    expect(panels[0]).toHaveTextContent("Closed answer");
    expect(panels[1]).not.toHaveAttribute("hidden");
    expect(panels[1]).toHaveTextContent("Open answer");
  });

  it("connects each header to a unique generated or explicitly supplied panel ID", () => {
    const html = renderToStaticMarkup(
      <>
        <Accordion>
          <Accordion.Item>
            <Accordion.Header>First</Accordion.Header>
            <Accordion.Panel>First panel</Accordion.Panel>
          </Accordion.Item>
          <Accordion.Item>
            <Accordion.Header>Second</Accordion.Header>
            <Accordion.Panel>Second panel</Accordion.Panel>
          </Accordion.Item>
        </Accordion>
        <Accordion>
          <Accordion.Item>
            <Accordion.Header>Named</Accordion.Header>
            <Accordion.Panel id="named-panel">Named panel</Accordion.Panel>
          </Accordion.Item>
        </Accordion>
      </>,
    );
    const container = document.createElement("div");
    container.innerHTML = html;
    const buttons = [...container.querySelectorAll("button")];
    const panels = [...container.querySelectorAll("[data-accordion-panel]")];
    const ids = panels.map((panel) => panel.id);

    expect(ids[0]).toMatch(/^accordion-/);
    expect(ids[1]).toMatch(/^accordion-/);
    expect(new Set(ids).size).toBe(3);
    expect(ids[2]).toBe("named-panel");
    expect(buttons.map((button) => button.getAttribute("aria-controls"))).toEqual(ids);
  });

  it("places the default chevron inside the header button and separates panel hiding from author styling", () => {
    const html = renderToStaticMarkup(
      <Accordion>
        <Accordion.Item>
          <Accordion.Header>Question</Accordion.Header>
          <Accordion.Panel className="author-hidden">Answer</Accordion.Panel>
        </Accordion.Item>
      </Accordion>,
    );
    const container = document.createElement("div");
    container.innerHTML = html;
    const button = container.querySelector("button");
    const panel = container.querySelector("[data-accordion-panel]");

    expect(button).toHaveAttribute("type", "button");
    expect(button?.querySelector('svg[aria-hidden="true"] polyline')).toHaveAttribute(
      "points",
      "6 9 12 15 18 9",
    );
    expect(panel).toHaveAttribute("hidden");
    expect(panel?.querySelector(".author-hidden")).toHaveTextContent("Answer");
  });

  it("preserves multiple initially open items in a multiple group", () => {
    const html = renderToStaticMarkup(
      <Accordion>
        <Accordion.Group multiple>
          <Accordion.Item defaultOpen>
            <Accordion.Header>First group question</Accordion.Header>
            <Accordion.Panel>First group answer</Accordion.Panel>
          </Accordion.Item>
          <Accordion.Item defaultOpen>
            <Accordion.Header>Second group question</Accordion.Header>
            <Accordion.Panel>Second group answer</Accordion.Panel>
          </Accordion.Item>
        </Accordion.Group>
      </Accordion>,
    );
    const container = document.createElement("div");
    container.innerHTML = html;
    const group = container.querySelector("[data-accordion-group]");
    expect(group).toHaveAttribute("data-accordion-multiple", "true");
    expect(group?.querySelectorAll('button[aria-expanded="true"]')).toHaveLength(2);
    expect(group?.querySelectorAll("[data-accordion-panel]:not([hidden])")).toHaveLength(
      2,
    );
  });
});
