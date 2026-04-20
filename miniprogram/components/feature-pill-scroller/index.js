Component({
  properties: {
    items: {
      type: Array,
      value: []
    }
  },
  methods: {
    onTapItem(event) {
      const { index } = event.currentTarget.dataset;
      this.triggerEvent("itemtap", this.properties.items[index]);
    }
  }
});
