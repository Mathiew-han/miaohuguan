function getCurrentStackSize() {
  try {
    const pages = getCurrentPages();
    return Array.isArray(pages) ? pages.length : 0;
  } catch (error) {
    return 0;
  }
}

function notifyNavigationFailed(error) {
  const message = error && error.errMsg ? error.errMsg : "页面跳转失败";
  wx.showToast({
    title: message.includes("limit") || message.includes("webview")
      ? "页面层级过多，正在重开"
      : "页面暂时打不开",
    icon: "none"
  });
}

function reLaunchPage(url) {
  wx.reLaunch({
    url,
    fail(error) {
      notifyNavigationFailed(error);
    }
  });
}

function navigateToPage(url) {
  if (!url) {
    return;
  }

  const stackSize = getCurrentStackSize();
  if (stackSize >= 9) {
    reLaunchPage(url);
    return;
  }

  wx.navigateTo({
    url,
    fail(error) {
      const errMsg = error && error.errMsg ? error.errMsg : "";
      if (errMsg.includes("limit") || errMsg.includes("webview")) {
        reLaunchPage(url);
        return;
      }
      notifyNavigationFailed(error);
    }
  });
}

function switchTabPage(url) {
  if (!url) {
    return;
  }

  wx.switchTab({
    url,
    fail(error) {
      notifyNavigationFailed(error);
    }
  });
}

function redirectToPage(url) {
  if (!url) {
    return;
  }

  wx.redirectTo({
    url,
    fail(error) {
      const errMsg = error && error.errMsg ? error.errMsg : "";
      if (errMsg.includes("limit") || errMsg.includes("webview")) {
        reLaunchPage(url);
        return;
      }
      notifyNavigationFailed(error);
    }
  });
}

module.exports = {
  navigateToPage,
  switchTabPage,
  redirectToPage,
  reLaunchPage
};
