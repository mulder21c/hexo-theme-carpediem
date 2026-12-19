import { render, screen } from "@testing-library/react";
import { icons } from "../icons";
import Icon from "../index";

describe("Icon", () => {
  it("does not set accessibility attributes by default", () => {
    const { container } = render(<Icon icon="FiSearch" />);

    const icon = container.querySelector("svg");

    expect(icon).toBeInTheDocument();
    expect(icon).not.toHaveAttribute("role");
    expect(icon).not.toHaveAttribute("aria-label");
    expect(icon).not.toHaveAttribute("aria-labelledby");
  });

  it("renders the react-icons svg selected by name", () => {
    const { container: searchContainer } = render(
      <Icon icon="FiSearch" role="img" aria-label="Search" />,
    );
    const { container: closeContainer } = render(
      <Icon icon="FiX" role="img" aria-label="Close" />,
    );

    expect(screen.getByRole("img", { name: "Search" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Close" })).toBeInTheDocument();
    expect(searchContainer.querySelector("svg")?.innerHTML).not.toBe(
      closeContainer.querySelector("svg")?.innerHTML,
    );
  });

  it("forwards size, color, and className to the svg", () => {
    render(
      <Icon
        icon="FiMenu"
        size={32}
        color="#112233"
        className="nav-icon"
        role="img"
        aria-label="Menu"
      />,
    );

    const icon = screen.getByRole("img", { name: "Menu" });

    expect(icon).toHaveAttribute("width", "32");
    expect(icon).toHaveAttribute("height", "32");
    expect(icon).toHaveStyle({ color: "#112233" });
    expect(icon).toHaveClass("nav-icon");
  });

  it("renders icon names from every react-icons pack", () => {
    const names = [
      "AiFillZhihuSquare",
      "BiZoomOut",
      "BsFillXSquareFill",
      "CgZoomOut",
      "CiZoomOut",
      "DiZend",
      "FaZhihu",
      "FcWorkflow",
      "FiZoomOut",
      "GiZipper",
      "GoZoomOut",
      "GrZoom",
      "HiXMark",
      "ImIcoMoon",
      "IoWoman",
      "LiaZhihu",
      "LuZoomOut",
      "MdToggleOn",
      "PiYoutubeLogoThin",
      "RiWindyLine",
      "RxZoomOut",
      "SiZyte",
      "SlWrench",
      "TbZoomFilled",
      "TfiZoomOut",
      "TiZoom",
      "VscZoomOut",
      "WiWindy",
    ] as const satisfies readonly IconName[];

    for (const name of names) {
      const { container } = render(<Icon icon={name} />);
      expect(container.querySelector("svg")).toBeInTheDocument();
    }

    expect(Object.keys(icons)).toHaveLength(49508);
  });

  it("rejects an unregistered icon name", () => {
    // @ts-expect-error icon is limited to react-icons export names
    render(<Icon icon="FiNotRegistered" />);
  });
});
