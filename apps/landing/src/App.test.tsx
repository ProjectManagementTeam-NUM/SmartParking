import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { App } from "./app/App";

vi.mock("./features/parking-scene", () => ({
  default: () => <div aria-label="Интерактив гурван хэмжээст зогсоолын загвар" />,
}));

describe("Landing App", () => {
  it("shows the Mongolian investment story and local demonstration", async () => {
    render(<App />);
    expect(
      screen.getByRole("heading", { level: 1, name: /Зогсоолын ирээдүйг/ }),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Өнөөдрийн шийдэл. Маргаашийн боломж." })).toBeInTheDocument();
    expect(screen.getByText("Туршилтын мэдээлэл", { selector: "strong" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Хамтран ажиллах/ })).toHaveAttribute("href", expect.stringContaining("mailto:"));
  });

  it("suggests Parking A when Parking B is full", async () => {
    const user = userEvent.setup();
    render(<App />);
    expect(screen.getByText("B зогсоол дүүрсэн тул A зогсоолыг санал болгож байна.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /B зогсоол дүүрсэн/ }));
    expect(screen.getByRole("tabpanel", { name: "Зогсоол A-ийн загвар" })).toBeInTheDocument();
    expect(screen.getByText("Санал болгосон", { selector: ".parking-spot small" })).toBeInTheDocument();
  });
});
