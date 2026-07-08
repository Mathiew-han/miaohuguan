Component({
  properties: {
    title: {
      type: String,
      value: "价格明细"
    },
    items: {
      type: Array,
      value: []
    },
    totalText: String,
    variant: {
      type: String,
      value: "standalone"
    }
  }
});
