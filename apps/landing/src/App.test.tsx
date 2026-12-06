import type { ApiClient } from "@smart-parking/api-client";
import { ApiProvider } from "@smart-parking/api-client/react";
import { initI18n } from "@smart-parking/i18n";
import { QueryClient } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { I18nextProvider } from "react-i18next";
import { describe, expect, it, vi } from "vitest";
import { App } from "./app/App";

vi.mock("./features/parking-scene", () => ({
  default: () => <div aria-label="Интерактив гурван хэмжээст зогсоолын загвар" />,
}));

const pending = <T,>() => new Promise<T>(() => undefined);
const client: ApiClient = {
  getParkings: () => pending(),
  getParking: () => pending(),
};

function renderLanding(children: ReactNode = <App />) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const i18n = initI18n();
  return render(
    <I18nextProvider i18n={i18n}>
      <ApiProvider client={client} queryClient={queryClient}>
        {children}
      </ApiProvider>
    </I18nextProvider>,
  );
}

describe("Landing App", () => {
  it("shows the Mongolian investment story and local demonstration", async () => {
    renderLanding();
    expect(
      screen.getByRole("heading", { level: 1, name: /Зогсоолын ирээдүйг/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Өнөөдрийн шийдэл. Маргаашийн боломж." }),
    ).toBeInTheDocument();
    expect(screen.getByText("Туршилтын мэдээлэл", { selector: "strong" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Хүсэлт илгээх/ })).toBeInTheDocument();
  });

  it("suggests Parking A when Parking B is full", async () => {
    const user = userEvent.setup();
    renderLanding();
    expect(
      screen.getByText("B зогсоол дүүрсэн тул A зогсоолыг санал болгож байна."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /B зогсоол дүүрсэн/ }));
    expect(screen.getByRole("tabpanel", { name: "Зогсоол A-ийн загвар" })).toBeInTheDocument();
    expect(
      screen.getByText("Энд зогс", { selector: ".parking-spot .suggest-tag" }),
    ).toBeInTheDocument();
  });

  it("submits a pilot request to the backend", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    renderLanding();

    await user.type(screen.getByLabelText("Нэр"), "Бат");
    await user.type(screen.getByLabelText("Байгууллага"), "NUM");
    await user.type(screen.getByLabelText("Имэйл"), "bat@example.mn");
    await user.type(screen.getByLabelText(/Зурвас/), "Pilot туршилт");
    await user.click(screen.getByRole("button", { name: /Хүсэлт илгээх/ }));

    expect(await screen.findByText(/Хүсэлт амжилттай илгээгдлээ/)).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/pilot-requests",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          name: "Бат",
          organization: "NUM",
          email: "bat@example.mn",
          message: "Pilot туршилт",
        }),
      }),
    );
    vi.unstubAllGlobals();
  });
});
