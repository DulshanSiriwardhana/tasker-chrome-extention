chrome.runtime.onInstalled.addListener(() => {
    console.log('Tasker Pro extension installed');

    chrome.storage.local.get(['tasks'], (result) => {
        if (!result.tasks) {
            chrome.storage.local.set({ 
                tasks: [],
                settings: {
                    theme: 'light',
                    animations: true
                }
            });
        }
    });
});

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'getTasks') {
        chrome.storage.local.get(['tasks', 'settings'], (result) => {
            sendResponse({ 
                tasks: result.tasks || [],
                settings: result.settings || { theme: 'light', animations: true }
            });
        });
        return true;
    }
});