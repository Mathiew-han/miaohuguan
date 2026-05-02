Component({
  properties: {
    title: String,
    subtitle: String,
    actionText: {
      type: String,
      value: "进入"
    },
    cornerAction: {
      type: Boolean,
      value: false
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
