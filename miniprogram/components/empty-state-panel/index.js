Component({
  properties: {
    icon: {
      type: String,
      value: "·"
    },
    title: String,
    description: String,
    actionText: String
  },
  methods: {
    onTapAction() {
      this.triggerEvent("tapaction");
    }
  }
});
