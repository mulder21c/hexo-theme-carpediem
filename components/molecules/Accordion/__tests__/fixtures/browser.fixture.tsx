import "@source/css/index.scss";
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { AccordionManager } from "../../accordion.ui";
import Accordion from "../../index";
import type { AccordionProps } from "../../type";

function FixtureAccordion({
  children,
  icon,
  size,
  variant,
}: {
  children: ReactNode;
  icon?: AccordionProps["icon"];
  size?: AccordionProps["size"];
  variant?: AccordionProps["variant"];
}) {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = container.current?.firstElementChild;
    if (!(root instanceof Element)) return undefined;
    const manager = new AccordionManager(root);
    return () => manager.destroy();
  }, []);

  return (
    <div ref={container}>
      <Accordion icon={icon} size={size} variant={variant}>
        {children}
      </Accordion>
    </div>
  );
}

function PrintFixture() {
  return (
    <>
      <style>{`.print-author-hidden { display: none; }`}</style>
      <FixtureAccordion>
        <Accordion.Item>
          <Accordion.Header>Default closed</Accordion.Header>
          <Accordion.Panel>PRINT DEFAULT CLOSED</Accordion.Panel>
        </Accordion.Item>
        <Accordion.Item defaultOpen>
          <Accordion.Header>Default open</Accordion.Header>
          <Accordion.Panel>
            <span>PRINT DEFAULT OPEN</span>
            <span className="print-author-hidden">AUTHOR HIDDEN CONTENT</span>
          </Accordion.Panel>
        </Accordion.Item>
      </FixtureAccordion>
      <FixtureAccordion icon="FiChevronRight">
        <Accordion.Item>
          <Accordion.Header>Replacement closed</Accordion.Header>
          <Accordion.Panel>PRINT REPLACEMENT CLOSED</Accordion.Panel>
        </Accordion.Item>
        <Accordion.Item defaultOpen>
          <Accordion.Header>Replacement open</Accordion.Header>
          <Accordion.Panel>PRINT REPLACEMENT OPEN</Accordion.Panel>
        </Accordion.Item>
        <Accordion.Item>
          <Accordion.Header icon={false}>Header icon hidden</Accordion.Header>
          <Accordion.Panel>PRINT HEADER ICON HIDDEN</Accordion.Panel>
        </Accordion.Item>
      </FixtureAccordion>
      <FixtureAccordion icon={false}>
        <Accordion.Item>
          <Accordion.Header>Common icon hidden</Accordion.Header>
          <Accordion.Panel>PRINT COMMON ICON HIDDEN</Accordion.Panel>
        </Accordion.Item>
        <Accordion.Item>
          <Accordion.Header>Author hidden panel</Accordion.Header>
          <Accordion.Panel className="print-author-hidden">
            AUTHOR HIDDEN PANEL
          </Accordion.Panel>
        </Accordion.Item>
      </FixtureAccordion>
    </>
  );
}

function OrderFixture() {
  return (
    <>
      {(["divided", "outlined", "filled"] as const).map((variant) => (
        <div key={variant}>
          <div data-testid={`order-${variant}-group-first`}>
            <FixtureAccordion variant={variant}>
              <Accordion.Group>
                <Accordion.Item>
                  <Accordion.Header>Group first</Accordion.Header>
                  <Accordion.Panel />
                </Accordion.Item>
                <Accordion.Item>
                  <Accordion.Header>Group second</Accordion.Header>
                  <Accordion.Panel />
                </Accordion.Item>
              </Accordion.Group>
              <Accordion.Item>
                <Accordion.Header>Independent first</Accordion.Header>
                <Accordion.Panel />
              </Accordion.Item>
              <Accordion.Item>
                <Accordion.Header>Independent second</Accordion.Header>
                <Accordion.Panel />
              </Accordion.Item>
            </FixtureAccordion>
          </div>
          <div data-testid={`order-${variant}-group-last`}>
            <FixtureAccordion variant={variant}>
              <Accordion.Item>
                <Accordion.Header>Independent first</Accordion.Header>
                <Accordion.Panel />
              </Accordion.Item>
              <Accordion.Group>
                <Accordion.Item>
                  <Accordion.Header>Group first</Accordion.Header>
                  <Accordion.Panel />
                </Accordion.Item>
                <Accordion.Item>
                  <Accordion.Header>Group second</Accordion.Header>
                  <Accordion.Panel />
                </Accordion.Item>
              </Accordion.Group>
            </FixtureAccordion>
          </div>
          <div data-testid={`order-${variant}-single`}>
            <FixtureAccordion variant={variant}>
              <Accordion.Item>
                <Accordion.Header>Single item</Accordion.Header>
                <Accordion.Panel />
              </Accordion.Item>
            </FixtureAccordion>
          </div>
          <div data-testid={`order-${variant}-single-group`}>
            <FixtureAccordion variant={variant}>
              <Accordion.Group>
                <Accordion.Item>
                  <Accordion.Header>Single group item</Accordion.Header>
                  <Accordion.Panel />
                </Accordion.Item>
              </Accordion.Group>
            </FixtureAccordion>
          </div>
        </div>
      ))}
    </>
  );
}

