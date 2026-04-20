Component({
  properties: {
    status: String,
    statusCode: String,
    title: String,
    subtitle: String
  },
  data: {
    tone: "info"
  },
  observers: {
    statusCode(value) {
      const toneMap = {
        PENDING_PAYMENT: "warning",
        PENDING_SITTER_ACCEPT: "info",
        ACCEPTED: "success",
        IN_SERVICE: "success",
        COMPLETED: "success",
        REVIEWED: "success",
        REFUND_REQUESTED: "danger"
      };
      this.setData({
        tone: toneMap[value] || "info"
      });
    }
  }
});
