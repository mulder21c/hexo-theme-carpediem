import { useEffect, useRef, type PropsWithChildren } from "react";
import { expect, waitFor, within } from "storybook/test";
import dedent from "ts-dedent";
import preview from "../../../.storybook/preview";
import layoutImageUrl from "./__tests__/fixtures/layout-image.svg?no-inline";
import Accordion from "./index";
import type { AccordionManagerInstance } from "./type";

function AccordionInitializer({ children }: PropsWithChildren) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const roots = containerRef.current?.querySelectorAll('[data-component="accordion"]');
    const AccordionManager = window.AccordionManager;
    if (!roots || AccordionManager === undefined) {
      return undefined;
    }

    const managers: AccordionManagerInstance[] = [];
    try {
      roots.forEach((root) => managers.push(new AccordionManager(root)));
    } catch (error) {
      managers.forEach((manager) => manager.destroy());
      throw error;
    }

    return () => managers.forEach((manager) => manager.destroy());
  }, []);

  return <div ref={containerRef}>{children}</div>;
}

const meta = preview.meta({
  title: "Molecules/Accordion",
  component: Accordion,
  decorators: [
    (Story) => (
      <AccordionInitializer>
        <div style={{ minWidth: "320px", width: "100%" }}>
          <Story />
        </div>
      </AccordionInitializer>
    ),
  ],
  parameters: {
    docs: {
      source: { type: "dynamic" },
      description: {
        component: dedent`
          Renders expandable sections composed of headers and panels. Items can
          open independently or belong to a single- or multiple-open group.

          ## ✨ Key Features

          ### ⚙️ Behavior
          - Place \`Accordion.Item\` or \`Accordion.Group\` directly inside the root.
            Each group contains one or more items and cannot be nested.
          - Each item contains exactly one \`Accordion.Header\` followed by one
            \`Accordion.Panel\`. Set \`defaultOpen\` on an item to render it open.
          - Groups allow one open item by default. Set \`multiple\` to allow more;
            a single-open group can have at most one \`defaultOpen\` item.

          ### 🖱️ Interactions
          - Click, Enter, or Space toggles a header. Opening an item in a single-open
            group closes the other open item in that group.
          - Arrow Up and Arrow Down move focus between available headers, wrapping at
            either end. Home and End move focus to the first and last available header
            across the root, including its groups.

          ### ♿ Accessibility
          - Each header is a button with \`aria-expanded\` and \`aria-controls\` linked
            to its panel. Set \`headingLevel\` on the root to wrap all headers in
            headings of the appropriate level.
          - Provide an accessible name through each header's content and do not place
            interactive elements inside the header button. Closed panels are hidden.
          - Reduced-motion and forced-colors preferences are supported. Panels are
            displayed for printing.

          ## 🎨 Customization

          ### 💅 Styling
          - Choose \`size\` (\`small\`, \`medium\`, or \`large\`; default \`medium\`)
            and \`variant\` (\`divided\`, \`outlined\`, or \`filled\`; default \`divided\`).
          - Set \`icon\` on the root or override it on a header; set either to \`false\`
            to hide the icon. The default icon is \`FiChevronDown\`.
          - Use \`className\` on the root, group, item, header, or panel for custom
            styling. Theme variables control colors and focus styling.

          ## 💡 Usage Example

          \`\`\`tsx
          <Accordion id="faq" headingLevel={2} variant="outlined">
            <Accordion.Group>
              <Accordion.Item defaultOpen>
                <Accordion.Header>How does it work?</Accordion.Header>
                <Accordion.Panel>The first answer.</Accordion.Panel>
              </Accordion.Item>
              <Accordion.Item>
                <Accordion.Header>Where can I learn more?</Accordion.Header>
                <Accordion.Panel>The second answer.</Accordion.Panel>
              </Accordion.Item>
            </Accordion.Group>
          </Accordion>
          \`\`\`

          After the theme's client-side UI bundle loads, initialize the root by ID:

          \`\`\`js
          const manager = new window.AccordionManager("faq");
          // Call manager.destroy() when the accordion is removed.
          \`\`\`

          ## ⚠️ Notes

          - \`destroy()\` restores the initial state and bootstrap attributes. Create a
            new manager to initialize that root again.
          - Authors must keep explicit and generated IDs unique across the page,
            avoid empty IDs and ASCII whitespace in IDs, and size panel content.
        `,
      },
    },
  },
});

