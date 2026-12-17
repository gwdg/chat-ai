import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import { describe, expect, it, vi } from "vitest";

import { ModalProvider, useModal } from "../ModalContext";
import userSettingsReducer from "../../Redux/reducers/userSettingsReducer";
import interfaceSettingsReducer from "../../Redux/reducers/interfaceSettingsSlice";

vi.mock("../../hooks/useToast", () => ({
  useToast: () => ({ notifySuccess: vi.fn(), notifyError: vi.fn() }),
}));
vi.mock("../../hooks/useImportConversation", () => ({
  useImportConversation: () => vi.fn(),
}));

const Probe = () => {
  const { openModal } = useModal();
  return (
    <>
      <button type="button" onClick={() => openModal("helpMemory")}>
        open memory help
      </button>
      <button type="button" onClick={() => openModal("helpExperience")}>
        open experience help
      </button>
    </>
  );
};

const renderProvider = () => {
  const store = configureStore({
    reducer: {
      user_settings: userSettingsReducer,
      interface_settings: interfaceSettingsReducer,
    },
  });
  return render(
    <Provider store={store}>
      <ModalProvider>
        <Probe />
      </ModalProvider>
    </Provider>,
  );
};

// A hot update can re-execute ModalContext.jsx, which replaces the context object
// while the mounted provider still uses the previous one. Consumers then read the
// context default, so it must be usable instead of `undefined` (see useModal).
describe("useModal without a provider", () => {
  it("returns callable modal actions", () => {
    const { result } = renderHook(() => useModal());

    expect(typeof result.current.openModal).toBe("function");
    expect(typeof result.current.closeModal).toBe("function");
    expect(typeof result.current.confirmAction).toBe("function");
    expect(() => result.current.openModal("settings")).not.toThrow();
    expect(() => result.current.closeModal()).not.toThrow();
  });

  it("never runs a confirmation callback on its own", () => {
    const { result } = renderHook(() => useModal());
    const onConfirm = vi.fn();

    result.current.confirmAction({ warningKey: "deleteChat" }, onConfirm);

    // The provider opens a dialog and calls the callback after the user agrees.
    // Without a provider nothing may be deleted silently.
    expect(onConfirm).not.toHaveBeenCalled();
  });
});

// A help link inside a dialog (the Experience tab's "compare levels") must show
// its reference card over the dialog, not replace it.
describe("help dialogs stack over an open dialog", () => {
  it("keeps the first dialog open and closes the help card on its own", async () => {
    renderProvider();

    fireEvent.click(screen.getByRole("button", { name: /open memory help/i }));
    expect(await screen.findAllByRole("dialog", { hidden: true })).toHaveLength(1);

    // Headless UI hides the page behind the first dialog, so the trigger is
    // only reachable in the DOM.
    fireEvent.click(
      screen.getByRole("button", {
        name: /open experience help/i,
        hidden: true,
      }),
    );
    expect(await screen.findAllByRole("dialog", { hidden: true })).toHaveLength(2);

    // The overlay's own close control returns to the dialog underneath.
    const closeButtons = screen.getAllByLabelText("Close dialog", {
      hidden: true,
    });
    expect(closeButtons).toHaveLength(2);
    await act(async () => {
      fireEvent.click(closeButtons[1]);
    });
    expect(await screen.findAllByRole("dialog", { hidden: true })).toHaveLength(1);
  });
});
