Component({
  properties: {
    items: {
      type: Array,
      value: [],
      observer(value) {
        const list = Array.isArray(value) ? value : [];
        this.setData({
          primaryItem: list.length ? { ...list[0], featureIndex: 0 } : null,
          secondaryItems: list.slice(1).map((item, index) => ({
            ...item,
            featureIndex: index + 1
          }))
        });
      }
    },
    primaryDecorSrc: {
      type: String,
      value: ""
    }
  },
  data: {
    primaryItem: null,
    secondaryItems: []
  },
  methods: {
    onTapItem(event) {
      const { index } = event.currentTarget.dataset;
      this.triggerEvent("itemtap", this.properties.items[index]);
    }
  }
});