export const Default = meta.story({
  render: () => (
    <Accordion>
      <Accordion.Item>
        <Accordion.Header>First question</Accordion.Header>
        <Accordion.Panel>First answer</Accordion.Panel>
      </Accordion.Item>
      <Accordion.Item defaultOpen>
        <Accordion.Header>Second question</Accordion.Header>
        <Accordion.Panel>Second answer</Accordion.Panel>
      </Accordion.Item>
    </Accordion>
  ),
  play: async ({ canvasElement, userEvent, step }) => {
    const canvas = within(canvasElement);
    const first = canvas.getByRole("button", { name: "First question" });
    const second = canvas.getByRole("button", { name: "Second question" });
    const firstPanel = document.getElementById(first.getAttribute("aria-controls") ?? "");
    const secondPanel = document.getElementById(
      second.getAttribute("aria-controls") ?? "",
    );

    await expect(firstPanel).not.toBeNull();
    await expect(secondPanel).not.toBeNull();
    await expect(second).toHaveAttribute("aria-expanded", "true");
    await expect(secondPanel).toBeVisible();

    await step("Pointer opens and closes the first panel", async () => {
      await userEvent.click(first);
      await expect(first).toHaveAttribute("aria-expanded", "true");
      await expect(firstPanel).toBeVisible();
      await userEvent.click(first);
      await expect(first).toHaveAttribute("aria-expanded", "false");
      await expect(firstPanel).toHaveAttribute("inert");
      await waitFor(() => expect(firstPanel).not.toBeVisible());
    });

    await step("Enter opens and closes the first panel", async () => {
      first.focus();
      await userEvent.keyboard("{Enter}");
      await expect(first).toHaveAttribute("aria-expanded", "true");
      await expect(firstPanel).toBeVisible();
      await userEvent.keyboard("{Enter}");
      await expect(first).toHaveAttribute("aria-expanded", "false");
      await expect(firstPanel).toHaveAttribute("inert");
      await waitFor(() => expect(firstPanel).not.toBeVisible());
    });

    await step("Space opens and closes the first panel", async () => {
      await userEvent.keyboard(" ");
      await expect(first).toHaveAttribute("aria-expanded", "true");
      await expect(firstPanel).toBeVisible();
      await userEvent.keyboard(" ");
      await expect(first).toHaveAttribute("aria-expanded", "false");
      await expect(firstPanel).toHaveAttribute("inert");
      await waitFor(() => expect(firstPanel).not.toBeVisible());
      await expect(second).toHaveAttribute("aria-expanded", "true");
      await expect(secondPanel).toBeVisible();
    });
  },
});