function TouchFixture() {
  return (
    <FixtureAccordion>
      <Accordion.Item>
        <Accordion.Header>Motion preference</Accordion.Header>
        <Accordion.Panel>
          Transitions respect the browser motion preference.
        </Accordion.Panel>
      </Accordion.Item>
      <Accordion.Item defaultOpen>
        <Accordion.Header>Other preference</Accordion.Header>
        <Accordion.Panel>Other content</Accordion.Panel>
      </Accordion.Item>
    </FixtureAccordion>
  );
}

function FormFixture() {
  return (
    <form>
      <FixtureAccordion>
        <Accordion.Item>
          <Accordion.Header>Required details</Accordion.Header>
          <Accordion.Panel>
            <label>
              Required value
              <input name="required-value" required />
            </label>
            <p>Search phrase in closed panel</p>
          </Accordion.Panel>
        </Accordion.Item>
        <Accordion.Item defaultOpen>
          <Accordion.Header>Visible details</Accordion.Header>
          <Accordion.Panel>Search phrase in open panel</Accordion.Panel>
        </Accordion.Item>
      </FixtureAccordion>
      <button type="submit">Submit</button>
    </form>
  );
}

function MotionFixture() {
  return (
    <div style={{ "--accordion-transition-duration": "1000ms" } as CSSProperties}>
      <FixtureAccordion>
        <Accordion.Item>
          <Accordion.Header>Motion question</Accordion.Header>
          <Accordion.Panel>
            <div style={{ height: 240 }}>Motion content</div>
          </Accordion.Panel>
        </Accordion.Item>
        <Accordion.Item defaultOpen>
          <Accordion.Header>Other motion question</Accordion.Header>
          <Accordion.Panel>Other content</Accordion.Panel>
        </Accordion.Item>
      </FixtureAccordion>
      <FixtureAccordion>
        <Accordion.Item>
          <Accordion.Header>Focus motion question</Accordion.Header>
          <Accordion.Panel>
            <div style={{ height: 240 }}>
              <input aria-label="Motion field" />
            </div>
          </Accordion.Panel>
        </Accordion.Item>
        <Accordion.Item defaultOpen>
          <Accordion.Header>Other focus question</Accordion.Header>
          <Accordion.Panel>Other content</Accordion.Panel>
        </Accordion.Item>
      </FixtureAccordion>
    </div>
  );
}

function createFixtureContainer(): HTMLElement {
  const storyRoot = document.getElementById("storybook-root");
  if (storyRoot) storyRoot.style.display = "none";
  document
    .querySelectorAll<HTMLElement>(".sb-nopreview, .sb-errordisplay")
    .forEach((el) => {
      el.style.setProperty("display", "none", "important");
    });
  const container = document.createElement("div");
  document.body.append(container);
  return container;
}

export function mountFixture(
  kind: "print" | "order" | "touch" | "form" | "motion",
): void {
  const container = createFixtureContainer();
  const fixtures = {
    print: <PrintFixture />,
    order: <OrderFixture />,
    touch: <TouchFixture />,
    form: <FormFixture />,
    motion: <MotionFixture />,
  };
  createRoot(container).render(fixtures[kind]);
}

export function mountPresentation(): void {
  const container = createFixtureContainer();
  container.style.padding = "1rem";
  createRoot(container).render(
    <>
      {(["small", "medium", "large"] as const).map((size) =>
        (["divided", "outlined", "filled"] as const).map((variant) => (
          <div key={`${size}-${variant}`} data-testid={`${size}-${variant}`}>
            <FixtureAccordion size={size} variant={variant}>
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
            </FixtureAccordion>
          </div>
        )),
      )}
    </>,
  );
}
