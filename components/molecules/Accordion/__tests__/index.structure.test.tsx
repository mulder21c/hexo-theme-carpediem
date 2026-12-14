import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Accordion from "../index";

const validItem = (
  <Accordion.Item>
    <Accordion.Header>Question</Accordion.Header>
    <Accordion.Panel />
  </Accordion.Item>
);

describe("Accordion structure", () => {
  it("renders a single item, arrays and an empty panel", () => {
    const html = renderToStaticMarkup(<Accordion>{[null, false, validItem]}</Accordion>);
    expect(html).toContain("Question");
    expect(html).toContain("data-accordion-panel");
  });

  it.each([
    ["empty root", <Accordion key="case" />],
    [
      "empty group",
      <Accordion key="case">
        <Accordion.Group />
      </Accordion>,
    ],
    [
      "missing panel",
      <Accordion key="case">
        <Accordion.Item>
          <Accordion.Header>Q</Accordion.Header>
        </Accordion.Item>
      </Accordion>,
    ],
    [
      "wrong order",
      <Accordion key="case">
        <Accordion.Item>
          <Accordion.Panel />
          <Accordion.Header>Q</Accordion.Header>
        </Accordion.Item>
      </Accordion>,
    ],
    [
      "wrapper",
      <Accordion key="case">
        <div>{validItem}</div>
      </Accordion>,
    ],
    [
      "nested group",
      <Accordion key="case">
        <Accordion.Group>
          <Accordion.Group>{validItem}</Accordion.Group>
        </Accordion.Group>
      </Accordion>,
    ],
    [
      "multiple defaults",
      <Accordion key="case">
        <Accordion.Group>
          <Accordion.Item defaultOpen>
            <Accordion.Header>A</Accordion.Header>
            <Accordion.Panel />
          </Accordion.Item>
          <Accordion.Item defaultOpen>
            <Accordion.Header>B</Accordion.Header>
            <Accordion.Panel />
          </Accordion.Item>
        </Accordion.Group>
      </Accordion>,
    ],
    ["orphan group", <Accordion.Group key="case">{validItem}</Accordion.Group>],
    ["orphan item", validItem],
    ["orphan header", <Accordion.Header key="case">Q</Accordion.Header>],
    ["orphan panel", <Accordion.Panel key="case" />],
    [
      "invalid root id",
      <Accordion key="case" id="">
        {validItem}
      </Accordion>,
    ],
    [
      "invalid group id",
      <Accordion key="case">
        <Accordion.Group id="bad id">{validItem}</Accordion.Group>
      </Accordion>,
    ],
    [
      "invalid item id",
      <Accordion key="case">
        <Accordion.Item id="">
          <Accordion.Header>Q</Accordion.Header>
          <Accordion.Panel />
        </Accordion.Item>
      </Accordion>,
    ],
    [
      "invalid header id",
      <Accordion key="case">
        <Accordion.Item>
          <Accordion.Header id={"bad\tid"}>Q</Accordion.Header>
          <Accordion.Panel />
        </Accordion.Item>
      </Accordion>,
    ],
    [
      "invalid panel id",
      <Accordion key="case">
        <Accordion.Item>
          <Accordion.Header>Q</Accordion.Header>
          <Accordion.Panel id="" />
        </Accordion.Item>
      </Accordion>,
    ],
  ])("rejects %s", (_name, element) => {
    expect(() => renderToStaticMarkup(element)).toThrow(/Accordion/);
  });
});