export const MixedGroups = meta.story({
  render: () => (
    <Accordion>
      <Accordion.Group>
        <Accordion.Item>
          <Accordion.Header>Single first</Accordion.Header>
          <Accordion.Panel>Single first answer</Accordion.Panel>
        </Accordion.Item>
        <Accordion.Item>
          <Accordion.Header>Single second</Accordion.Header>
          <Accordion.Panel>Single second answer</Accordion.Panel>
        </Accordion.Item>
      </Accordion.Group>
      <Accordion.Group multiple>
        <Accordion.Item>
          <Accordion.Header>Multiple first</Accordion.Header>
          <Accordion.Panel>Multiple first answer</Accordion.Panel>
        </Accordion.Item>
        <Accordion.Item>
          <Accordion.Header>Multiple second</Accordion.Header>
          <Accordion.Panel>Multiple second answer</Accordion.Panel>
        </Accordion.Item>
      </Accordion.Group>
      <Accordion.Item>
        <Accordion.Header>Independent first</Accordion.Header>
        <Accordion.Panel>Independent first answer</Accordion.Panel>
      </Accordion.Item>
      <Accordion.Item>
        <Accordion.Header>Independent second</Accordion.Header>
        <Accordion.Panel>Independent second answer</Accordion.Panel>
      </Accordion.Item>
    </Accordion>
  ),
  parameters: {
    docs: {
      description: {
        story: dedent`
          Compare three ways to combine items in one accordion:

          - **Single:** A group allows only one item to be open at a time.
          - **Multiple:** A group with \`multiple\` allows its items to stay open together.
          - **Independent:** Items outside a group open and close independently.

          Opening or closing an item does not change items in other groups.
        `,
      },
    },
  },
  play: async ({ canvasElement, userEvent }) => {
    const canvas = within(canvasElement);
    const singleFirst = canvas.getByRole("button", { name: "Single first" });
    const singleSecond = canvas.getByRole("button", { name: "Single second" });
    const multipleFirst = canvas.getByRole("button", { name: "Multiple first" });
    const multipleSecond = canvas.getByRole("button", { name: "Multiple second" });
    const independentFirst = canvas.getByRole("button", { name: "Independent first" });
    const independentSecond = canvas.getByRole("button", { name: "Independent second" });

    await userEvent.click(singleFirst);
    await userEvent.click(singleSecond);
    await expect(singleFirst).toHaveAttribute("aria-expanded", "false");
    await expect(singleSecond).toHaveAttribute("aria-expanded", "true");
    await userEvent.click(multipleFirst);
    await userEvent.click(multipleSecond);
    await userEvent.click(independentFirst);
    await userEvent.click(independentSecond);
    for (const button of [
      multipleFirst,
      multipleSecond,
      independentFirst,
      independentSecond,
    ]) {
      await expect(button).toHaveAttribute("aria-expanded", "true");
      await expect(
        document.getElementById(button.getAttribute("aria-controls") ?? ""),
      ).toBeVisible();
    }
    await expect(singleSecond).toHaveAttribute("aria-expanded", "true");
    await userEvent.click(singleSecond);
    await expect(singleSecond).toHaveAttribute("aria-expanded", "false");
    await expect(multipleFirst).toHaveAttribute("aria-expanded", "true");
    await expect(independentFirst).toHaveAttribute("aria-expanded", "true");
  },
});

const playComparison = async ({
  canvasElement,
  userEvent,
}: {
  canvasElement: HTMLElement;
  userEvent: {
    click: (element: Element) => Promise<void>;
    keyboard: (keys: string) => Promise<void>;
  };
}) => {
  const canvas = within(canvasElement);
  let checkedExamples = 0;
  for (const [size, min] of [
    ["small", 2.25],
    ["medium", 2.75],
    ["large", 3.25],
  ] as const) {
    for (const variant of ["divided", "outlined", "filled"] as const) {
      const example = canvas.queryByTestId(`${size}-${variant}`);
      if (!example) continue;
      checkedExamples += 1;
      const [first, second] = within(example).getAllByRole("button");
      const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
      await expect(Number.parseFloat(getComputedStyle(first!).minHeight)).toBeCloseTo(
        min * rem,
        0,
      );
      const icon = second!.querySelector("svg")!;
      await waitFor(() => {
        const transform = getComputedStyle(icon).transform;
        expect(transform).not.toBe("none");
        expect(new DOMMatrixReadOnly(transform).a).toBeCloseTo(-1, 1);
      });
      first!.focus();
      await userEvent.keyboard("{Tab}");
      await expect(second).toHaveFocus();
      const panel = document.getElementById(first!.getAttribute("aria-controls") ?? "");
      for (const input of ["pointer", "enter", "space"] as const) {
        first!.focus();
        if (input === "pointer") await userEvent.click(first!);
        else await userEvent.keyboard(input === "enter" ? "{Enter}" : " ");
        await expect(first).toHaveAttribute("aria-expanded", "true");
        await expect(panel).toBeVisible();
        if (input === "pointer") await userEvent.click(first!);
        else await userEvent.keyboard(input === "enter" ? "{Enter}" : " ");
        await expect(first).toHaveAttribute("aria-expanded", "false");
        await waitFor(() => expect(panel).not.toBeVisible());
        if (input !== "pointer") await expect(first).toHaveFocus();
      }
    }
  }
  await expect(checkedExamples).toBe(3);
};

