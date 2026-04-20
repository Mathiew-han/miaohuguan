Component({
  properties: {
    title: String,
    subtitle: String,
    actionText: {
      type: String,
      value: "进入"
    },
    tone: {
      type: String,
      value: "dark"
    }
  },
  methods: {
    onTapCard() {
      this.triggerEvent("tapcard");
    }
  }
});
