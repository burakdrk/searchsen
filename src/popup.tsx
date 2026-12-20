import { useEffect, useState } from "react";

import "~styles/index.css";

import { setToolbarPopup, togglePanel } from "~utils/shared/toolbar";

// Opens when the toolbar button is clicked in a tab that has not switched the
// popup off (see background/messages/panelReady.ts), which normally means the
// tab is not a Twitch page. If a panel is listening after all, toggle it and
// close; otherwise say where Searchsen works.
function Popup() {
  // The icon file the manifest already ships, rather than a copy inlined here.
  const icon = chrome.runtime.getManifest().icons?.[48];
  const [showNotice, setShowNotice] = useState(false);

  useEffect(() => {
    chrome.tabs.query({ active: true, currentWindow: true }, ([tab]) => {
      const tabId = tab?.id;

      if (tabId === undefined) {
        setShowNotice(true);
        return;
      }

      togglePanel(tabId, (toggled) => {
        if (toggled) {
          setToolbarPopup(tabId, false, () => window.close());
        } else {
          setShowNotice(true);
        }
      });
    });
  }, []);

  if (!showNotice) return null;

  return (
    <div className="flex w-[300px] gap-4 bg-darker p-4 font-sans text-text-default">
      {icon && (
        <img
          src={chrome.runtime.getURL(icon)}
          alt=""
          className="h-11 w-11 rounded-lg"
        />
      )}

      <div className="flex-1">
        <h1 className="text-base font-bold">Searchsen works on Twitch VODs</h1>
        <p className="mt-2 text-sm">
          Open a VOD on twitch.tv, then click this icon again to show or hide
          the chat search.
        </p>
        <p className="mt-2 text-xs opacity-70">
          Already on a VOD? Reload the page.
        </p>
      </div>
    </div>
  );
}

export default Popup;
