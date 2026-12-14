import Accordion from "../../index";

export default function AccordionFixture() {
  return (
    <Accordion>
      <Accordion.Item>
        <Accordion.Header>Closed question</Accordion.Header>
        <Accordion.Panel>Closed answer</Accordion.Panel>
      </Accordion.Item>
      <Accordion.Item defaultOpen>
        <Accordion.Header>Open question</Accordion.Header>
        <Accordion.Panel>Open answer</Accordion.Panel>
      </Accordion.Item>
    </Accordion>
  );
}
