Component({
  properties: {
    title: String,
    subtitle: String,
    actionText: String
  },
  methods: {
    onTapAction() {
      this.triggerEvent("tapaction");
    }
  }
});
