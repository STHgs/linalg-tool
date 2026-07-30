// MV3 service worker: make the toolbar icon click open the side panel.
// This is the officially recommended pattern -- with openPanelOnActionClick
// enabled the browser opens side_panel.default_path itself, so no
// action.onClicked handler (and no user-gesture plumbing) is needed.
chrome.runtime.onInstalled.addListener(() => {
  chrome.sidePanel
    .setPanelBehavior({ openPanelOnActionClick: true })
    .catch((err) => console.error('setPanelBehavior failed:', err));
});

chrome.runtime.onStartup.addListener(() => {
  chrome.sidePanel
    .setPanelBehavior({ openPanelOnActionClick: true })
    .catch((err) => console.error('setPanelBehavior failed:', err));
});

// Second entry point: the floating launcher injected by content.js on Feishu /
// Lark doc pages. sidePanel.open() must be called synchronously in the same
// task as the forwarded user gesture, so no await precedes it here.
chrome.runtime.onMessage.addListener((message, sender) => {
  if (!message || message.type !== 'OPEN_SIDE_PANEL') return;

  const tabId = sender && sender.tab ? sender.tab.id : undefined;
  if (typeof tabId !== 'number') return;

  chrome.sidePanel
    .open({ tabId })
    .catch((err) => console.error('sidePanel.open failed:', err));
});
