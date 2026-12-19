import addonA11y from "@storybook/addon-a11y";
import addonDocs from "@storybook/addon-docs";
import {
  Title,
  Subtitle,
  Description,
  Primary,
  Controls,
  Stories,
} from "@storybook/addon-docs/blocks";
import { definePreview } from "@storybook/react-vite";
import { HexoProvider } from "../components/context";
import { mockHexoContext } from "./mocks/hexo-context";
import "../source/css/index.scss";

export default definePreview({
  addons: [addonA11y(), addonDocs()],
  decorators: [
    (Story) => (
      <HexoProvider value={mockHexoContext}>
        <Story />
      </HexoProvider>
    ),
  ],
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },

    backgrounds: {
      options: {
        light: {
          name: "Light",
          value: "#f2f2f2",
        },
        dark: {
          name: "Dark",
          value: "#1f252d",
        },
      },
    },

    layout: "centered",

    docs: {
      page: () => (
        <>
          <Title />
          <Subtitle />
          <Description />
          <Primary />
          <Controls />
          <Stories includePrimary={false} />
        </>
      ),
    },

    a11y: {
      // 'todo' - show a11y violations in the test UI only
      // 'error' - fail CI on a11y violations
      // 'off' - skip a11y checks entirely
      test: "todo",
    },
  },
  initialGlobals: {
    backgrounds: {
      value: "light",
    },
  },
  tags: ["autodocs"],
});
