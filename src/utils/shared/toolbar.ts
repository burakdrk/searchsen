import { TOGGLE_PANEL_MESSAGE } from "./constants";

// The toolbar button: `chrome.action` in Manifest V3 (Chrome) and
// `chrome.browserAction` in Manifest V2 (Firefox). Callbacks are used instead
// of promises because Firefox's `chrome.*` namespace has no promises in MV2.
type ToolbarButton = Pick<typeof chrome.action, "onClicked" | "setPopup">;

export const toolbarButton: ToolbarButton =
  chrome.action ?? chrome.browserAction;

/**
 * Chooses what a click on the toolbar button does in one tab: open the popup
 * (the default from the manifest, which says where Searchsen works), or skip
 * it so that the click reaches `toolbarButton.onClicked`. The browser forgets
 * the choice when the tab loads another page.
 */
export function setToolbarPopup(
  tabId: number,
  enabled: boolean,
  onDone?: () => void
) {
  toolbarButton.setPopup(
    { tabId, popup: enabled ? chrome.runtime.getURL("popup.html") : "" },
    () => {
      // Reading lastError keeps a tab that closed meanwhile from being logged
      // as an unchecked error.
      void chrome.runtime.lastError;
      onDone?.();
    }
  );
}

/**
 * Asks the panel in a tab to show or hide itself. `toggled` is false when no
 * panel is listening there: not a Twitch page, or one that was open before
 * the extension was installed or updated.
 */
export function togglePanel(tabId: number, onDone: (toggled: boolean) => void) {
  chrome.tabs.sendMessage(
    tabId,
    { message: TOGGLE_PANEL_MESSAGE },
    (response) => {
      onDone(!chrome.runtime.lastError && response === true);
    }
  );
}
