// Set up side panel behavior on extension installation
chrome.runtime.onInstalled.addListener(() => {
  // Enable the side panel to open when clicking the extension icon
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true })
    .catch((error) => console.error('Error setting panel behavior:', error));
});
