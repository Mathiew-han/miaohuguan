Component({
  properties: {
    eyebrow: String,
    title: String,
    subtitle: String,
    ctaText: {
      type: String,
      value: "查看详情"
    }
  },
  methods: {
    onTapCta() {
      this.triggerEvent("tapcta");
    }
  }
});
