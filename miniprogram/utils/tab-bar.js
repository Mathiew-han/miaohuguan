function syncCustomTabBar(page, selected) {
  if (!page || typeof page.getTabBar !== "function") {
    return;
  }
  const tabBar = page.getTabBar();
  if (!tabBar) {
    return;
  }
  if (typeof tabBar.syncByRoute === "function") {
    tabBar.syncByRoute(selected);
    return;
  }
  if (typeof tabBar.setData === "function") {
    tabBar.setData({ selected });
  }
}

module.exports = {
  syncCustomTabBar
};
