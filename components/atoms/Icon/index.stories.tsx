import { expect, within } from "storybook/test";
import dedent from "ts-dedent";
import Icon from "./index";
import type { Meta, StoryObj } from "@storybook/react-vite";

const sampleIconNames = [
  "FiSearch",
  "MdHome",
  "AiFillAlert",
  "FaBeer",
  "HiOutlineHeart",
  "BiSearch",
] as const satisfies readonly IconName[];

const meta: Meta<typeof Icon> = {
  title: "Atoms/Icon",
  component: Icon,
  args: {
    icon: "FiSearch",
    size: 24,
    title: "Search",
    role: "img",
    "aria-label": "Search",
  },
  argTypes: {
    icon: {
      control: "text",
      table: {
        category: "Content",
      },
    },
    size: {
      control: "number",
      table: {
        category: "Appearance",
      },
    },
    color: {
      control: "color",
      table: {
        category: "Appearance",
      },
    },
    title: {
      control: "text",
      table: {
        category: "Content",
      },
    },
    role: {
      control: "text",
      table: {
        category: "HTML Attributes",
      },
    },
    "aria-label": {
      control: "text",
      table: {
        category: "HTML Attributes",
      },
    },
    "aria-labelledby": {
      control: "text",
      table: {
        category: "HTML Attributes",
      },
    },
    className: {
      table: {
        category: "HTML Attributes",
      },
    },
  },
  parameters: {
    docs: {
      description: {
        component: dedent`
          Renders a registered \`react-icons\` icon from the \`icon\` prop.

          \`icon\` is limited to keys of the icon registry, so an unregistered export is a TypeScript error.

          ## ✨ Key Features

          ### ⚙️ Behavior
          - Resolves \`icon\` to a registered \`react-icons\` component
          - Forwards \`size\`, \`color\`, \`className\`, and other SVG attributes

          ### ♿ Accessibility
          - Does not assign an accessibility role or accessible name
          - Forwards \`role\`, \`aria-label\`, \`aria-labelledby\`, and \`title\` unchanged; their use is the caller's responsibility

          ## 🎨 Customization

          ### 💅 Styling
          - \`size\` sets the SVG width and height (default \`24\`)
          - \`color\` sets the SVG color
          - Additional styling is possible through \`className\`

          ## ⚠️ Notes
          - \`icon\` accepts every react-icons export name.
          - When two packs share an export name, the later pack in \`icons.ts\` is used.
        `,
      },
    },
  },
};

export default meta;
type Story = StoryObj<typeof Icon>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByRole("img", { name: "Search" })).toBeInTheDocument();
  },
};

export const RegisteredIcons: Story = {
  parameters: {
    controls: {
      exclude: ["icon", "title", "role", "aria-label"],
    },
  },
  render: (args) => (
    <div style={{ display: "flex", gap: "1rem", alignItems: "center" }}>
      {sampleIconNames.map((icon) => (
        <Icon key={icon} {...args} icon={icon} title={icon} aria-label={icon} />
      ))}
    </div>
  ),
};
