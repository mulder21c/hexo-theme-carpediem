if (typeof window !== "undefined" && window?.SliderManager) {
  const SliderManager = window.SliderManager;
  new SliderManager("setting-font-size", {
    onChange: (v) => console.log("changed", v),
    onChangeCommitted: (v) => console.log("committed", v),
  });
}
