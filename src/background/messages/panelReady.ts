import type { PlasmoMessaging } from "@plasmohq/messaging";

import { setToolbarPopup } from "~utils/shared/toolbar";

// The panel's content script sends this once it is listening in a tab. From
// then on a click on the toolbar button in that tab toggles the panel (see
// background/index.ts) instead of opening the popup.
const handler: PlasmoMessaging.MessageHandler = (req, res) => {
  const tabId = req.sender?.tab?.id;

  if (tabId !== undefined) {
    setToolbarPopup(tabId, false);
  }

  res.send(null);
};

export default handler;
