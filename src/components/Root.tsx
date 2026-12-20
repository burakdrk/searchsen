import { useEffect, useState } from "react";

import Modal from "./Modal";
import { Provider } from "react-redux";
import { store } from "~store";
import { panelReady } from "~utils/content";
import { TOGGLE_PANEL_MESSAGE } from "~utils/shared/constants";

function Root() {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    // Lets the toolbar button toggle the panel in this tab.
    panelReady().catch(() => {});
  }, []);

  useEffect(() => {
    const listener = (event: MessageEvent) => {
      if (event.data === "toggle-searchsen") {
        setIsOpen(!isOpen);
      }
    };

    const escListener = (event: KeyboardEvent) => {
      if (event.key.toUpperCase() === "ESCAPE") {
        setIsOpen(false);
      }
    };

    const tabChangeListener = (message: { message: string }) => {
      if (message.message === "searchsen_tabUpdated") {
        document.getElementById("searchsen-heatmap")?.remove();
        window.searchsen_resize_observer?.disconnect();
      }
    };

    // Sent when the toolbar button is clicked. The answer tells the sender
    // that a panel exists in this tab.
    const toolbarListener = (
      message: { message: string },
      _sender: chrome.runtime.MessageSender,
      sendResponse: (toggled: boolean) => void
    ) => {
      if (message.message === TOGGLE_PANEL_MESSAGE) {
        setIsOpen(!isOpen);
        sendResponse(true);
      }
    };

    window.addEventListener("message", listener);
    window.addEventListener("keydown", escListener);
    chrome.runtime.onMessage.addListener(tabChangeListener);
    chrome.runtime.onMessage.addListener(toolbarListener);

    return () => {
      window.removeEventListener("message", listener);
      window.removeEventListener("keydown", escListener);
      chrome.runtime.onMessage.removeListener(tabChangeListener);
      chrome.runtime.onMessage.removeListener(toolbarListener);
    };
  }, [isOpen]);

  return (
    <Provider store={store}>
      {isOpen && <Modal onClose={() => setIsOpen(false)} />}
    </Provider>
  );
}

export default Root;
