import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Accordion from "../index";

function render(element: React.ReactElement) {
  const container = document.createElement("div");
  container.innerHTML = renderToStaticMarkup(element);
  return container;
}

describe("Accordion props", () => {
  it("preserves IDs and classes on each structure, with header props on the button", () => {
    const container = render(
      <Accordion id="root-id" className="root-class" headingLevel={3}>
        <Accordion.Group id="group-id" className="group-class">
          <Accordion.Item id="item-id" className="item-class">
            <Accordion.Header id="header-id" className="header-class">
              Question
            </Accordion.Header>
            <Accordion.Panel id="panel-id" className="panel-class">
              Answer
            </Accordion.Panel>
          </Accordion.Item>
        </Accordion.Group>
      </Accordion>,
    );
    expect(container.querySelector("#root-id")).toHaveClass("root-class");
    expect(container.querySelector("#group-id")).toHaveClass("group-class");
    expect(container.querySelector("#item-id")).toHaveClass("item-class");
    expect(container.querySelector("h3 > #header-id")).toHaveClass("header-class");
    expect(container.querySelector("#header-id")).toHaveAttribute(
      "aria-controls",
      "panel-id",
    );
    expect(container.querySelector("#panel-id .panel-class")).toHaveTextContent("Answer");
  });

  it("applies the common icon and supports a header override and hiding", () => {
    const container = render(
      <Accordion icon="FiPlus">
        <Accordion.Item>
          <Accordion.Header>Common</Accordion.Header>
          <Accordion.Panel />
        </Accordion.Item>
        <Accordion.Item>
          <Accordion.Header icon="FiMinus">Override</Accordion.Header>
          <Accordion.Panel />
        </Accordion.Item>
        <Accordion.Item>
          <Accordion.Header icon={false}>Hidden</Accordion.Header>
          <Accordion.Panel />
        </Accordion.Item>
      </Accordion>,
    );
    const buttons = container.querySelectorAll("button");
    expect(buttons[0]?.querySelectorAll("svg line")).toHaveLength(2);
    expect(buttons[1]?.querySelectorAll("svg line")).toHaveLength(1);
    expect(buttons[2]?.querySelector("svg")).toBeNull();
  });

  it("allows an individual icon when the common icon is hidden", () => {
    const container = render(
      <Accordion icon={false}>
        <Accordion.Item>
          <Accordion.Header>Hidden</Accordion.Header>
          <Accordion.Panel />
        </Accordion.Item>
        <Accordion.Item>
          <Accordion.Header icon="FiPlus">Visible</Accordion.Header>
          <Accordion.Panel />
        </Accordion.Item>
      </Accordion>,
    );
    const buttons = container.querySelectorAll("button");
    expect(buttons[0]?.querySelector("svg")).toBeNull();
    expect(buttons[1]?.querySelectorAll("svg line")).toHaveLength(2);
  });
});
