import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Accordion from "../index";

describe("Accordion print markup", () => {
  it("keeps the Accordion-owned closed wrapper separate from author-hidden content", () => {
    const html = renderToStaticMarkup(
      <Accordion icon={false}>
        <Accordion.Item>
          <Accordion.Header>Question</Accordion.Header>
          <Accordion.Panel className="author-hidden">Answer</Accordion.Panel>
        </Accordion.Item>
      </Accordion>,
    );
    const container = document.createElement("div");
    container.innerHTML = html;
    const panel = container.querySelector("[data-accordion-panel]");
    expect(panel).toHaveAttribute("hidden");
    expect(panel).not.toHaveClass("author-hidden");
    expect(panel?.querySelector(".author-hidden")).toHaveTextContent("Answer");
    expect(container.querySelector("button svg")).toBeNull();
  });
});
