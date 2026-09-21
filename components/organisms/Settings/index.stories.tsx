import { HexoProvider } from "@context/index";
import { useEffect } from "react";
import { expect, within } from "storybook/test";
import dedent from "ts-dedent";
import { mockHexoContext } from "../../../.storybook/mocks/hexo-context";
import Settings from "./index";
import type { HexoContextValue } from "@context/index";
import type { Meta, StoryObj } from "@storybook/react-vite";

const SETTINGS_TRANSLATIONS: Readonly<Record<string, string>> = {
  "index.settings.title": "설정",
  "index.settings.fontsize": "글꼴 크기",
  "index.settings.theme": "테마",
  "index.settings.options.fontsize.small": "작음",
  "index.settings.options.fontsize.normal": "보통",
  "index.settings.options.fontsize.large": "큼",
  "index.settings.options.theme.system": "시스템",
  "index.settings.options.theme.light": "밝음",
  "index.settings.options.theme.dark": "어두움",
};

const settingsHexoContext = {
  ...mockHexoContext,
  __: (key: string): string => SETTINGS_TRANSLATIONS[key] ?? key,
} satisfies HexoContextValue;

const meta: Meta<typeof Settings> = {
  title: "Organisms/Settings",
  component: Settings,
  parameters: {
    docs: {
      description: {
        component: dedent`
          Renders the localized settings content with a three-step font-size Slider and a button-style theme RadioGroup.

          ## ✨ Key Features

          ### ⚙️ Behavior
          - Renders a fixed font-size range from \`1\` through \`3\`, with \`2\` as the SSR default and visible labels for small, normal, and large values.
          - Renders system, light, and dark theme choices as a horizontal button-style radio group.
          - Uses the active \`HexoProvider\` translation function for every visible settings label.

          ### 🖱️ Interactions
          - The default story initializes the same SliderManager configuration as \`settings.ui.ts\` only when the global UI bundle has not already consumed the root bootstrap attributes.
          - Theme selection uses native radio behavior. Applying either setting to the theme is not implemented here.

          ### ♿ Accessibility
          - The font-size Slider and theme RadioGroup each reference their visible \`<h3>\` label with \`aria-labelledby\`.
          - The Slider keeps a native range input, and the theme choices share the \`theme\` radio name.

          ## 🎨 Customization

          ### 💅 Styling
          - Spacing and typography are provided by the component CSS Module and the active theme tokens.

          ## ⚠️ Notes
          - This component does not expose public props; the available choices and default font size are currently fixed in its SSR markup.
        `,
      },
    },
  },
  decorators: [
    (Story) => (
      <HexoProvider value={settingsHexoContext}>
        <div style={{ width: "min(32rem, 90vw)", padding: "3rem 2rem" }}>
          <Story />
        </div>
      </HexoProvider>
    ),
  ],
};

export default meta;

type Story = StoryObj<typeof Settings>;

export const Default: Story = {
  render: function ManagedSettings() {
    useEffect(() => {
      const root = document.getElementById("setting-font-size");
      const SliderManager = window.SliderManager;
      if (
        root?.getAttribute("data-component") !== "slider" ||
        SliderManager === undefined
      ) {
        return undefined;
      }

      const manager = new SliderManager(root, {
        onChange: (value) => console.log("changed", value),
        onChangeCommitted: (value) => console.log("committed", value),
      });

      return () => manager.destroy();
    }, []);

    return <Settings />;
  },
  play: async ({ canvasElement, step, userEvent }) => {
    const canvas = within(canvasElement);

    await step("Renders the fixed settings controls with their labels", async () => {
      const slider = canvas.getByRole("slider", { name: "글꼴 크기" });

      expect(slider).toHaveAttribute("min", "1");
      expect(slider).toHaveAttribute("max", "3");
      expect(slider).toHaveValue("2");
      expect(canvas.getByRole("radiogroup", { name: "테마" })).toHaveAttribute(
        "aria-labelledby",
        "theme-slider-label",
      );
      expect(canvas.getByRole("radio", { name: "시스템" })).toBeInTheDocument();
      expect(canvas.getAllByRole("radio")).toHaveLength(3);
    });

    await step(
      "Updates through the SliderManager initialized by settings.ui.ts",
      async () => {
        const slider = canvas.getByRole("slider", { name: "글꼴 크기" });

        slider.focus();
        await userEvent.keyboard("{ArrowRight}");
        expect(slider).toHaveValue("3");
        expect(slider).toHaveAttribute("aria-valuenow", "3");
      },
    );
  },
};
