import Slider from "@components/atoms/Slider";
import RadioGroup from "@components/molecules/RadioGroup";
import { useHexo } from "@context/HexoContext";
import classNames from "classnames/bind";
import styles from "./index.module.scss";
const cx = classNames.bind(styles);

function Settings() {
  const { __: _p } = useHexo();

  return (
    <div className={cx("settings")}>
      <h2 className={cx("settings__title")}>🛠️ {_p("index.settings.title")}</h2>

      <div className={cx("settings__item")}>
        <h3 id="font-size-slider-label" className={cx("settings__subtitle")}>
        {_p("index.settings.fontsize")}
        </h3>
        <Slider
          id="setting-font-size"
          min={1}
          max={3}
          value={2}
          step={null}
          marks={[
            { value: 1, label: _p("index.settings.options.fontsize.small") },
            { value: 2, label: _p("index.settings.options.fontsize.normal") },
            { value: 3, label: _p("index.settings.options.fontsize.large") },
          ]}
          aria-labelledby="font-size-slider-label"
        />
      </div>

      <div className={cx("settings__item")}>
        <h3 id="theme-slider-label" className={cx("settings__subtitle")}>
        {_p("index.settings.theme")}
        </h3>
        <RadioGroup
          id="setting-theme"
          name="theme"
          direction="horizontal"
          align="center"
          size="medium"
          variant="button"
          options={[
            {
              label: _p("index.settings.options.theme.system"),
              value: "system",
            },
            {
              label: _p("index.settings.options.theme.light"),
              value: "light",
            },
            {
              label: _p("index.settings.options.theme.dark"),
              value: "dark",
            },
          ]}
          aria-labelledby="theme-slider-label"
        />
      </div>
    </div>
  );
}

export default Settings;