export const Size = meta.story({
  render: () => (
    <div
      style={{
        width: "100%",
        maxWidth: "72rem",
        margin: "0 auto",
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 16rem), 1fr))",
        gap: "var(--spacing-2xl)",
        alignItems: "start",
      }}
    >
      <section
        data-testid="small-divided"
        style={{ minWidth: 0, display: "grid", gap: "var(--spacing-sm)" }}
      >
        <h3 style={{ margin: 0, textTransform: "capitalize" }}>small</h3>
        <Accordion size="small" variant="divided">
          <Accordion.Item>
            <Accordion.Header>First question</Accordion.Header>
            <Accordion.Panel>First answer</Accordion.Panel>
          </Accordion.Item>
          <Accordion.Item defaultOpen>
            <Accordion.Header>Second question</Accordion.Header>
            <Accordion.Panel>Second answer</Accordion.Panel>
          </Accordion.Item>
          <Accordion.Item>
            <Accordion.Header>Third question</Accordion.Header>
            <Accordion.Panel>Third answer</Accordion.Panel>
          </Accordion.Item>
        </Accordion>
      </section>
      <section
        data-testid="medium-divided"
        style={{ minWidth: 0, display: "grid", gap: "var(--spacing-sm)" }}
      >
        <h3 style={{ margin: 0, textTransform: "capitalize" }}>medium (default)</h3>
        <Accordion size="medium" variant="divided">
          <Accordion.Item>
            <Accordion.Header>First question</Accordion.Header>
            <Accordion.Panel>First answer</Accordion.Panel>
          </Accordion.Item>
          <Accordion.Item defaultOpen>
            <Accordion.Header>Second question</Accordion.Header>
            <Accordion.Panel>Second answer</Accordion.Panel>
          </Accordion.Item>
          <Accordion.Item>
            <Accordion.Header>Third question</Accordion.Header>
            <Accordion.Panel>Third answer</Accordion.Panel>
          </Accordion.Item>
        </Accordion>
      </section>
      <section
        data-testid="large-divided"
        style={{ minWidth: 0, display: "grid", gap: "var(--spacing-sm)" }}
      >
        <h3 style={{ margin: 0, textTransform: "capitalize" }}>large</h3>
        <Accordion size="large" variant="divided">
          <Accordion.Item>
            <Accordion.Header>First question</Accordion.Header>
            <Accordion.Panel>First answer</Accordion.Panel>
          </Accordion.Item>
          <Accordion.Item defaultOpen>
            <Accordion.Header>Second question</Accordion.Header>
            <Accordion.Panel>Second answer</Accordion.Panel>
          </Accordion.Item>
          <Accordion.Item>
            <Accordion.Header>Third question</Accordion.Header>
            <Accordion.Panel>Third answer</Accordion.Panel>
          </Accordion.Item>
        </Accordion>
      </section>
    </div>
  ),
  parameters: {
    layout: "padded",
    docs: { description: { story: "Compare the three sizes using the default style." } },
  },
  play: playComparison,
});

