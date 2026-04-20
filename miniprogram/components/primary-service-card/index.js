Component({
  properties: {
    service: {
      type: Object,
      value: {}
    }
  },
  methods: {
    onTapAction() {
      this.triggerEvent("tapaction");
    }
  }
});