export const Variant = meta.story({
  render: () => (
    <div
      style={{
        width: "100%",
        maxWidth: "72rem",
        margin: "0 auto",
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 16rem), 1fr))",
        gap: "var(--spacing-2xl)",
        alignItems: "start",
      }}
    >
      <section
        data-testid="medium-divided"
        style={{ minWidth: 0, display: "grid", gap: "var(--spacing-sm)" }}
      >
        <h3 style={{ margin: 0, textTransform: "capitalize" }}>divided (default)</h3>
        <Accordion size="medium" variant="divided">
          <Accordion.Item>
            <Accordion.Header>First question</Accordion.Header>
            <Accordion.Panel>First answer</Accordion.Panel>
          </Accordion.Item>
          <Accordion.Item defaultOpen>
            <Accordion.Header>Second question</Accordion.Header>
            <Accordion.Panel>Second answer</Accordion.Panel>
          </Accordion.Item>
          <Accordion.Item>
            <Accordion.Header>Third question</Accordion.Header>
            <Accordion.Panel>Third answer</Accordion.Panel>
          </Accordion.Item>
        </Accordion>
      </section>
      <section
        data-testid="medium-outlined"
        style={{ minWidth: 0, display: "grid", gap: "var(--spacing-sm)" }}
      >
        <h3 style={{ margin: 0, textTransform: "capitalize" }}>outlined</h3>
        <Accordion size="medium" variant="outlined">
          <Accordion.Item>
            <Accordion.Header>First question</Accordion.Header>
            <Accordion.Panel>First answer</Accordion.Panel>
          </Accordion.Item>
          <Accordion.Item defaultOpen>
            <Accordion.Header>Second question</Accordion.Header>
            <Accordion.Panel>Second answer</Accordion.Panel>
          </Accordion.Item>
          <Accordion.Item>
            <Accordion.Header>Third question</Accordion.Header>
            <Accordion.Panel>Third answer</Accordion.Panel>
          </Accordion.Item>
        </Accordion>
      </section>
      <section
        data-testid="medium-filled"
        style={{ minWidth: 0, display: "grid", gap: "var(--spacing-sm)" }}
      >
        <h3 style={{ margin: 0, textTransform: "capitalize" }}>filled</h3>
        <Accordion size="medium" variant="filled">
          <Accordion.Item>
            <Accordion.Header>First question</Accordion.Header>
            <Accordion.Panel>First answer</Accordion.Panel>
          </Accordion.Item>
          <Accordion.Item defaultOpen>
            <Accordion.Header>Second question</Accordion.Header>
            <Accordion.Panel>Second answer</Accordion.Panel>
          </Accordion.Item>
          <Accordion.Item>
            <Accordion.Header>Third question</Accordion.Header>
            <Accordion.Panel>Third answer</Accordion.Panel>
          </Accordion.Item>
        </Accordion>
      </section>
    </div>
  ),
  parameters: {
    layout: "padded",
    docs: { description: { story: "Compare the three styles using the default size." } },
  },
  play: playComparison,
});

export const LongContentAndImages = meta.story({
  render: () => (
    <Accordion>
      <Accordion.Item>
        <Accordion.Header>
          ALongUnbrokenHeaderThatMustWrapAtNarrowWidthsWithoutBeingClippedOrCoveringTheIcon
        </Accordion.Header>
        <Accordion.Panel>
          <p>
            A long answer can wrap across several lines when the viewport changes. Its
            image may load after the panel begins opening, so the panel needs to
            accommodate the content as its size changes.
          </p>
          <img
            src={layoutImageUrl}
            alt="Blue landscape"
            style={{ maxWidth: "100%", height: "auto" }}
          />
        </Accordion.Panel>
      </Accordion.Item>
      <Accordion.Item defaultOpen>
        <Accordion.Header>Other content</Accordion.Header>
        <Accordion.Panel>Other answer</Accordion.Panel>
      </Accordion.Item>
    </Accordion>
  ),
  parameters: {
    docs: {
      description: {
        story:
          "Resize the viewport or enable reduced motion to inspect content and transitions.",
      },
    },
  },
});
